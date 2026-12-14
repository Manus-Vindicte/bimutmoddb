-- PT-BMD-010: Profil-Onboarding fuer die Bismut-Web-Identitaet.
-- Der Profiltyp ist KEINE Auth-Rolle und gewaehrt keine Moderations- oder
-- Veroeffentlichungsrechte. Die Account-ID stammt aus der verifizierten Session.

CREATE TABLE IF NOT EXISTS account_profile (
  account_id   TEXT PRIMARY KEY,
  profile_type TEXT NOT NULL CHECK (profile_type IN ('user', 'creator')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE account_profile IS
  'Bismut-Web-Profiltyp je Konto. Keine Rolle, keine Grants, kein Publikationsrecht.';
