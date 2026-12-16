-- Teilbare Modpack-Manifeste (PostgreSQL / pg).
-- Speichert ausschliesslich Metadaten-Manifeste und SHA-256-Integritaetshashes:
-- KEINE ZIP-Spiegel, KEINE Binaerdateien. owner_account_id stammt ausschliesslich
-- aus der verifizierten Bismut-Web-Session (getrennt von Vintage Story).

CREATE TABLE IF NOT EXISTS modpack_manifest (
  id               TEXT PRIMARY KEY,
  owner_account_id TEXT NOT NULL,
  visibility       TEXT NOT NULL CHECK (visibility IN ('private', 'shared')),
  share_slug       TEXT,
  manifest_hash    TEXT NOT NULL CHECK (length(manifest_hash) = 64),
  payload          JSONB NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT modpack_manifest_share_slug_check CHECK (
    (visibility = 'private' AND share_slug IS NULL)
    OR (visibility = 'shared' AND share_slug IS NOT NULL AND length(share_slug) >= 6)
  )
);

CREATE INDEX IF NOT EXISTS idx_modpack_manifest_owner
  ON modpack_manifest (owner_account_id, updated_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_modpack_manifest_share_slug
  ON modpack_manifest (share_slug)
  WHERE share_slug IS NOT NULL;

COMMENT ON TABLE modpack_manifest IS
  'Eigentuemer- und explizit freigegebene Modpack-Manifeste (nur Metadaten + SHA-256, keine ZIP-Spiegel).';
