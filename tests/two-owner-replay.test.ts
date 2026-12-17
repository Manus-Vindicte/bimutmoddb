/**
 * Wiederholbarer Zwei-Eigentümer-Test (Owner Alpha vs. Owner Beta) für beide Pläne:
 * 1) Teilbare Modpack-Manifeste (`modpack-manifest-api`)
 * 2) Private Release-Entwürfe (`release-draft-api`) inkl. Launcher-Kompatibilität,
 *    Ablehnung unbekannter/privilegierter Felder und Duplikat-/Unklarheits-Abweisung.
 */
import { describe, expect, it } from "vitest";
import {
  computeManifestSha256,
  type ModpackManifestPayload,
  type ModpackManifestRecord,
} from "@/contracts/modpack-manifest";
import { createModpackManifestHandlers } from "@/services/modpack-manifest-api";
import type { ModpackManifestRepository } from "@/services/modpack-manifest-repository";
import { computeReleaseDraftHash, isPublicMirrorEligible, type ReleaseDraftRecord } from "@/contracts/release-draft";
import { createReleaseDraftHandlers } from "@/services/release-draft-api";
import type { ReleaseDraftRepository } from "@/services/release-draft-repository";

function createInMemoryManifestRepo(): ModpackManifestRepository {
  const rows = new Map<string, ModpackManifestRecord>();
  return {
    async listByOwner(ownerAccountId) {
      return [...rows.values()].filter((r) => r.ownerAccountId === ownerAccountId);
    },
    async getByIdForOwner(id, ownerAccountId) {
      const hit = rows.get(id);
      return hit && hit.ownerAccountId === ownerAccountId ? hit : null;
    },
    async getSharedBySlug(shareSlug) {
      return [...rows.values()].find((r) => r.shareSlug === shareSlug && r.visibility === "shared") ?? null;
    },
    async create(input) {
      const now = new Date().toISOString();
      const record: ModpackManifestRecord = { ...input, createdAt: now, updatedAt: now };
      rows.set(record.id, record);
      return record;
    },
    async updateVisibility(id, ownerAccountId, visibility, shareSlug) {
      const hit = rows.get(id);
      if (!hit || hit.ownerAccountId !== ownerAccountId) return null;
      const updated: ModpackManifestRecord = { ...hit, visibility, shareSlug, updatedAt: new Date().toISOString() };
      rows.set(id, updated);
      return updated;
    },
  };
}

function createInMemoryDraftRepo(): ReleaseDraftRepository {
  const rows = new Map<string, ReleaseDraftRecord>();
  return {
    async listByOwner(ownerAccountId) {
      return [...rows.values()].filter((r) => r.ownerAccountId === ownerAccountId);
    },
    async getByIdForOwner(draftId, ownerAccountId) {
      const hit = rows.get(draftId);
      return hit && hit.ownerAccountId === ownerAccountId ? hit : null;
    },
    async create(input) {
      const now = new Date().toISOString();
      const base = {
        ...input,
        visibility: "private" as const,
        state: "draft" as const,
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
      const base = {
        ...hit,
        state: "published_verified" as const,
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

const PACK_A: ModpackManifestPayload = {
  schemaVersion: 1,
  title: "Alpha Survival Pack",
  gameVersion: "1.21.5",
  entries: [{ modId: 13423, modidstr: "alegacysteamworks", version: "2.1.0", pinned: true }],
};

describe("Replayable Two-Owner Qualification (Modpack-Manifests + Release-Drafts)", () => {
  it("isoliert Owner Alpha und Owner Beta reproduzierbar über beide Pläne und weist privilegierte/doppelte/unklare Eingaben ab", async () => {
    const manifestRepo = createInMemoryManifestRepo();
    const draftRepo = createInMemoryDraftRepo();

    const alphaManifest = createModpackManifestHandlers({ resolveAccountId: async () => "acc-alpha", repository: manifestRepo });
    const betaManifest = createModpackManifestHandlers({ resolveAccountId: async () => "acc-beta", repository: manifestRepo });
    const anonManifest = createModpackManifestHandlers({ resolveAccountId: async () => null, repository: manifestRepo });

    const alphaDraft = createReleaseDraftHandlers({ resolveAccountId: async () => "acc-alpha", repository: draftRepo });
    const betaDraft = createReleaseDraftHandlers({ resolveAccountId: async () => "acc-beta", repository: draftRepo });

    // --- Plan 1: Modpack-Manifeste ---
    const mCreate = await alphaManifest.createOwn(new Request("http://localhost/api/modpacks/manifests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visibility: "private", payload: PACK_A }),
    }));
    expect(mCreate.status).toBe(201);
    const { manifest } = await mCreate.json();
    expect(manifest.manifestHash).toBe(computeManifestSha256(PACK_A));

    // Beta darf Alphas privates Manifest weder lesen noch freigeben
    expect((await betaManifest.getOwnById(new Request("http://localhost"), manifest.id)).status).toBe(404);
    expect((await betaManifest.patchOwnVisibility(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visibility: "shared" }),
    }), manifest.id)).status).toBe(404);

    // Alpha gibt frei -> Anon/Beta darf read-only über Slug lesen, ohne ownerAccountId
    const mShare = await alphaManifest.patchOwnVisibility(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visibility: "shared" }),
    }), manifest.id);
    expect(mShare.status).toBe(200);
    const shareSlug = (await mShare.json()).manifest.shareSlug as string;
    const sharedRead = await anonManifest.getSharedBySlug(shareSlug);
    expect(sharedRead.status).toBe(200);
    expect((await sharedRead.json()).manifest.ownerAccountId).toBeUndefined();

    // --- Plan 2: Private Release-Entwürfe ---
    // Unbekannte / privilegierte Felder werden strikt abgelehnt (400)
    for (const badPayload of [
      { title: "Forge", version: "1.0.0", ownerAccountId: "acc-beta" },
      { title: "Forge", version: "1.0.0", role: "admin" },
      { title: "Forge", version: "1.0.0", state: "published_verified" },
      { title: "Forge", version: "1.0.0", publish: true },
      { title: "Forge", version: "1.0.0", zipBase64: "UEsDB..." },
      { title: "Forge", version: "bad version with spaces" },
    ]) {
      const res = await alphaDraft.createOwn(new Request("http://localhost/api/studio/release-drafts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(badPayload),
      }));
      expect(res.status).toBe(400);
    }

    // Valide Anlage für Owner Alpha
    const dCreate = await alphaDraft.createOwn(new Request("http://localhost/api/studio/release-drafts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: "Alpha Steam Forge",
        version: "1.0.0",
        gameVersions: ["1.21.5"],
        clientRequestId: "launcher-req-001",
      }),
    }));
    expect(dCreate.status).toBe(201);
    const { draft } = await dCreate.json();
    expect(draft.ownerAccountId).toBe("acc-alpha");
    expect(draft.state).toBe("draft");
    expect(draft.publicMirrorEligible).toBe(false);

    // Doppelte Einreichung (gleicher Titel + Version) für denselben Owner -> 409 Conflict
    const dupRes = await alphaDraft.createOwn(new Request("http://localhost/api/studio/release-drafts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Alpha Steam Forge", version: "1.0.0" }),
    }));
    expect(dupRes.status).toBe(409);

    // Unklarer/leerer Sync-Patch -> 400
    const emptyPatch = await alphaDraft.syncOwn(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    }), draft.draftId);
    expect(emptyPatch.status).toBe(400);

    // Owner Beta hat keinen Zugriff auf Alphas Draft (404), kann aber eigenen Draft mit gleichem Namen anlegen
    expect((await betaDraft.getOwnById(new Request("http://localhost"), draft.draftId)).status).toBe(404);
    expect((await betaDraft.syncOwn(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ changelog: "Beta hijack" }),
    }), draft.draftId)).status).toBe(404);

    const betaOwn = await betaDraft.createOwn(new Request("http://localhost/api/studio/release-drafts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Alpha Steam Forge", version: "1.0.0" }),
    }));
    expect(betaOwn.status).toBe(201);
    expect((await betaOwn.json()).draft.ownerAccountId).toBe("acc-beta");
  });
});
