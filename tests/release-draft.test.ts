/**
 * Qualifikation: Privater Release-Entwurf-Vertrag (getrennt von Modpack-Manifesten).
 * Prüft sofortige draftId, private Sichtbarkeit, kein Publish durch Sync,
 * externe IDs nur verifiziert, Eigentümer-Isolation und Fail-Closed (401/503).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { Pool } from "pg";
import { computeReleaseDraftHash, isPublicMirrorEligible, type ReleaseDraftRecord } from "@/contracts/release-draft";
import {
  createReleaseDraftRepository,
  type ReleaseDraftRepository,
} from "@/services/release-draft-repository";
import { createReleaseDraftHandlers } from "@/services/release-draft-api";
import { GET as routeListDrafts, POST as routeCreateDraft } from "@/app/api/studio/release-drafts/route";
import { GET as routeGetDraftById, PATCH as routePatchDraftById } from "@/app/api/studio/release-drafts/[id]/route";
import { GET as routePublicModsSearch } from "@/app/api/mods/route";

function memoryDraftRepo(): ReleaseDraftRepository & { rows: Map<string, ReleaseDraftRecord> } {
  const rows = new Map<string, ReleaseDraftRecord>();
  return {
    rows,
    async listByOwner(ownerAccountId) {
      return [...rows.values()].filter((r) => r.ownerAccountId === ownerAccountId);
    },
    async getByIdForOwner(draftId, ownerAccountId) {
      const hit = rows.get(draftId);
      return hit && hit.ownerAccountId === ownerAccountId ? hit : null;
    },
    async create(input) {
      const now = new Date().toISOString();
      const base: Omit<ReleaseDraftRecord, "publicMirrorEligible" | "revisionHash"> = {
        ...input,
        visibility: "private",
        state: "draft",
        externalReleaseId: null,
        createdAt: now,
        updatedAt: now,
      };
      const record: ReleaseDraftRecord = {
        ...base,
        publicMirrorEligible: isPublicMirrorEligible(base),
        revisionHash: computeReleaseDraftHash(base),
      };
      rows.set(record.draftId, record);
      return record;
    },
    async syncMetadata(draftId, ownerAccountId, patch) {
      const hit = rows.get(draftId);
      if (!hit || hit.ownerAccountId !== ownerAccountId) return null;
      const next: ReleaseDraftRecord = {
        ...hit,
        title: patch.title ?? hit.title,
        version: patch.version ?? hit.version,
        changelog: patch.changelog ?? hit.changelog,
        gameVersions: patch.gameVersions ?? hit.gameVersions,
        packageSha256: patch.packageSha256 !== undefined ? patch.packageSha256 : hit.packageSha256,
        updatedAt: new Date().toISOString(),
      };
      rows.set(draftId, next);
      return next;
    },
    async confirmOfficialRelease(draftId, ownerAccountId, verified) {
      const hit = rows.get(draftId);
      if (!hit || hit.ownerAccountId !== ownerAccountId) return null;
      const base: Omit<ReleaseDraftRecord, "publicMirrorEligible" | "revisionHash"> = {
        ...hit,
        state: "published_verified",
        externalModId: verified.externalModId,
        externalReleaseId: verified.externalReleaseId,
        externalMappingVerified: true,
        updatedAt: new Date().toISOString(),
      };
      const next: ReleaseDraftRecord = {
        ...base,
        publicMirrorEligible: isPublicMirrorEligible(base),
        revisionHash: computeReleaseDraftHash(base),
      };
      rows.set(draftId, next);
      return next;
    },
  };
}

describe("Privater Release-Entwurf-Vertrag (getrennt von Modpack-Manifesten)", () => {
  it("bleibt über die echten Next-Routen ohne Session fail-closed (401)", async () => {
    expect((await routeListDrafts(new Request("http://localhost/api/studio/release-drafts"))).status).toBe(401);
    expect((await routeCreateDraft(new Request("http://localhost/api/studio/release-drafts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "My Mod", version: "0.1.0" }),
    }))).status).toBe(401);
  });

  it("vergibt sofort draftId, sperrt unverifizierte externe IDs und verbietet Publish durch Sync", async () => {
    const repo = memoryDraftRepo();
    const ownerA = createReleaseDraftHandlers({ resolveAccountId: async () => "acc-a", repository: repo });
    const ownerB = createReleaseDraftHandlers({ resolveAccountId: async () => "acc-b", repository: repo });

    // Unverifizierte externalModId wird abgelehnt
    const unverifiedMod = await ownerA.createOwn(new Request("http://localhost", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Steam Forge", version: "1.0.0", externalModId: 13423, externalMappingVerified: false }),
    }));
    expect(unverifiedMod.status).toBe(400);

    // Saubere Anlage: sofortige draftId, private, externalReleaseId = null, publicMirrorEligible = false
    const created = await ownerA.createOwn(new Request("http://localhost", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: "Steam Forge",
        version: "1.0.0",
        gameVersions: ["1.21.5"],
        externalModId: 13423,
        externalMappingVerified: true,
      }),
    }));
    expect(created.status).toBe(201);
    const { draft } = await created.json();
    expect(draft.draftId).toMatch(/^draft_/);
    expect(draft.visibility).toBe("private");
    expect(draft.state).toBe("draft");
    expect(draft.externalModId).toBe(13423);
    expect(draft.externalReleaseId).toBeNull();
    expect(draft.publicMirrorEligible).toBe(false);

    // Owner B hat keinen Zugriff (kein öffentlicher Lese-/Suchzugriff)
    expect((await ownerB.getOwnById(new Request("http://localhost"), draft.draftId)).status).toBe(404);

    // Sync darf NICHT publizieren oder externe Release-ID setzen
    const forbiddenSync = await ownerA.syncOwn(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ state: "published_verified", externalReleaseId: 69977 }),
    }), draft.draftId);
    expect(forbiddenSync.status).toBe(400);

    // Metadaten-Sync aktualisiert nur Entwurfsfelder; Zustand bleibt draft
    const validSync = await ownerA.syncOwn(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ changelog: "Bugfixes", version: "1.0.1" }),
    }), draft.draftId);
    expect(validSync.status).toBe(200);
    const synced = (await validSync.json()).draft;
    expect(synced.version).toBe("1.0.1");
    expect(synced.state).toBe("draft");
    expect(synced.publicMirrorEligible).toBe(false);

    // Erst nach offizieller Release-Bestätigung wird publicMirrorEligible = true
    const confirmed = await repo.confirmOfficialRelease(draft.draftId, "acc-a", {
      externalModId: 13423,
      externalReleaseId: 69977,
    });
    expect(confirmed?.state).toBe("published_verified");
    expect(confirmed?.publicMirrorEligible).toBe(true);
  });

  it("prüft 0003_release_draft.sql und fail-closed 503 ohne PostgreSQL-Pool", async () => {
    const sqlPath = path.resolve(__dirname, "..", "db", "migrations", "0003_release_draft.sql");
    const sql = readFileSync(sqlPath, "utf8");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS release_draft");
    expect(sql).toContain("CHECK (visibility = 'private')");

    const unavailableHandlers = createReleaseDraftHandlers({
      resolveAccountId: async () => "acc-a",
      repository: createReleaseDraftRepository(null),
    });
    expect((await unavailableHandlers.listOwn(new Request("http://localhost"))).status).toBe(503);

    const queryMock = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [] }));
    const pgRepo = createReleaseDraftRepository({ query: queryMock } as unknown as Pool);
    await pgRepo.getByIdForOwner("draft_1", "acc-a");
    expect(queryMock).toHaveBeenCalledTimes(1);
    expect(queryMock.mock.calls[0][0]).toContain("WHERE draft_id = $1 AND owner_account_id = $2");
  });

  it("isoliert private Entwürfe strikt gegen Auth-/Owner-/Search- und Readback-Zugriffe", async () => {
    // 1. Auth fail-closed auf allen Einzel-Routen ([id] GET & PATCH)
    expect((await routeGetDraftById(
      new Request("http://localhost/api/studio/release-drafts/draft_secret"),
      { params: Promise.resolve({ id: "draft_secret" }) },
    )).status).toBe(401);
    expect((await routePatchDraftById(
      new Request("http://localhost/api/studio/release-drafts/draft_secret", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "Hijack" }),
      }),
      { params: Promise.resolve({ id: "draft_secret" }) },
    )).status).toBe(401);

    // 2. Search-Isolation: private Entwürfe erscheinen niemals im öffentlichen /api/mods-Suchindex
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ statuscode: "200", mods: [] }), { status: 200 })),
    );
    try {
      const publicSearch = await routePublicModsSearch(
        new Request("https://moddb.bismutsystem.com/api/mods?text=SecretDraftTitle"),
      );
      expect(publicSearch.status).toBe(200);
      const body = await publicSearch.json();
      expect(body.mods).toEqual([]);
      expect(body.total).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }

    // 3. Readback-Grenze: unbestätigter Draft (auch mit externalModId) bleibt publicMirrorEligible === false
    expect(isPublicMirrorEligible({
      state: "submitted_pending",
      externalModId: 13423,
      externalReleaseId: null,
      externalMappingVerified: true,
    })).toBe(false);
    expect(isPublicMirrorEligible({
      state: "published_verified",
      externalModId: 13423,
      externalReleaseId: 69977,
      externalMappingVerified: false,
    })).toBe(false);
  });
});
