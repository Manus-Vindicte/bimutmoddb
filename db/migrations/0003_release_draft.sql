-- Privater Release-Entwurf-Vertrag (strikt getrennt von modpack_manifest).
-- Keine ZIP-Speicherung, kein oeffentlicher Lese- oder Suchindex fuer Entwuerfe,
-- kein Publish durch Sync; oeffentliche Spiegelung nur bei bestaetigtem offiziellen Release.

CREATE TABLE IF NOT EXISTS release_draft (
  draft_id                  TEXT PRIMARY KEY,
  owner_account_id          TEXT NOT NULL,
  visibility                TEXT NOT NULL DEFAULT 'private' CHECK (visibility = 'private'),
  state                     TEXT NOT NULL DEFAULT 'draft' CHECK (state IN ('draft', 'submitted_pending', 'published_verified')),
  title                     TEXT NOT NULL,
  version                   TEXT NOT NULL,
  changelog                 TEXT NOT NULL DEFAULT '',
  game_versions             JSONB NOT NULL DEFAULT '[]'::jsonb,
  package_sha256            TEXT CHECK (package_sha256 IS NULL OR length(package_sha256) = 64),
  external_mod_id           INTEGER CHECK (external_mod_id IS NULL OR external_mod_id > 0),
  external_release_id       INTEGER CHECK (external_release_id IS NULL OR external_release_id > 0),
  external_mapping_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT release_draft_external_mod_verified_check CHECK (
    external_mod_id IS NULL OR external_mapping_verified = TRUE
  ),
  CONSTRAINT release_draft_external_release_verified_check CHECK (
    external_release_id IS NULL OR (external_mod_id IS NOT NULL AND external_mapping_verified = TRUE)
  ),
  CONSTRAINT release_draft_published_requires_verified_release_check CHECK (
    state <> 'published_verified' OR (
      external_mod_id IS NOT NULL
      AND external_release_id IS NOT NULL
      AND external_mapping_verified = TRUE
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_release_draft_owner
  ON release_draft (owner_account_id, updated_at DESC);

COMMENT ON TABLE release_draft IS
  'Private Release-Entwuerfe (nur Metadaten/Hash, keine ZIPs, kein oeffentlicher Index, kein Publish durch Sync).';
