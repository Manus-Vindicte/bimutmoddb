/**
 * PostgreSQL-Repository für private Release-Entwürfe (`pg`/SQL).
 * Strikt eigentümerbezogen, fail-closed ohne DB, kein Publish durch Sync.
 */
import type { Pool } from "pg";
import {
  computeReleaseDraftHash,
  isPublicMirrorEligible,
  type ReleaseDraftRecord,
  type ReleaseDraftState,
} from "@/contracts/release-draft";

export class ReleaseDraftStorageUnavailableError extends Error {
  constructor() {
    super("Kein Release-Entwurf-Speicher konfiguriert.");
    this.name = "ReleaseDraftStorageUnavailableError";
  }
}

export class ReleaseDraftRevisionConflictError extends Error {
  readonly currentRevisionHash: string;

  constructor(currentRevisionHash: string) {
    super("Konkurrierende Änderung erkannt (Revision veraltet).");
    this.name = "ReleaseDraftRevisionConflictError";
    this.currentRevisionHash = currentRevisionHash;
  }
}

export interface CreateReleaseDraftRowInput {
  draftId: string;
  ownerAccountId: string;
  title: string;
  version: string;
  changelog: string;
  gameVersions: string[];
  packageSha256: string | null;
  externalModId: number | null;
  externalMappingVerified: boolean;
}

export interface SyncReleaseDraftRowPatch {
  title?: string;
  version?: string;
  changelog?: string;
  gameVersions?: string[];
  packageSha256?: string | null;
  expectedRevisionHash?: string;
}

export interface ReleaseDraftRepository {
  listByOwner(ownerAccountId: string): Promise<ReleaseDraftRecord[]>;
  getByIdForOwner(draftId: string, ownerAccountId: string): Promise<ReleaseDraftRecord | null>;
  create(input: CreateReleaseDraftRowInput): Promise<ReleaseDraftRecord>;
  syncMetadata(draftId: string, ownerAccountId: string, patch: SyncReleaseDraftRowPatch): Promise<ReleaseDraftRecord | null>;
  confirmOfficialRelease(
    draftId: string,
    ownerAccountId: string,
    verified: { externalModId: number; externalReleaseId: number },
  ): Promise<ReleaseDraftRecord | null>;
}

const COLUMNS = [
  "draft_id",
  "owner_account_id",
  "visibility",
  "state",
  "title",
  "version",
  "changelog",
  "game_versions",
  "package_sha256",
  "external_mod_id",
  "external_release_id",
  "external_mapping_verified",
  "created_at",
  "updated_at",
].join(", ");

interface ReleaseDraftRow {
  draft_id: string;
  owner_account_id: string;
  visibility: "private";
  state: ReleaseDraftState;
  title: string;
  version: string;
  changelog: string;
  game_versions: string[];
  package_sha256: string | null;
  external_mod_id: number | null;
  external_release_id: number | null;
  external_mapping_verified: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function toRecord(row: ReleaseDraftRow): ReleaseDraftRecord {
  const base = {
    draftId: row.draft_id,
    ownerAccountId: row.owner_account_id,
    visibility: "private" as const,
    state: row.state,
    title: row.title,
    version: row.version,
    changelog: row.changelog,
    gameVersions: Array.isArray(row.game_versions) ? row.game_versions : [],
    packageSha256: row.package_sha256,
    externalModId: row.external_mod_id,
    externalReleaseId: row.external_release_id,
    externalMappingVerified: Boolean(row.external_mapping_verified),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
  return {
    ...base,
    publicMirrorEligible: isPublicMirrorEligible(base),
    revisionHash: computeReleaseDraftHash(base),
  };
}

export function createReleaseDraftRepository(pool: Pool | null): ReleaseDraftRepository {
  if (!pool) {
    const unavailable = async () => {
      throw new ReleaseDraftStorageUnavailableError();
    };
    return {
      listByOwner: unavailable,
      getByIdForOwner: unavailable,
      create: unavailable,
      syncMetadata: unavailable,
      confirmOfficialRelease: unavailable,
    };
  }

  return {
    async listByOwner(ownerAccountId) {
      const result = await pool.query<ReleaseDraftRow>(
        `SELECT ${COLUMNS} FROM release_draft WHERE owner_account_id = $1 ORDER BY updated_at DESC`,
        [ownerAccountId],
      );
      return result.rows.map(toRecord);
    },

    async getByIdForOwner(draftId, ownerAccountId) {
      const result = await pool.query<ReleaseDraftRow>(
        `SELECT ${COLUMNS} FROM release_draft WHERE draft_id = $1 AND owner_account_id = $2`,
        [draftId, ownerAccountId],
      );
      const row = result.rows[0];
      return row ? toRecord(row) : null;
    },

    async create(input) {
      const result = await pool.query<ReleaseDraftRow>(
        `INSERT INTO release_draft (
           draft_id, owner_account_id, visibility, state, title, version, changelog,
           game_versions, package_sha256, external_mod_id, external_release_id, external_mapping_verified
         )
         VALUES ($1, $2, 'private', 'draft', $3, $4, $5, $6::jsonb, $7, $8, NULL, $9)
         RETURNING ${COLUMNS}`,
        [
          input.draftId,
          input.ownerAccountId,
          input.title,
          input.version,
          input.changelog,
          JSON.stringify(input.gameVersions),
          input.packageSha256,
          input.externalModId,
          input.externalMappingVerified,
        ],
      );
      return toRecord(result.rows[0]);
    },

    async syncMetadata(draftId, ownerAccountId, patch) {
      const updateSql = `UPDATE release_draft
         SET title = COALESCE($3, title),
             version = COALESCE($4, version),
             changelog = COALESCE($5, changelog),
             game_versions = COALESCE($6::jsonb, game_versions),
             package_sha256 = CASE WHEN $7::boolean THEN $8 ELSE package_sha256 END,
             updated_at = now()
         WHERE draft_id = $1 AND owner_account_id = $2
         RETURNING ${COLUMNS}`;
      const updateParams = [
        draftId,
        ownerAccountId,
        patch.title ?? null,
        patch.version ?? null,
        patch.changelog ?? null,
        patch.gameVersions !== undefined ? JSON.stringify(patch.gameVersions) : null,
        patch.packageSha256 !== undefined,
        patch.packageSha256 ?? null,
      ];

      if (!patch.expectedRevisionHash) {
        const result = await pool.query<ReleaseDraftRow>(updateSql, updateParams);
        const row = result.rows[0];
        return row ? toRecord(row) : null;
      }

      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const locked = await client.query<ReleaseDraftRow>(
          `SELECT ${COLUMNS} FROM release_draft WHERE draft_id = $1 AND owner_account_id = $2 FOR UPDATE`,
          [draftId, ownerAccountId],
        );
        const currentRow = locked.rows[0];
        if (!currentRow) {
          await client.query("ROLLBACK");
          return null;
        }
        const current = toRecord(currentRow);
        if (current.revisionHash.toLowerCase() !== patch.expectedRevisionHash.toLowerCase()) {
          await client.query("ROLLBACK");
          throw new ReleaseDraftRevisionConflictError(current.revisionHash);
        }
        const updated = await client.query<ReleaseDraftRow>(updateSql, updateParams);
        await client.query("COMMIT");
        const row = updated.rows[0];
        return row ? toRecord(row) : null;
      } catch (error) {
        if (!(error instanceof ReleaseDraftRevisionConflictError)) {
          try {
            await client.query("ROLLBACK");
          } catch {
            // ignore rollback error after original failure
          }
        }
        throw error;
      } finally {
        client.release();
      }
    },

    async confirmOfficialRelease(draftId, ownerAccountId, verified) {
      const result = await pool.query<ReleaseDraftRow>(
        `UPDATE release_draft
         SET state = 'published_verified',
             external_mod_id = $3,
             external_release_id = $4,
             external_mapping_verified = TRUE,
             updated_at = now()
         WHERE draft_id = $1 AND owner_account_id = $2
         RETURNING ${COLUMNS}`,
        [draftId, ownerAccountId, verified.externalModId, verified.externalReleaseId],
      );
      const row = result.rows[0];
      return row ? toRecord(row) : null;
    },
  };
}
