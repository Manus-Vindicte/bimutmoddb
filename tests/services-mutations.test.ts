/**
 * Mock-Service-Abläufe (Wave 3): Reviews, Konflikte, Publishing,
 * Budget/Cache, Rollen-Guards — mit isoliertem Demo-State.
 */
import { beforeEach, describe, expect, it } from "vitest";

// jsdom-ähnliche Minimalumgebung für den Store
class LocalStorageMock {
  private map = new Map<string, string>();
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
}

class DocumentMock {
  documentElement = { dataset: {} as Record<string, string>, lang: "de" };
}

let store: typeof import("@/services/store");
let community: typeof import("@/services/community");
let workspaceSvc: typeof import("@/services/workspace");
let studioSvc: typeof import("@/services/studio");
let adminSvc: typeof import("@/services/admin");
let accountSvc: typeof import("@/services/account");

beforeEach(async () => {
  (globalThis as Record<string, unknown>).localStorage = new LocalStorageMock();
  (globalThis as Record<string, unknown>).document = new DocumentMock();
  (globalThis as Record<string, unknown>).window = globalThis;
  // frische Module pro Test (Store-State isoliert)
  vi.resetModules();
  store = await import("@/services/store");
  community = await import("@/services/community");
  workspaceSvc = await import("@/services/workspace");
  studioSvc = await import("@/services/studio");
  adminSvc = await import("@/services/admin");
  accountSvc = await import("@/services/account");
});

import { vi } from "vitest";
import { FIXTURE_DRAFTS, FIXTURE_RELEASES } from "@/fixtures/registry";

describe("Community", () => {
  it("Schreiben ist ohne Anmeldung fail-closed", () => {
    accountSvc.logout();
    const review = community.submitReview({ projectId: "m1", rating: 4, reasons: ["works"] });
    expect(review.ok).toBe(false);
    if (!review.ok) expect(review.error.code).toBe("forbidden");
    const note = community.postNote({ projectId: "m1", kind: "heads_up", body: "Ohne Sitzung kein Schreiben." });
    expect(note.ok).toBe(false);
    if (!note.ok) expect(note.error.code).toBe("forbidden");
  });

  it("Review ohne Pflicht-Gründe wird abgelehnt", () => {
    const r = community.submitReview({ projectId: "m1", rating: 5, reasons: [] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe("validation");
  });

  it("Review mit Gründen landet im Store und in der gemergten Liste", () => {
    const r = community.submitReview({ projectId: "m1", rating: 4, reasons: ["works"], body: "Test" });
    expect(r.ok).toBe(true);
    const base = [{ id: "x", projectId: "m1", authorId: "u2", createdAt: "", rating: 5 as const, reasons: ["works" as const], revision: 1, edits: 0, plusOnes: 0 }];
    const merged = community.mergedReviewThread(base);
    if (!r.ok) throw new Error("submit failed");
    expect(merged.some((x) => x.id === r.data.id)).toBe(true);
  });

  it("+1 ist reversibel", () => {
    community.togglePlusOne("rv1");
    expect(store.getDemoState().plusOnes["rv1"]).toBe(true);
    community.togglePlusOne("rv1");
    expect(store.getDemoState().plusOnes["rv1"]).toBeUndefined();
  });

  it("Creator-Antwort erfordert Grant", () => {
    const denied = community.replyToReview("rv1", "m1", "Danke!");
    expect(denied.ok).toBe(false);
    accountSvc.login("creator_demo");
    const granted = community.replyToReview("rv1", "m1", "Danke!");
    expect(granted.ok).toBe(true);
  });
});

describe("Workspace: Builder", () => {
  it("Konfliktregeln greifen deterministisch", () => {
    const draft = store.getDemoState().modpackDrafts[0]; // md1: m1,m2,m6,m13,m14
    expect(draft.projectIds).toContain("m13");
    const flags = workspaceSvc.computeConflicts({ ...draft, projectIds: ["m13"] });
    expect(flags.some((f) => f.kind === "missing_dependency" && f.a === "Steinschrift")).toBe(true);
    const dup = workspaceSvc.computeConflicts({ ...draft, projectIds: ["m16", "m3"] });
    expect(dup.some((f) => f.kind === "duplicate_module")).toBe(true);
    const clean = workspaceSvc.computeConflicts({ ...draft, projectIds: ["m1", "m6"] });
    expect(clean).toEqual([]);
  });

  it("Lockfile reflektiert Pins", () => {
    const draft = store.getDemoState().modpackDrafts.find((d) => d.id === "md1")!;
    const lf = workspaceSvc.generateLockfile(draft);
    const m2 = lf.entries.find((e) => e.projectId === "m2");
    expect(m2?.pinned).toBe(true);
    expect(m2?.versionId).toBeDefined();
  });

  it("Handoff blockiert leeres Paket und protokolliert sonst", () => {
    workspaceSvc.createModpackDraft("Leer");
    const drafts = store.getDemoState().modpackDrafts;
    const empty = drafts[0];
    const r = workspaceSvc.simulateHandoff(empty.id);
    expect(r.ok).toBe(false);

    workspaceSvc.builderAdd(empty.id, "m1");
    const r2 = workspaceSvc.simulateHandoff(empty.id);
    expect(r2.ok).toBe(true);
    expect(store.getDemoState().handoffs.some((h) => h.modpackDraftId === empty.id)).toBe(true);
  });

  it("Library add/remove/pin", () => {
    workspaceSvc.addToLibrary("m15");
    expect(store.getDemoState().library.some((e) => e.projectId === "m15")).toBe(true);
    workspaceSvc.togglePin("m15");
    expect(store.getDemoState().library.find((e) => e.projectId === "m15")?.pinned).toBe(true);
    workspaceSvc.removeFromLibrary("m15");
    expect(store.getDemoState().library.some((e) => e.projectId === "m15")).toBe(false);
  });
});

describe("Studio: Validierung & Publishing", () => {
  // PT-BMD-023: Der App-Store startet ohne Fixture-Entwuerfe/-Releases. Diese
  // Tests brauchen sie und richten sie deshalb explizit ein.
  beforeEach(() => {
    store.updateDemoState((state) => ({
      ...state,
      drafts: structuredClone(FIXTURE_DRAFTS),
      releases: structuredClone(FIXTURE_RELEASES),
    }));
  });
  it("Ungültige Version wird abgelehnt", () => {
    const r = studioSvc.validateDraft("d1", "abc", "stable");
    expect(r.ok).toBe(false);
  });

  it("Version-Konflikt", () => {
    const r = studioSvc.validateDraft("d1", "1.6.0", "stable");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe("conflict");
  });

  it("Fehlende Abschnitte erzeugen Fehler-Release; Publishing blockiert", () => {
    const r = studioSvc.validateDraft("d1", "9.9.9", "beta"); // media+legal nicht done
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.state).toBe("issues");
      expect(r.data.validation.issues.some((i) => i.code === "MEDIA_MISSING")).toBe(true);
      const p = studioSvc.publishRelease(r.data.id, ["bismut-moddb"]);
      expect(p.ok).toBe(false);
      if (!p.ok) expect(p.error.code).toBe("conflict");
    }
  });

  it("Valides Release published mit Quittungen; modrinth bleibt unbekannt", () => {
    studioSvc.toggleSection("d3", "description", true);
    studioSvc.toggleSection("d3", "releases", true);
    const r = studioSvc.validateDraft("d3", "2.0.0", "beta"); // 1.0.0-rc1 existiert als Fixture
    expect(r.ok).toBe(true);
    if (r.ok) {
      const p = studioSvc.publishRelease(r.data.id, ["bismut-moddb", "github", "modrinth"]);
      expect(p.ok).toBe(true);
      if (p.ok) {
        expect(p.data.state).toBe("published");
        const targets = Object.fromEntries(p.data.receipts.map((x) => [x.target, x.state]));
        expect(targets["bismut-moddb"]).toBe("ok");
        expect(targets["modrinth"]).toBe("unknown");
      }
    }
  });

  it("Integration-Sync wiederholt: crowdin-Fehler wird behoben", () => {
    const r = studioSvc.setIntegration("crowdin", "retry");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.state).toBe("connected");
  });
});

describe("Admin: Rollen, Budget, Cache", () => {
  it("Moderations-Aktionen ohne Rolle verboten", () => {
    const r = adminSvc.resolveReport("rp1", "resolved");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe("forbidden");
  });

  it("Mit Moderator-Rolle: Meldung abschließen, Appeal entscheiden", () => {
    store.updateDemoState((s) => ({ ...s, identity: { ...s.identity, signedIn: true, role: "moderator" } }));
    expect(adminSvc.resolveReport("rp1", "resolved").ok).toBe(true);
    expect(store.getDemoState().reportOverrides["rp1"]?.state).toBe("resolved");
    expect(adminSvc.decideAppeal("ap1", "accepted").ok).toBe(true);
    expect(store.getDemoState().appeals.find((a) => a.id === "ap1")?.state).toBe("accepted");
  });

  it("Budget blockiert teure Jobs und Cache-Treffer kosten nichts", () => {
    store.updateDemoState((s) => ({ ...s, identity: { ...s.identity, signedIn: true, role: "moderator" } }));
    // m2 hat kein fertiges Fixture-Job-Pendant → echter Abzug
    const first = adminSvc.queueJob("Erweiterte Landwirtschaft", "m2", 2);
    expect(first.ok).toBe(true);
    expect(store.getDemoState().intelBudget.remaining).toBe(10);
    const big = adminSvc.queueJob("X", undefined, 5); // L5 kostet 12 > 10
    expect(big.ok).toBe(false);
    if (!big.ok) expect(big.error.code).toBe("budget_blocked");
    // Cache: gleicher Job (m2, L2) nochmal → cache_hit ohne Kosten
    adminSvc.finishJob(store.getDemoState().jobs[0].id, "done");
    const cached = adminSvc.queueJob("Erweiterte Landwirtschaft", "m2", 2);
    expect(cached.ok).toBe(true);
    expect(store.getDemoState().jobs[0].state).toBe("cache_hit");
    expect(store.getDemoState().jobs[0].cacheHit).toBe(true);
    expect(store.getDemoState().intelBudget.remaining).toBe(10);
  });
});
