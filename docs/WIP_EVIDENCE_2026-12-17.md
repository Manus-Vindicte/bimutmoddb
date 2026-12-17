# WIP-Evidenz — Bismut ModDB Web (`2026-12-17 21:41 CET`)

## 1. Geprüfte Code-Stände
- **Repository:** `bismut-moddb-web` (`origin`: `https://github.com/Manus-Vindicte/bimutmoddb.git`)
- **`feat/pg-modpack-manifests`** (Basis `2411cd2ed210407368c0d541bc77fcf2ae82663a`, 8 Commits vor `origin/main` @ `af1202a`):
  - Private Release-Draft-API + atomarer `FOR UPDATE`-Revisionskonflikt + Launcher-Loopback-Test (`05b77dfe`) + Opt-in PG-17.4-Abnahmetest.
- **`feat/db-analyst-read-only`** (`6916ba688d65a33678828be06a7d3562b7894f61`, 2 Commits vor `origin/main` @ `af1202a`):
  - Read-only DB-Analyst + `ModDependenciesPanel` mit deterministischem Stub.
- **`main`-WIP (`projects/bismut-moddb-web` @ `af1202a`, `dirty=12`):**
  - 6 uncommittete UI-Dateien + ungetrackte `evidence/visual/`-Screenshots — **nicht** auf `main` gepusht und unverändert belassen.

## 2. Frisch ausgeführte gezielte lokale Tests (`2026-12-17 21:41 CET`)
- `pnpm --dir "_worktrees/bismut-moddb-web-manifests" exec vitest run tests/release-draft-concurrency.test.ts tests/launcher-draft-roundtrip.test.ts tests/modpack-manifest.test.ts`
  - **Ergebnis:** `3/3 Testdateien bestanden` (`7 passed | 2 skipped (9)`, Laufzeit 7,43 s; nur synthetische Fixtures, keine privaten Draft-Daten, keine DB-Verbindung).
- `pnpm --dir "_worktrees/bismut-moddb-web-db-analyst" exec vitest run tests/db-analyst.test.ts`
  - **Ergebnis:** `1/1 Testdatei bestanden` (`3 passed (3)`, Laufzeit 5,32 s).

## 3. Offene Tests / Punkte
- **Opt-in PostgreSQL-Tests (`2 skipped` in diesem Lauf):** Im Offline-Lauf bewusst übersprungen (isolierte PG-17.4-Abnahme erfolgte separat im vorigen Lauf; kein Produktions-DB-Zugriff).
- **Produktions-Auth & Live-Deploy:** Nicht Teil dieses Laufs (`resolveVerifiedAccountId` / echte Session-Cookies auf Zielhost weiter offen).
- **`main`-WIP:** UI-Änderungen in `projects/bismut-moddb-web` liegen weiter lokal als ungeprüftes WIP vor.
