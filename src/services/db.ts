/**
 * PostgreSQL-Zugang (PT-BMD-010).
 *
 * Ohne authorized DATABASE_URL gibt es keinen Zugang: getPool() liefert null
 * und die Profil-Routen antworten fail-closed mit 503. Es wird keine
 * Demo-Datenbank als Ersatz geöffnet.
 */
import { Pool } from "pg";

let pool: Pool | null | undefined;

export function getPool(): Pool | null {
  if (pool === undefined) {
    const url = process.env.DATABASE_URL;
    pool = url ? new Pool({ connectionString: url, max: 4 }) : null;
  }
  return pool;
}
