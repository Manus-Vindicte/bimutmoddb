/**
 * Golden-Fixture-Test gegen die bestehenden Next-Handler von `/api/studio/release-drafts`
 * mit Test-Session und Stub-Repository: privater Roundtrip, Fremd-Owner,
 * kein Publish/ZIP-Upload, Duplikat- und Nebenläufigkeitskonflikt (409).
 */
import { describe, expect, it } from "vitest";
import golden from "./fixtures/release-draft-golden.json";
import {
  computeReleaseDraftHash,
  isPublicMirrorEligible,
  type ReleaseDraftRecord,
} from "@/contracts/release-draft";
import { createReleaseDraftHandlers } from "@/services/release-draft-api";
import { ReleaseDraftRevisionConflictError, type ReleaseDraftRepository } from "@/services/release-draft-repository";

function createStubDraftRepository(): ReleaseDraftRepository & { rows: Map<string, ReleaseDraftRecord> } {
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
      if (patch.expectedRevisionHash && hit.revisionHash.toLowerCase() !== patch.expectedRevisionHash.toLowerCase()) {
        throw new ReleaseDraftRevisionConflictError(hit.revisionHash);
      }
      const nextBase = {
        ...hit,
        title: patch.title ?? hit.title,
        version: patch.version ?? hit.version,
        changelog: patch.changelog ?? hit.changelog,
        gameVersions: patch.gameVersions ?? hit.gameVersions,
        packageSha256: patch.packageSha256 !== undefined ? patch.packageSha256 : hit.packageSha256,
        updatedAt: new Date().toISOString(),
      };
      const next: ReleaseDraftRecord = {
        ...nextBase,
        revisionHash: computeReleaseDraftHash(nextBase),
      };
      rows.set(draftId, next);
      return next;
    },
    async confirmOfficialRelease(draftId, ownerAccountId, verified) {
      const hit = rows.get(draftId);
      if (!hit || hit.ownerAccountId !== ownerAccountId) return null;
      const nextBase = {
        ...hit,
        state: "published_verified" as const,
        externalModId: verified.externalModId,
        externalReleaseId: verified.externalReleaseId,
        externalMappingVerified: true,
        updatedAt: new Date().toISOString(),
      };
      const next: ReleaseDraftRecord = {
        ...nextBase,
        publicMirrorEligible: isPublicMirrorEligible(nextBase),
        revisionHash: computeReleaseDraftHash(nextBase),
      };
      rows.set(draftId, next);
      return next;
    },
  };
}

describe("Golden Fixture: Kanonischer Privater Release-Draft-Wire-Vertrag", () => {
  it("verifiziert Roundtrip, Versionshash, konkurrierende Änderung (409), Fremd-Owner (404) und Publish-/ZIP-Sperre (400)", async () => {
    const repo = createStubDraftRepository();
    const owner = createReleaseDraftHandlers({
      resolveAccountId: async () => golden.ownerSessionAccountId,
      repository: repo,
    });
    const foreign = createReleaseDraftHandlers({
      resolveAccountId: async () => golden.foreignSessionAccountId,
      repository: repo,
    });

    // 1. Anlage -> 201 mit sofortiger draftId & deterministischem revisionHash
    const createRes = await owner.createOwn(new Request(`http://localhost${golden.canonicalBasePath}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(golden.createRequest),
    }));
    expect(createRes.status).toBe(201);
    const createdDraft: ReleaseDraftRecord = (await createRes.json()).draft;
    expect(createdDraft.draftId).toMatch(/^draft_/);
    expect(createdDraft.revisionHash).toBe(computeReleaseDraftHash(createdDraft));
    expect(createdDraft.visibility).toBe("private");
    expect(createdDraft.state).toBe("draft");
    expect(createdDraft.publicMirrorEligible).toBe(false);

    // 2. Duplikat-Anlage -> 409 Conflict
    const dupRes = await owner.createOwn(new Request(`http://localhost${golden.canonicalBasePath}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(golden.createRequest),
    }));
    expect(dupRes.status).toBe(409);

    // 3. Fremd-Owner erhält 404 auf Lesen und Sync
    expect((await foreign.getOwnById(new Request("http://localhost"), createdDraft.draftId)).status).toBe(404);
    expect((await foreign.syncOwn(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(golden.validSyncPatch),
    }), createdDraft.draftId)).status).toBe(404);

    // 4. Gültiger Sync mit aktuellem expectedRevisionHash -> 200 & neuer revisionHash
    const syncRes = await owner.syncOwn(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...golden.validSyncPatch,
        expectedRevisionHash: createdDraft.revisionHash,
      }),
    }), createdDraft.draftId);
    expect(syncRes.status).toBe(200);
    const updatedDraft: ReleaseDraftRecord = (await syncRes.json()).draft;
    expect(updatedDraft.version).toBe(golden.validSyncPatch.version);
    expect(updatedDraft.revisionHash).not.toBe(createdDraft.revisionHash);
    expect(updatedDraft.state).toBe("draft");

    // 5. Konkurrierende Änderung mit veraltetem expectedRevisionHash -> 409 (kein stilles Überschreiben)
    const staleRes = await owner.syncOwn(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...golden.concurrentStalePatch,
        expectedRevisionHash: createdDraft.revisionHash,
      }),
    }), createdDraft.draftId);
    expect(staleRes.status).toBe(409);
    const staleBody = await staleRes.json();
    expect(staleBody).toMatchObject({
      code: "revision_conflict",
      currentRevisionHash: updatedDraft.revisionHash,
    });
    expect(repo.rows.get(createdDraft.draftId)?.version).toBe(golden.validSyncPatch.version);

    // 6. Alle verbotenen Publish-/ZIP-/Spoof-/Leer-Anfragen -> 400
    for (const entry of golden.forbiddenRequests) {
      const res = entry.method === "POST"
        ? await owner.createOwn(new Request(`http://localhost${golden.canonicalBasePath}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(entry.body),
          }))
        : await owner.syncOwn(new Request("http://localhost", {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(entry.body),
          }), createdDraft.draftId);
      expect(res.status, entry.name).toBe(400);
    }
  });
});
