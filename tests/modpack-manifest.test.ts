/**
 * Qualifikation: Teilbare Modpack-Manifeste (pg/SQL, Eigentümerzugriff,
 * ausdrücklich freigegebenes Lesen, deterministischer SHA-256, Fail-Closed).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { Pool } from "pg";
import {
  computeManifestSha256,
  type ModpackManifestPayload,
  type ModpackManifestRecord,
} from "@/contracts/modpack-manifest";
import {
  createModpackManifestRepository,
  type ModpackManifestRepository,
} from "@/services/modpack-manifest-repository";
import { createModpackManifestHandlers } from "@/services/modpack-manifest-api";
import { createReleaseDraftHandlers } from "@/services/release-draft-api";
import { createReleaseDraftRepository } from "@/services/release-draft-repository";
import { GET as routeListOwn, POST as routeCreateOwn } from "@/app/api/modpacks/manifests/route";
import { GET as routeGetShared } from "@/app/api/modpacks/shared/[slug]/route";

const SAMPLE_PAYLOAD: ModpackManifestPayload = {
  schemaVersion: 1,
  title: "Winter Coop Pack",
  gameVersion: "1.21.5",
  entries: [
    { modId: 13423, modidstr: "alegacysteamworks", version: "2.1.0", pinned: true },
    { modId: 11626, modidstr: "newfiesplayerlist", version: "1.1.2", pinned: true },
  ],
};

function memoryManifestRepo(): ModpackManifestRepository & { rows: Map<string, ModpackManifestRecord> } {
  const rows = new Map<string, ModpackManifestRecord>();
  return {
    rows,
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
      const updated: ModpackManifestRecord = {
        ...hit,
        visibility,
        shareSlug,
        updatedAt: new Date().toISOString(),
      };
      rows.set(id, updated);
      return updated;
    },
  };
}

describe("Teilbare Modpack-Manifeste (pg/SQL & Fail-Closed)", () => {
  it("berechnet deterministische SHA-256-Hashes unabhängig von der Eintragsreihenfolge", () => {
    const hashA = computeManifestSha256(SAMPLE_PAYLOAD);
    const hashB = computeManifestSha256({
      ...SAMPLE_PAYLOAD,
      entries: [...SAMPLE_PAYLOAD.entries].reverse(),
    });
    expect(hashA).toMatch(/^[a-f0-9]{64}$/);
    expect(hashA).toBe(hashB);
  });

  it("bleibt über die echten Next-Routen ohne Session/DB fail-closed (401 / 503)", async () => {
    const listRes = await routeListOwn(new Request("http://localhost/api/modpacks/manifests"));
    expect(listRes.status).toBe(401);

    const postRes = await routeCreateOwn(new Request("http://localhost/api/modpacks/manifests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visibility: "private", payload: SAMPLE_PAYLOAD }),
    }));
    expect(postRes.status).toBe(401);

    const sharedRes = await routeGetShared(
      new Request("http://localhost/api/modpacks/shared/validSlug123"),
      { params: Promise.resolve({ slug: "validSlug123" }) },
    );
    expect(sharedRes.status).toBe(503);
  });

  it("trennt Eigentümerzugriff und ausdrücklich freigegebenes Lesen sauber", async () => {
    const repo = memoryManifestRepo();
    const ownerA = createModpackManifestHandlers({ resolveAccountId: async () => "acc-owner-a", repository: repo });
    const ownerB = createModpackManifestHandlers({ resolveAccountId: async () => "acc-owner-b", repository: repo });
    const anon = createModpackManifestHandlers({ resolveAccountId: async () => null, repository: repo });

    // Owner A erstellt privates Manifest (Body-ownerAccountId wird ignoriert)
    const createdRes = await ownerA.createOwn(new Request("http://localhost/api/modpacks/manifests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ownerAccountId: "acc-owner-b", visibility: "private", payload: SAMPLE_PAYLOAD }),
    }));
    expect(createdRes.status).toBe(201);
    const { manifest } = await createdRes.json();
    expect(manifest.ownerAccountId).toBe("acc-owner-a");
    expect(manifest.visibility).toBe("private");
    expect(manifest.shareSlug).toBeNull();
    expect(manifest.manifestHash).toBe(computeManifestSha256(SAMPLE_PAYLOAD));

    // Owner A darf lesen; Owner B sieht 404 (keine Existenzpreisgabe)
    expect((await ownerA.getOwnById(new Request("http://localhost"), manifest.id)).status).toBe(200);
    expect((await ownerB.getOwnById(new Request("http://localhost"), manifest.id)).status).toBe(404);
    expect((await ownerB.patchOwnVisibility(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visibility: "shared" }),
    }), manifest.id)).status).toBe(404);

    // Owner A gibt Manifest ausdrücklich frei
    const sharedPatch = await ownerA.patchOwnVisibility(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visibility: "shared" }),
    }), manifest.id);
    expect(sharedPatch.status).toBe(200);
    const sharedBody = await sharedPatch.json();
    const slug: string = sharedBody.manifest.shareSlug;
    expect(slug).toMatch(/^[A-Za-z0-9_-]{6,64}$/);

    // Ausdrücklich freigegebenes Lesen ohne Session möglich, aber ohne ownerAccountId
    const publicRead = await anon.getSharedBySlug(slug);
    expect(publicRead.status).toBe(200);
    const publicJson = await publicRead.json();
    expect(publicJson.manifest).toMatchObject({
      id: manifest.id,
      visibility: "shared",
      shareSlug: slug,
      manifestHash: manifest.manifestHash,
      payload: SAMPLE_PAYLOAD,
    });
    expect(publicJson.manifest.ownerAccountId).toBeUndefined();

    // Widerruf auf private sperrt den alten Share-Slug sofort wieder
    const revokedPatch = await ownerA.patchOwnVisibility(new Request("http://localhost", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visibility: "private" }),
    }), manifest.id);
    expect(revokedPatch.status).toBe(200);
    expect((await anon.getSharedBySlug(slug)).status).toBe(404);
  });

  it("erzeugt parametrisierte pg-SQL-Abfragen und enthält die Migration 0002_modpack_manifest.sql", async () => {
    const sqlPath = path.resolve(__dirname, "..", "db", "migrations", "0002_modpack_manifest.sql");
    const migrationSql = readFileSync(sqlPath, "utf8");
    expect(migrationSql).toContain("CREATE TABLE IF NOT EXISTS modpack_manifest");
    expect(migrationSql).toContain("visibility IN ('private', 'shared')");

    const queryMock = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [] }));
    const pgRepo = createModpackManifestRepository({ query: queryMock } as unknown as Pool);
    await pgRepo.getByIdForOwner("m-1", "acc-1");
    await pgRepo.getSharedBySlug("slug123456");

    expect(queryMock).toHaveBeenCalledTimes(2);
    expect(queryMock.mock.calls[0][0]).toContain("WHERE id = $1 AND owner_account_id = $2");
    expect(queryMock.mock.calls[0][1]).toEqual(["m-1", "acc-1"]);
    expect(queryMock.mock.calls[1][0]).toContain("WHERE share_slug = $1 AND visibility = 'shared'");
    expect(queryMock.mock.calls[1][1]).toEqual(["slug123456"]);
  });

  it.skipIf(!process.env.DATABASE_URL)("qualifiziert die echte lokale PostgreSQL-Migration und SQL-Roundtrips", async () => {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
    const sqlPath = path.resolve(__dirname, "..", "db", "migrations", "0002_modpack_manifest.sql");
    const migrationSql = readFileSync(sqlPath, "utf8");
    const repo = createModpackManifestRepository(pool);
    const id = `test-manifest-${Date.now()}`;
    try {
      await pool.query(migrationSql);
      const created = await repo.create({
        id,
        ownerAccountId: "test-owner-pg",
        visibility: "private",
        shareSlug: null,
        manifestHash: computeManifestSha256(SAMPLE_PAYLOAD),
        payload: SAMPLE_PAYLOAD,
      });
      expect((await repo.getByIdForOwner(id, "test-owner-pg"))?.id).toBe(created.id);
      expect(await repo.getByIdForOwner(id, "other-owner")).toBeNull();

      const slug = `pg_${Date.now().toString(36)}`;
      await repo.updateVisibility(id, "test-owner-pg", "shared", slug);
      expect((await repo.getSharedBySlug(slug))?.id).toBe(id);
    } finally {
      await pool.query("DELETE FROM modpack_manifest WHERE id = $1", [id]);
      await pool.end();
    }
  });

  const isolatedPgTestUrl = process.env.BISMUT_MODDB_PG_TEST_URL?.trim() || "";

  it.skipIf(!isolatedPgTestUrl)(
    "qualifiziert echte PostgreSQL-Revisionskonkurrenz (2 parallele PATCH mit gleichem Hash, Readback, Fremd-Owner 404)",
    async () => {
      const pool = new Pool({ connectionString: isolatedPgTestUrl, max: 4 });
      const sqlPath = path.resolve(__dirname, "..", "db", "migrations", "0003_release_draft.sql");
      const migrationSql = readFileSync(sqlPath, "utf8");
      const handlers = createReleaseDraftHandlers({
        resolveAccountId: async (req) => req.headers.get("x-bismut-test-account"),
        repository: createReleaseDraftRepository(pool),
      });

      let createdDraftId: string | null = null;
      const runTag = `pg-race-${Date.now()}`;
      const ownerA = `test-owner-a-${runTag}`;
      const ownerB = `test-owner-b-${runTag}`;

      try {
        await pool.query(migrationSql);

        const createRes = await handlers.createOwn(
          new Request("http://127.0.0.1/api/studio/release-drafts", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "x-bismut-test-account": ownerA,
            },
            body: JSON.stringify({
              title: `PG Concurrency Draft ${runTag}`,
              version: "1.0.0",
              changelog: "Initial PG draft",
              gameVersions: ["1.21.5"],
            }),
          }),
        );
        expect(createRes.status).toBe(201);
        const createdJson = (await createRes.json()) as {
          draft: { draftId: string; revisionHash: string };
        };
        createdDraftId = createdJson.draft.draftId;
        const baseRevision = createdJson.draft.revisionHash;

        const [resA, resB] = await Promise.all([
          handlers.syncOwn(
            new Request(`http://127.0.0.1/api/studio/release-drafts/${createdDraftId}`, {
              method: "PATCH",
              headers: {
                "content-type": "application/json",
                "x-bismut-test-account": ownerA,
              },
              body: JSON.stringify({
                changelog: "PG concurrent update A",
                expectedRevisionHash: baseRevision,
              }),
            }),
            createdDraftId,
          ),
          handlers.syncOwn(
            new Request(`http://127.0.0.1/api/studio/release-drafts/${createdDraftId}`, {
              method: "PATCH",
              headers: {
                "content-type": "application/json",
                "x-bismut-test-account": ownerA,
              },
              body: JSON.stringify({
                changelog: "PG concurrent update B",
                expectedRevisionHash: baseRevision,
              }),
            }),
            createdDraftId,
          ),
        ]);

        expect([resA.status, resB.status].sort((a, b) => a - b)).toEqual([200, 409]);

        const winnerRes = resA.status === 200 ? resA : resB;
        const loserRes = resA.status === 409 ? resA : resB;
        const winnerJson = (await winnerRes.json()) as {
          draft: { revisionHash: string; changelog: string; state: string; publicMirrorEligible: boolean };
        };
        const loserJson = (await loserRes.json()) as {
          code: string;
          currentRevisionHash: string;
        };

        expect(winnerJson.draft.revisionHash).not.toBe(baseRevision);
        expect(winnerJson.draft.state).toBe("draft");
        expect(winnerJson.draft.publicMirrorEligible).toBe(false);
        expect(loserJson.code).toBe("revision_conflict");
        expect(loserJson.currentRevisionHash).toBe(winnerJson.draft.revisionHash);

        // Readback für Owner A
        const readbackRes = await handlers.getOwnById(
          new Request(`http://127.0.0.1/api/studio/release-drafts/${createdDraftId}`, {
            method: "GET",
            headers: { "x-bismut-test-account": ownerA },
          }),
          createdDraftId,
        );
        expect(readbackRes.status).toBe(200);
        const readbackJson = (await readbackRes.json()) as {
          draft: { revisionHash: string; changelog: string };
        };
        expect(readbackJson.draft.revisionHash).toBe(winnerJson.draft.revisionHash);
        expect(readbackJson.draft.changelog).toBe(winnerJson.draft.changelog);

        // Fremd-Owner B bleibt fail-closed 404 (GET & PATCH)
        const foreignGet = await handlers.getOwnById(
          new Request(`http://127.0.0.1/api/studio/release-drafts/${createdDraftId}`, {
            method: "GET",
            headers: { "x-bismut-test-account": ownerB },
          }),
          createdDraftId,
        );
        expect(foreignGet.status).toBe(404);

        const foreignPatch = await handlers.syncOwn(
          new Request(`http://127.0.0.1/api/studio/release-drafts/${createdDraftId}`, {
            method: "PATCH",
            headers: {
              "content-type": "application/json",
              "x-bismut-test-account": ownerB,
            },
            body: JSON.stringify({
              changelog: "Foreign overwrite attempt",
              expectedRevisionHash: winnerJson.draft.revisionHash,
            }),
          }),
          createdDraftId,
        );
        expect(foreignPatch.status).toBe(404);
      } finally {
        if (createdDraftId) {
          await pool.query("DELETE FROM release_draft WHERE draft_id = $1", [createdDraftId]);
        }
        await pool.end();
      }
    },
  );
});
