/**
 * Reproduzierbarer lokaler PostgreSQL-Qualifikationslauf für
 * `0002_modpack_manifest.sql` und `0003_release_draft.sql`.
 *
 * Aufruf (sobald lokales PostgreSQL läuft):
 *   DATABASE_URL="postgres://..." node tools/qualify-pg-manifests.mjs
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error(JSON.stringify({ ok: false, blocker: "DATABASE_URL ist nicht gesetzt (kein lokaler PostgreSQL-Dienst aktiv)." }));
  process.exit(2);
}

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const pool = new Pool({ connectionString: databaseUrl, max: 2 });
const manifestId = `qualify-manifest-${Date.now()}`;
const draftId = `draft_qualify_${Date.now()}`;

try {
  for (const file of ["0002_modpack_manifest.sql", "0003_release_draft.sql"]) {
    const sql = readFileSync(path.join(root, "db", "migrations", file), "utf8");
    await pool.query(sql);
  }

  const payload = { schemaVersion: 1, title: "PG Qualify Pack", gameVersion: "1.21.5", entries: [{ modId: 13423, pinned: true }] };
  const hash = createHash("sha256").update(JSON.stringify(payload)).digest("hex");

  await pool.query(
    `INSERT INTO modpack_manifest (id, owner_account_id, visibility, share_slug, manifest_hash, payload)
     VALUES ($1, $2, 'private', NULL, $3, $4::jsonb)`,
    [manifestId, "owner-a", hash, JSON.stringify(payload)],
  );

  const ownHit = await pool.query("SELECT id FROM modpack_manifest WHERE id = $1 AND owner_account_id = $2", [manifestId, "owner-a"]);
  const foreignHit = await pool.query("SELECT id FROM modpack_manifest WHERE id = $1 AND owner_account_id = $2", [manifestId, "owner-b"]);
  const slug = `q_${Date.now().toString(36)}`;
  await pool.query("UPDATE modpack_manifest SET visibility = 'shared', share_slug = $2 WHERE id = $1 AND owner_account_id = 'owner-a'", [manifestId, slug]);
  const sharedHit = await pool.query("SELECT id FROM modpack_manifest WHERE share_slug = $1 AND visibility = 'shared'", [slug]);

  await pool.query(
    `INSERT INTO release_draft (draft_id, owner_account_id, visibility, state, title, version, game_versions)
     VALUES ($1, $2, 'private', 'draft', 'PG Qualify Mod', '0.1.0', '["1.21.5"]'::jsonb)`,
    [draftId, "owner-a"],
  );
  const draftHit = await pool.query("SELECT draft_id, visibility, state FROM release_draft WHERE draft_id = $1 AND owner_account_id = $2", [draftId, "owner-a"]);

  console.log(JSON.stringify({
    ok: ownHit.rowCount === 1 && foreignHit.rowCount === 0 && sharedHit.rowCount === 1 && draftHit.rowCount === 1,
    ownCount: ownHit.rowCount,
    foreignCount: foreignHit.rowCount,
    sharedCount: sharedHit.rowCount,
    draftRow: draftHit.rows[0] ?? null,
  }));
} finally {
  await pool.query("DELETE FROM modpack_manifest WHERE id = $1", [manifestId]).catch(() => {});
  await pool.query("DELETE FROM release_draft WHERE draft_id = $1", [draftId]).catch(() => {});
  await pool.end();
}
