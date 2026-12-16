/**
 * PostgreSQL-Repository für teilbare Modpack-Manifeste (`pg`/SQL).
 * Ohne konfigurierte Datenbank (`pool === null`) bleibt jeder Zugriff
 * fail-closed (`ModpackManifestStorageUnavailableError`), nie Demo-Ersatz.
 */
import type { Pool } from "pg";
import type {
  ManifestVisibility,
  ModpackManifestPayload,
  ModpackManifestRecord,
} from "@/contracts/modpack-manifest";

export class ModpackManifestStorageUnavailableError extends Error {
  constructor() {
    super("Kein Modpack-Manifest-Speicher konfiguriert.");
    this.name = "ModpackManifestStorageUnavailableError";
  }
}

export interface CreateManifestRowInput {
  id: string;
  ownerAccountId: string;
  visibility: ManifestVisibility;
  shareSlug: string | null;
  manifestHash: string;
  payload: ModpackManifestPayload;
}

export interface ModpackManifestRepository {
  listByOwner(ownerAccountId: string): Promise<ModpackManifestRecord[]>;
  getByIdForOwner(id: string, ownerAccountId: string): Promise<ModpackManifestRecord | null>;
  getSharedBySlug(shareSlug: string): Promise<ModpackManifestRecord | null>;
  create(input: CreateManifestRowInput): Promise<ModpackManifestRecord>;
  updateVisibility(
    id: string,
    ownerAccountId: string,
    visibility: ManifestVisibility,
    shareSlug: string | null,
  ): Promise<ModpackManifestRecord | null>;
}

const COLUMNS = "id, owner_account_id, visibility, share_slug, manifest_hash, payload, created_at, updated_at";

interface ManifestRow {
  id: string;
  owner_account_id: string;
  visibility: ManifestVisibility;
  share_slug: string | null;
  manifest_hash: string;
  payload: ModpackManifestPayload;
  created_at: Date | string;
  updated_at: Date | string;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function toRecord(row: ManifestRow): ModpackManifestRecord {
  return {
    id: row.id,
    ownerAccountId: row.owner_account_id,
    visibility: row.visibility,
    shareSlug: row.share_slug,
    manifestHash: row.manifest_hash,
    payload: row.payload,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export function createModpackManifestRepository(pool: Pool | null): ModpackManifestRepository {
  if (!pool) {
    const unavailable = async () => {
      throw new ModpackManifestStorageUnavailableError();
    };
    return {
      listByOwner: unavailable,
      getByIdForOwner: unavailable,
      getSharedBySlug: unavailable,
      create: unavailable,
      updateVisibility: unavailable,
    };
  }

  return {
    async listByOwner(ownerAccountId) {
      const result = await pool.query<ManifestRow>(
        `SELECT ${COLUMNS} FROM modpack_manifest WHERE owner_account_id = $1 ORDER BY updated_at DESC`,
        [ownerAccountId],
      );
      return result.rows.map(toRecord);
    },

    async getByIdForOwner(id, ownerAccountId) {
      const result = await pool.query<ManifestRow>(
        `SELECT ${COLUMNS} FROM modpack_manifest WHERE id = $1 AND owner_account_id = $2`,
        [id, ownerAccountId],
      );
      const row = result.rows[0];
      return row ? toRecord(row) : null;
    },

    async getSharedBySlug(shareSlug) {
      const result = await pool.query<ManifestRow>(
        `SELECT ${COLUMNS} FROM modpack_manifest WHERE share_slug = $1 AND visibility = 'shared'`,
        [shareSlug],
      );
      const row = result.rows[0];
      return row ? toRecord(row) : null;
    },

    async create(input) {
      const result = await pool.query<ManifestRow>(
        `INSERT INTO modpack_manifest (id, owner_account_id, visibility, share_slug, manifest_hash, payload)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)
         RETURNING ${COLUMNS}`,
        [
          input.id,
          input.ownerAccountId,
          input.visibility,
          input.shareSlug,
          input.manifestHash,
          JSON.stringify(input.payload),
        ],
      );
      return toRecord(result.rows[0]);
    },

    async updateVisibility(id, ownerAccountId, visibility, shareSlug) {
      const result = await pool.query<ManifestRow>(
        `UPDATE modpack_manifest
         SET visibility = $3, share_slug = $4, updated_at = now()
         WHERE id = $1 AND owner_account_id = $2
         RETURNING ${COLUMNS}`,
        [id, ownerAccountId, visibility, shareSlug],
      );
      const row = result.rows[0];
      return row ? toRecord(row) : null;
    },
  };
}
