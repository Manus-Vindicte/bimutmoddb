/**
 * Echter lokaler HTTP-Roundtrip (ephemerer 127.0.0.1-Port) zwischen dem
 * unveränderten Launcher-Transport (`05b77dfe`, `bismutModDbDraftInterop.cjs`)
 * und den tatsächlichen ModDB-Next-Handlern (`createReleaseDraftHandlers`).
 *
 * Nur synthetische Test-Sessions (`x-bismut-test-account`) + In-Memory-Test-Repo;
 * keine Änderung an echter Auth, Production oder Launcher-Worktree.
 */
import { existsSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  computeReleaseDraftHash,
  isPublicMirrorEligible,
  type ReleaseDraftRecord,
} from "@/contracts/release-draft";
import { createReleaseDraftHandlers } from "@/services/release-draft-api";
import { ReleaseDraftRevisionConflictError, type ReleaseDraftRepository } from "@/services/release-draft-repository";

const LAUNCHER_INTEROP_PATH = path.resolve(
  "C:/Project Development/.worktrees/pt-bl-lab-04-vs-auth-20261114/electron/publishing/bismutModDbDraftInterop.cjs",
);

function createMemoryDraftRepo(): ReleaseDraftRepository & { rows: Map<string, ReleaseDraftRecord> } {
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

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}

async function startEphemeralNextHandlerServer(repo: ReleaseDraftRepository) {
  const handlers = createReleaseDraftHandlers({
    resolveAccountId: async (request) => request.headers.get("x-bismut-test-account"),
    repository: repo,
  });

  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const method = req.method ?? "GET";
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const bodyText = method === "GET" || method === "HEAD" ? undefined : await readBody(req);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === "string") headers.set(k, v);
    }
    const nextReq = new Request(url.toString(), { method, headers, body: bodyText });

    let nextRes: Response;
    if (url.pathname === "/api/studio/release-drafts") {
      nextRes = method === "POST" ? await handlers.createOwn(nextReq) : await handlers.listOwn(nextReq);
    } else if (url.pathname.startsWith("/api/studio/release-drafts/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/studio/release-drafts/".length));
      nextRes = method === "PATCH" ? await handlers.syncOwn(nextReq, id) : await handlers.getOwnById(nextReq, id);
    } else {
      nextRes = new Response(JSON.stringify({ error: "Not found" }), { status: 404 });
    }

    res.statusCode = nextRes.status;
    nextRes.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(await nextRes.text());
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Failed to bind ephemeral port");
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

describe("Launcher (05b77dfe) ↔ ModDB Next-Handler Loopback Roundtrip", () => {
  it.skipIf(!existsSync(LAUNCHER_INTEROP_PATH))(
    "führt POST → GET → PATCH, Fremd-Owner 404, alten Revisionshash 409 sowie Publish-/ZIP-Sperre über 127.0.0.1 aus",
    async () => {
      const req = createRequire(import.meta.url);
      const launcherInterop = req(LAUNCHER_INTEROP_PATH);
      const {
        sendReleaseDraftWireRequest,
        validateWireReleaseDraftRecord,
        computeWireRevisionHash,
      } = launcherInterop;

      const repo = createMemoryDraftRepo();
      const server = await startEphemeralNextHandlerServer(repo);
      try {
        // 1. POST (Owner Alpha) über echten Launcher-Transport
        const createRes = await sendReleaseDraftWireRequest({
          baseUrl: server.baseUrl,
          method: "POST",
          accountId: "acc-owner-alpha",
          body: {
            title: "Launcher Loopback Mod",
            version: "1.0.0",
            changelog: "Initial private release draft",
            gameVersions: ["1.21.5"],
            packageSha256: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            clientRequestId: "launcher-loopback-001",
            externalModId: 13423,
            externalMappingVerified: true,
          },
        });
        expect(createRes.status).toBe(201);
        const created = createRes.body.draft;
        expect(validateWireReleaseDraftRecord(created).ok).toBe(true);
        expect(created.revisionHash).toBe(computeWireRevisionHash(created));
        expect(created.state).toBe("draft");
        expect(created.publicMirrorEligible).toBe(false);

        // 2. GET (Owner Alpha) -> 200; GET (Owner Beta) -> 404
        const ownGet = await sendReleaseDraftWireRequest({
          baseUrl: server.baseUrl,
          method: "GET",
          draftId: created.draftId,
          accountId: "acc-owner-alpha",
        });
        expect(ownGet.status).toBe(200);
        expect(ownGet.body.draft.draftId).toBe(created.draftId);

        const foreignGet = await sendReleaseDraftWireRequest({
          baseUrl: server.baseUrl,
          method: "GET",
          draftId: created.draftId,
          accountId: "acc-owner-beta",
        });
        expect(foreignGet.status).toBe(404);

        // 3. PATCH (Owner Alpha) mit aktuellem expectedRevisionHash -> 200 & kein Publish
        const validPatch = await sendReleaseDraftWireRequest({
          baseUrl: server.baseUrl,
          method: "PATCH",
          draftId: created.draftId,
          accountId: "acc-owner-alpha",
          body: {
            version: "1.0.1",
            changelog: "Updated via launcher transport",
            expectedRevisionHash: created.revisionHash,
          },
        });
        expect(validPatch.status).toBe(200);
        const updated = validPatch.body.draft;
        expect(updated.version).toBe("1.0.1");
        expect(updated.state).toBe("draft");
        expect(updated.revisionHash).not.toBe(created.revisionHash);

        // 4. PATCH mit veraltetem expectedRevisionHash -> 409 ohne Überschreibung
        const stalePatch = await sendReleaseDraftWireRequest({
          baseUrl: server.baseUrl,
          method: "PATCH",
          draftId: created.draftId,
          accountId: "acc-owner-alpha",
          body: {
            version: "1.0.2",
            expectedRevisionHash: created.revisionHash,
          },
        });
        expect(stalePatch.status).toBe(409);
        expect(stalePatch.body).toMatchObject({
          code: "revision_conflict",
          currentRevisionHash: updated.revisionHash,
        });
        expect(repo.rows.get(created.draftId)?.version).toBe("1.0.1");

        // 5. Kein Publish und keine ZIP-Bytes
        const publishAttempt = await sendReleaseDraftWireRequest({
          baseUrl: server.baseUrl,
          method: "PATCH",
          draftId: created.draftId,
          accountId: "acc-owner-alpha",
          body: { state: "published_verified", externalReleaseId: 69977 },
        });
        expect(publishAttempt.status).toBe(400);

        const zipAttempt = await sendReleaseDraftWireRequest({
          baseUrl: server.baseUrl,
          method: "POST",
          accountId: "acc-owner-alpha",
          body: { title: "ZipAttempt", version: "1.0.0", zipBase64: "UEsDBBQAAAAI" },
        });
        expect(zipAttempt.status).toBe(400);
      } finally {
        await server.close();
      }
    },
  );
});
