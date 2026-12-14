/**
 * Profil-Repository (PT-BMD-010). Der Profiltyp ist keine Rolle und wird
 * getrennt von Identität, Grants und Berechtigungen gespeichert.
 */
import type { Pool } from "pg";
import type { AccountProfile, ProfileType } from "@/contracts/profile";

export interface ProfileRepository {
  get(accountId: string): Promise<AccountProfile | null>;
  upsert(accountId: string, profileType: ProfileType): Promise<AccountProfile>;
}

export class ProfileStorageUnavailableError extends Error {
  constructor() {
    super("Kein Profil-Speicher konfiguriert.");
    this.name = "ProfileStorageUnavailableError";
  }
}

const COLUMNS = "account_id, profile_type, updated_at";

interface ProfileRow {
  account_id: string;
  profile_type: ProfileType;
  updated_at: Date;
}

function toProfile(row: ProfileRow): AccountProfile {
  return {
    accountId: row.account_id,
    profileType: row.profile_type,
    updatedAt: row.updated_at.toISOString(),
  };
}

/** Ohne Pool wird nichts gespeichert (fail-closed), nie ein Demo-Ersatz. */
export function createProfileRepository(pool: Pool | null): ProfileRepository {
  if (!pool) {
    const unavailable = async () => { throw new ProfileStorageUnavailableError(); };
    return { get: unavailable, upsert: unavailable };
  }

  return {
    async get(accountId) {
      const result = await pool.query<ProfileRow>(
        `SELECT ${COLUMNS} FROM account_profile WHERE account_id = $1`,
        [accountId],
      );
      const row = result.rows[0];
      return row ? toProfile(row) : null;
    },

    async upsert(accountId, profileType) {
      const result = await pool.query<ProfileRow>(
        `INSERT INTO account_profile (account_id, profile_type)
         VALUES ($1, $2)
         ON CONFLICT (account_id)
         DO UPDATE SET profile_type = EXCLUDED.profile_type, updated_at = now()
         RETURNING ${COLUMNS}`,
        [accountId, profileType],
      );
      return toProfile(result.rows[0]);
    },
  };
}
