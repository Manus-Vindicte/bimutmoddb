# Deterministischer Entwicklungsplan — Lokales PostgreSQL & Privater Release-Entwurf-Vertrag

**Worktree / Basis:** `C:\Project Development\_worktrees\bismut-moddb-web-manifests` (`feat/pg-modpack-manifests`, Basis `71477978`)  
**Abgrenzung:** Strikt getrennt vom Modpack-Manifest-Vertrag (`0002_modpack_manifest.sql`) und vom Editorial-Redesign im Haupt-Checkout. Launcher bleibt Owner für Client-/Publish-Handoff (`PT-BMD-RELEASE-HANDOFF.md`).

---

## Schritt 1 — Reproduzierbarer lokaler PostgreSQL-SQL-Roundtrip für `71477978`
- **Ausgangsversion / Testdaten:** Commit `71477978`, Migration `db/migrations/0002_modpack_manifest.sql`, isolierte Test-ID `pg-qualify-<timestamp>` (wird im `finally`-Block bereinigt).
- **Ausführbarer Test:** `DATABASE_URL=postgres://... node tools/qualify-pg-manifests.mjs` sowie `DATABASE_URL=postgres://... pnpm exec vitest run tests/modpack-manifest.test.ts`.
- **Binäres Abnahmekriterium:** Migration läuft idempotent ohne Fehler; Eigentümer liest eigenes privates Manifest, fremder Account erhält `null`, `shared`-Freigabe liefert Slug-Treffer, Testzeile wird rückstandslos gelöscht (`exit 0`).
- **Evidence:** Konsolen-JSON von `qualify-pg-manifests.mjs` + Vitest-Ausgabe (`0 skipped`).
- **Stop-Bedingung:** Kein lokaler PostgreSQL-Dienst / kein `DATABASE_URL` auf dem Host verfügbar → Blocker dokumentieren, reproduzierbaren Runner bereitstellen und sofort Schritt 2 starten (kein systemweites Installieren, keine Cloud-DB).

## Schritt 2 — Privater Release-Entwurf-Vertrag (getrennt von Modpack-Manifesten)
- **Ausgangsversion / Testdaten:** Commit `71477978`; neue Migration `db/migrations/0003_release_draft.sql`, Vertrag `src/contracts/release-draft.ts`, Repository `src/services/release-draft-repository.ts`, API `src/services/release-draft-api.ts` + Next-Routen `/api/studio/release-drafts` und `/api/studio/release-drafts/[id]`.
- **Fachliche Invarianten:**
  1. Bismut-Entwurfs-ID (`draftId`) wird sofort bei Anlage vergeben.
  2. Externe `externalModId` nur bei verifizierter Zuordnung (`externalMappingVerified: true`), `externalReleaseId` erst nach bestätigtem offiziellem Release.
  3. Private Entwürfe (`visibility: "private"`) haben keinen öffentlichen Lese- oder Suchindex-Zugriff.
  4. Sync (`PATCH`) darf niemals in `published_verified` überführen (kein Publish durch Sync).
  5. Keine ZIP-Speicherung (nur optionaler `packageSha256`-Hash), kein Demo-Auth, produktiv fail-closed (`401`/`503`).
  6. Öffentliche Spiegelung (`publicMirrorEligible`) erst bei `state === "published_verified"` mit verifizierter `externalModId` & `externalReleaseId`.
- **Ausführbarer Test:** `pnpm typecheck && pnpm exec vitest run --maxWorkers=4 && pnpm build`.
- **Binäres Abnahmekriterium:** `tsc --noEmit` = 0 Fehler, alle isolierten Tests in `tests/release-draft.test.ts` grün, `next build` baut alle Routen fehlerfrei.
- **Evidence:** Vitest- und Build-Ausgabe + lokaler Commit-SHA im Worktree.
- **Stop-Bedingung:** Typecheck-, Test- oder Build-Fehler → vor Commit beheben; kein Push, Merge oder Deploy.

## Schritt 3 — Offene Integration (nach lokaler PG- & Auth-Bereitstellung)
- **Ausgangsversion:** Nach Schritt 2.
- **Ausführbarer Test:** `DATABASE_URL=postgres://... pnpm exec vitest run tests/modpack-manifest.test.ts tests/release-draft.test.ts`.
- **Binäres Abnahmekriterium:** Beide Live-PostgreSQL-Tests laufen ohne `skipped` grün durch.
- **Stop-Bedingung:** Abhängig von lokaler PostgreSQL-Instanz und verifizierter Bismut-Web-Session (`PT-BMD-AUTH-HANDOFF.md`).
