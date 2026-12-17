/**
 * Deterministischer Regressionstest für gleichzeitige PATCH-Synchronisation
 * auf privaten Release-Entwürfen mit identischem `expectedRevisionHash`.
 *
 * Hinweis: Verwendet einen deterministischen In-Process-Pool-Stub mit
 * Row-Lock-Serialisierung (`FOR UPDATE`) gegen `createReleaseDraftRepository`
 * und `createReleaseDraftHandlers`. Eine echte PostgreSQL-Integration bleibt
 * ohne laufende Test-DB explizit offen.
 */
import type { Pool, PoolClient } from "pg";
import { describe, expect, it } from "vitest";
import { createReleaseDraftHandlers } from "@/services/release-draft-api";
import { createReleaseDraftRepository } from "@/services/release-draft-repository";

interface StoredRow {
  draft_id: string;
  owner_account_id: string;
  visibility: "private";
  state: "draft" | "published_verified";
  title: string;
  version: string;
  changelog: string;
  game_versions: string[];
  package_sha256: string | null;
  external_mod_id: number | null;
  external_release_id: number | null;
  external_mapping_verified: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Simuliert einen PostgreSQL-Pool mit echtem `SELECT ... FOR UPDATE`-Row-Lock
 * und deterministischem Yield vor `UPDATE`, sodass eine nicht-atomare
 * Check-then-Update-Implementierung garantiert fehlschlagen würde.
 */
function createRowLockingStubPool() {
  const rows = new Map<string, StoredRow>();
  const rowLocks = new Map<string, Promise<void>>();
  const queries: string[] = [];
  let tick = 0;

  async function acquireLock(key: string): Promise<() => void> {
    while (rowLocks.has(key)) {
      await rowLocks.get(key);
    }
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    rowLocks.set(key, gate);
    return () => {
      rowLocks.delete(key);
      release();
    };
  }

  async function executeQuery(sql: string, params: unknown[] = [], heldLocks?: Array<() => void>) {
    queries.push(sql.trim().split(/\s+/).slice(0, 3).join(" "));
    const normalized = sql.replace(/\s+/g, " ").trim();

    if (normalized === "BEGIN") {
      return { rows: [] };
    }
    if (normalized === "COMMIT" || normalized === "ROLLBACK") {
      if (heldLocks) {
        while (heldLocks.length > 0) {
          heldLocks.pop()?.();
        }
      }
      return { rows: [] };
    }

    if (normalized.startsWith("SELECT") && normalized.includes("WHERE owner_account_id = $1")) {
      const ownerId = String(params[0]);
      const list = [...rows.values()].filter((r) => r.owner_account_id === ownerId);
      return { rows: list };
    }

    if (normalized.startsWith("SELECT") && normalized.includes("FOR UPDATE")) {
      const draftId = String(params[0]);
      const ownerId = String(params[1]);
      if (heldLocks) {
        const release = await acquireLock(draftId);
        heldLocks.push(release);
      }
      // Künstlicher async-Yield: ohne FOR UPDATE würden zwei parallele Requests
      // beide denselben alten Zustand lesen.
      await new Promise((resolve) => setTimeout(resolve, 15));
      const hit = rows.get(draftId);
      return { rows: hit && hit.owner_account_id === ownerId ? [{ ...hit }] : [] };
    }

    if (normalized.startsWith("SELECT") && normalized.includes("WHERE draft_id = $1 AND owner_account_id = $2")) {
      const draftId = String(params[0]);
      const ownerId = String(params[1]);
      const hit = rows.get(draftId);
      return { rows: hit && hit.owner_account_id === ownerId ? [{ ...hit }] : [] };
    }

    if (normalized.startsWith("INSERT INTO release_draft")) {
      const now = new Date(Date.UTC(2026, 11, 17, 4, 0, ++tick)).toISOString();
      const row: StoredRow = {
        draft_id: String(params[0]),
        owner_account_id: String(params[1]),
        visibility: "private",
        state: "draft",
        title: String(params[2]),
        version: String(params[3]),
        changelog: String(params[4]),
        game_versions: JSON.parse(String(params[5])) as string[],
        package_sha256: params[6] === null ? null : String(params[6]),
        external_mod_id: params[7] === null ? null : Number(params[7]),
        external_release_id: null,
        external_mapping_verified: Boolean(params[8]),
        created_at: now,
        updated_at: now,
      };
      rows.set(row.draft_id, row);
      return { rows: [{ ...row }] };
    }

    if (normalized.startsWith("UPDATE release_draft")) {
      const draftId = String(params[0]);
      const ownerId = String(params[1]);
      const hit = rows.get(draftId);
      if (!hit || hit.owner_account_id !== ownerId) {
        return { rows: [] };
      }
      const next: StoredRow = {
        ...hit,
        title: params[2] !== null && params[2] !== undefined ? String(params[2]) : hit.title,
        version: params[3] !== null && params[3] !== undefined ? String(params[3]) : hit.version,
        changelog: params[4] !== null && params[4] !== undefined ? String(params[4]) : hit.changelog,
        game_versions: params[5] !== null && params[5] !== undefined
          ? (JSON.parse(String(params[5])) as string[])
          : hit.game_versions,
        package_sha256: Boolean(params[6])
          ? (params[7] === null ? null : String(params[7]))
          : hit.package_sha256,
        updated_at: new Date(Date.UTC(2026, 11, 17, 4, 0, ++tick)).toISOString(),
      };
      rows.set(draftId, next);
      return { rows: [{ ...next }] };
    }

    throw new Error(`Unbekannte Stub-SQL-Abfrage: ${normalized}`);
  }

  const pool = {
    query: (sql: string, params?: unknown[]) => executeQuery(sql, params),
    connect: async (): Promise<PoolClient> => {
      const heldLocks: Array<() => void> = [];
      return {
        query: (sql: string, params?: unknown[]) => executeQuery(sql, params, heldLocks),
        release: () => {
          while (heldLocks.length > 0) {
            heldLocks.pop()?.();
          }
        },
      } as unknown as PoolClient;
    },
  } as unknown as Pool;

  return { pool, rows, queries };
}

describe("Private Draft-Synchronisation: gleichzeitige PATCH-Requests", () => {
  it("lässt bei zwei gleichzeitigen PATCH mit identischem expectedRevisionHash exakt eine Änderung gewinnen und liefert 409 mit Gewinner-Revision", async () => {
    const stub = createRowLockingStubPool();
    const handlers = createReleaseDraftHandlers({
      resolveAccountId: async (req) => req.headers.get("x-bismut-test-account"),
      repository: createReleaseDraftRepository(stub.pool),
    });

    // 1. Entwurf anlegen
    const createRes = await handlers.createOwn(
      new Request("http://127.0.0.1/api/studio/release-drafts", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-bismut-test-account": "acc-owner-alpha",
        },
        body: JSON.stringify({
          title: "Concurrent Draft Mod",
          version: "1.0.0",
          changelog: "Initial",
          gameVersions: ["1.21.5"],
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const createdBody = (await createRes.json()) as {
      draft: { draftId: string; revisionHash: string };
    };
    const { draftId, revisionHash: baseRevision } = createdBody.draft;

    // 2. Zwei gleichzeitige PATCH-Requests mit identischem expectedRevisionHash
    const [resA, resB] = await Promise.all([
      handlers.syncOwn(
        new Request(`http://127.0.0.1/api/studio/release-drafts/${draftId}`, {
          method: "PATCH",
          headers: {
            "content-type": "application/json",
            "x-bismut-test-account": "acc-owner-alpha",
          },
          body: JSON.stringify({
            changelog: "Update from Request A",
            expectedRevisionHash: baseRevision,
          }),
        }),
        draftId,
      ),
      handlers.syncOwn(
        new Request(`http://127.0.0.1/api/studio/release-drafts/${draftId}`, {
          method: "PATCH",
          headers: {
            "content-type": "application/json",
            "x-bismut-test-account": "acc-owner-alpha",
          },
          body: JSON.stringify({
            changelog: "Update from Request B",
            expectedRevisionHash: baseRevision,
          }),
        }),
        draftId,
      ),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const winnerRes = resA.status === 200 ? resA : resB;
    const loserRes = resA.status === 409 ? resA : resB;

    const winnerBody = (await winnerRes.json()) as {
      draft: { revisionHash: string; changelog: string; state: string; publicMirrorEligible: boolean };
    };
    const loserBody = (await loserRes.json()) as {
      code: string;
      currentRevisionHash: string;
    };

    expect(winnerBody.draft.revisionHash).not.toBe(baseRevision);
    expect(winnerBody.draft.state).toBe("draft");
    expect(winnerBody.draft.publicMirrorEligible).toBe(false);
    expect(loserBody.code).toBe("revision_conflict");
    expect(loserBody.currentRevisionHash).toBe(winnerBody.draft.revisionHash);

    // 3. Readback bestätigt: Gewinner-Zustand wurde nicht still überschrieben
    const readback = await handlers.getOwnById(
      new Request(`http://127.0.0.1/api/studio/release-drafts/${draftId}`, {
        method: "GET",
        headers: { "x-bismut-test-account": "acc-owner-alpha" },
      }),
      draftId,
    );
    expect(readback.status).toBe(200);
    const readbackBody = (await readback.json()) as {
      draft: { revisionHash: string; changelog: string };
    };
    expect(readbackBody.draft.revisionHash).toBe(winnerBody.draft.revisionHash);
    expect(readbackBody.draft.changelog).toBe(winnerBody.draft.changelog);
  });

  it("behält bestehende manuelle Aufrufer ohne expectedRevisionHash unverändert bei (kein BEGIN/FOR UPDATE)", async () => {
    const stub = createRowLockingStubPool();
    const handlers = createReleaseDraftHandlers({
      resolveAccountId: async (req) => req.headers.get("x-bismut-test-account"),
      repository: createReleaseDraftRepository(stub.pool),
    });

    const createRes = await handlers.createOwn(
      new Request("http://127.0.0.1/api/studio/release-drafts", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-bismut-test-account": "acc-owner-alpha",
        },
        body: JSON.stringify({
          title: "Manual Caller Mod",
          version: "1.0.0",
          changelog: "Initial",
          gameVersions: ["1.21.5"],
        }),
      }),
    );
    const { draft } = (await createRes.json()) as { draft: { draftId: string } };
    stub.queries.length = 0;

    const patchRes = await handlers.syncOwn(
      new Request(`http://127.0.0.1/api/studio/release-drafts/${draft.draftId}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          "x-bismut-test-account": "acc-owner-alpha",
        },
        body: JSON.stringify({ changelog: "Manual update without hash" }),
      }),
      draft.draftId,
    );
    expect(patchRes.status).toBe(200);
    expect(stub.queries).not.toContain("BEGIN");
  });
});
