# Delivery Report — GOAL-BMD-001 · Bismut ModDB Conceptual Frontend V0.1

Datum: 2026-12-04 · Status gesamt: **PASS** (mit offen markierten Q20-Bezügen,
siehe Qualification Report) · Nächster Schritt: **Owner Concept Review** —
keine Produktions- oder Veröffentlichungsfreigabe.

## 1. Repository & Baseline

- Repo: `C:\Project Development\projects\bismut-moddb-web`; user-provided
  private remote `https://github.com/Manus-Vindicte/bismutdb.git` is configured
  as `origin` (empty `main` at verification; no push performed).
- Q20-Baseline-Commit `65d3413…` war **nicht verfügbar** (ZIP fehlt lokal,
  kein Repo enthält ihn, Referenz-Repositories ohne ModDB-Q20-Dokumente).
  Owner-Anweisung: eigenständig entwickeln (D-001).
- Git-Historie (lokale Commits, Wave-Weise):
  1. `4f72612` wave0-2: contracts, fixtures, services, mineral DS, public website
  2. `17b5295` fix: type errors, eslint, build green
  3. `b6415d0` wave3(lead): login/account/settings, route registry, tests
  4. `3ba435f` wave3: workspace+studio+admin via Subagenten, Integration
  5. `wave4` — CSS-Reparatur, A11y-Fix, Reports (finaler Commit)

## 2. Was geliefert wurde

**Stack:** Next.js 15.5.29 · React 19.3.1 · TypeScript 5.9.3 · Tailwind 3.4.19 ·
zod 3.25.76 · lucide-react 1.87.0 · Vitest 3.2.7 · Playwright 1.65.2 (alle
gepinnt, Lockfile `pnpm-lock.yaml` committed).

**48 Routen** über alle Produktbereiche (vollständige Liste: `docs/ROUTE_REGISTRY.md`,
vorläufig D-003): Home · Kataloge (Mods/Modpacks/Collections mit Filter,
Include/Exclude, Sortierung, Grid/List, Pagination, teilbaren URLs) ·
Projekt-Detail-Templates mit 7 Tabs (Overview, Versions, Galerie, Reviews,
Dependencies, Intelligence, Sources) · Player Choice · Globale Suche ·
Nutzer-/Creator-/Teamprofile · öffentliche Evidence · Login-/Konto-Simulation
mit getrennten Identitäten (Bismut / VS-Lizenz / ModDB-Autor-ID / Grants /
Eligibility-Alternative-Fixtures) · Workspace mit Bibliothek, Kollektionen,
Notifications, Modpack-Builder (Konflikte, Manifest/Lockfile, Launcher-Handoff) ·
Creator Hub mit Drafts, Editor, Releases (Validierung, Publishing-Quittungen mit
ok/partial/error/**unknown**), HTML-Export, privater Analytics, Feedback mit
Grant-Prüfung, Teams, Integrationen · Admin/Intelligence mit Meldungen, Queue,
Notes, Appeals, Security Cases, Analyseplan L0–L5, Budget & Cache · Einstellungen
(Theme, Dichte, Sprache) · Demo/About/Terms · not-found/error.

**Architektur (D-002):** `src/contracts` (typisierte Verträge + zod-Schemas,
PROVISIONAL) → `src/fixtures` (deterministische, registrierte Demo-Daten,
Revision `fr-2026-12-04-a1`) → `src/services` (typed mock service layer,
isolierter localStorage-State mit Reset, dieselbe Schnittstelle für spätere
Live-Adapter) → `src/ui` (Mineral-Tokens, Primitives, Domain-Komponenten,
Layout-Familien) → `src/app` (Routen; **kein** direkter Fixture-Import —
architekturgetestet).

**Mineral Design System:** Semantische CSS-Variablen (Sandstein-Light /
Basalt-Dark), Dark/Light/System mit FOUC-Schutz-Inline-Script, 3 Dichtestufen
(Balanced Default), DE/EN (DE default), semantische lucide-Icons, SVG-generierte
Cover/Avatare/Galerien (D-006), Fehlende-Medien- und Capability-Zustände als
explizite Darstellung.

## 3. Befehle & tatsächliche Ergebnisse

| Befehl | Ergebnis |
|---|---|
| `pnpm install` | exit 0, Lockfile erzeugt |
| `pnpm dev` (Port 20019) | Ready in ~3 s |
| `pnpm build` | ✓ Compiled, 39 statische Generierungen, 48 Routen |
| `pnpm typecheck` | 0 Fehler |
| `pnpm test` | 50/50 Tests (5 Dateien) |
| `node tools/qualify-screenshots.mjs` | 230 Screenshots, **0 Findings** |
| `node tools/qualify-interactions.mjs` | **17/17 PASS** |
| `node tools/qualify-keyboard.mjs` | Skip-Link/Tabstopps/Fokus PASS |

## 4. Delegation

Lead + 3 parallele Subagenten (gleicher Provider, kostenfrei) mit disjunkten
Schreibbereichen (`docs/ASSIGNMENT_MANIFEST.md`): Workspace (7 Routen), Studio
(10 Routen), Admin/Intelligence (9 Routen). Shared Files (services, contracts,
fixtures, i18n, primitives, shells) blieben Lead-exklusiv; Integration,
Typecheck-Bereinigung und QA durch Lead.

## 5. Entscheidungen (vollständig: docs/DECISION_LOG.md)

D-001 fehlende Q20-Quelle → eigenständig · D-002 Single-Package mit
Verzeichnisvertrag · D-003 eigene vorläufige Route Registry · D-004 handgerollte
Provider · D-005 localStorage-Demo-State + Reset · D-006 SVG-Medien ·
D-008 Popularität 50/50 Read-Model · D-009 Trust illustrativ · D-010 eigene
Gate-Matrix · **D-011** DE-first-Strings in Arbeitsbereich-Vertiefungen ·
**D-012** Tailwind-Direktiven nachträglich korrigiert (falsch gerendertes
Utility-CSS in allen Vorab-Builds entdeckt durch Q6) · **D-013** Field-Primitive:
`group`-Modus gegen falsche Accessible Names bei Button-Gruppen (entdeckt durch
Q7).

## 6. Bekannte Grenzen / Backend-Handoff

- Keine produktive Geschäftslogik; alle produktiven Integrationen (Auth,
  Publishing, Launcher-Handoff, Intelligence) sind typisierte Mocks mit
  nachvollziehbaren Zuständen inkl. Fehler/Konflikt/„unbekannt".
- Offene Policies erscheinen als alternative Fixtures (Eligibility, Trust,
  L4-Blockade), nicht als erfundene Regeln.
- `packages/api-client`-Grenze: `src/services` ist die Adapter-Schnittstelle —
  ein Live-Adapter implementiert dieselben Signaturen gegen das künftige Backend.
- Kanonische Q20-Contracts/ADR-Nummern konnten nicht referenziert werden; bei
  späterer Verfügbarkeit ist die Contracts-Schicht als dünne, typisierte Ebene
  gegen die kanonischen Verträge austauschbar.

## GOAL-BMD-002 — Player Choice & Weighted Discovery

**STATUS: PASS** · Branch `main` · 2026-12-04.

### Delivered

- Die Landingpage zeigt den ModDB-Katalog. „How it works“ ist eine eigene
  Informationsseite mit Player Choice und Weighted Discovery.
- Eigenständige `/player-choice`-Seite mit strukturierten Aspekten, positiven
  Erfahrungen und Trade-offs, auswählbaren Community-Rankings sowie klar
  getrennter Community- und Redaktionsauswahl.
- Lokale Community-First-, Balanced- und Popular-First-Presets plus
  5%-Schritt-Regler auf „How it works“ und Player Choice.
- Typisierte Discovery-Contracts, Mock-Fixtures, Services und Zod-Schemas;
  öffentliche Standardgewichtung bleibt 50/50 und nicht bewertete Projekte
  erhalten ein neutrales Community-Signal.
- Semantisch markierte Kartenvarianten und gruppierte Katalogfilter.
- Produktentscheidung [BMD-ADR-021](./BMD-ADR-021.md).

### Evidence and qualification

- `pnpm typecheck`: PASS; `pnpm test`: 50/50 PASS.
- `pnpm build`: PASS, 48 Routen generiert; sieben bestehende Lint-Warnungen
  in unveränderten Dateien.
- Workspace-Portscope `bismut-moddb-web`: CDP 20018, Dev 20019, Localhost
  20020; der Launcher-Registry-Preflight meldet `PORT-REGISTRY-READ-CONFIRMED`.
- `node tools/qualify-player-choice.mjs http://localhost:20020`: 24/24
  Nachher-Screenshots, alle vier Viewports × beide Themes über Katalog-Landing,
  How it works und Player Choice, 0 Overflow und 0 Browser-/Asset-Fehler.
- Player Choice Interaktionen: 7/7 PASS (Trennung, Einstieg, 50/50, Preset,
  Erfahrungsfilter, Ranking-Tastatur und Merken); allgemeine Browser-Abläufe
  17/17 PASS; Keyboard/Fokus PASS.
- Vorher-Bilder: `evidence/goal-bmd-002/before/`; Nachher-Bilder:
  `evidence/goal-bmd-002/after/`.
- Der Bismut-Launcher wurde read-only geprüft. Launcher-eigene Module hängen
  an Electron-/Mock-ReadModel-Kontexten; ModDB verwendet die vorhandenen
  Mineral-Primitives und Projektkarten. Kein Neuaufbau und keine Launcher-
  Quelldateien verändert.

## Deploy-ready preview follow-up — 2026-12-05

- `pnpm install --frozen-lockfile`, 52/52 tests, typecheck, and production build
  all passed. Build output contains 49 routes and 40 static generations. The
  Creator Hub now has a ZIP/DLL intake route that stores the package in the
  browser, computes SHA-256, and creates a reusable local draft.
- `pnpm start` now respects the host-provided `PORT`; `pnpm start:local` keeps
  the registered local preview port 20019. Production qualification used the
  registered localhost port 20020.
- `pnpm qualify:routes -- http://localhost:20020`: 49/49 built routes passed
  with HTTP 200, a main landmark, and no browser errors.
- `pnpm qualify:mod-intake -- http://localhost:20020`: package validation,
  IndexedDB persistence, draft creation, and reload all passed. No file is
  uploaded or published to a real service.
- Core browser flows: 17/17; Player Choice and separated How-it-works flows:
  7/7; responsive screenshots: 230 across nine viewport sizes and both themes,
  zero overflow or browser errors; keyboard/focus qualification passed.
- The moderator demo profile is removed. Admin actions require a platform
  permission and remain denied for demo accounts.
- The user-provided private GitHub repo is configured as `origin`; remote
  metadata confirmed an empty `main`. No push or public deployment was done.
- This is a deployable conceptual preview, not a production modding platform.
  Real user authentication, publishing, workspace writes, moderation, and
  analytics are outside this demo. Vintage ModDB catalog search/detail is
  read-only. See `docs/DEPLOYMENT_READINESS.md` and the current qualification
  addendum.

## Creator package intake and GitHub delivery — 2026-12-05

- The Creator Hub now provides `/studio/ingest`: select or drop a ZIP/DLL up to
  100 MB, validate its type and size, calculate SHA-256, store the package in
  this browser's IndexedDB, and create a persistent local Mod draft. It does
  not upload or publish the package to a server or public catalog.
- `pnpm typecheck`, `pnpm test` (52/52), and `pnpm build` (49 routes) passed;
  route qualification passed 49/49. The intake browser qualification passed
  at desktop and mobile widths, including persistence after reload. Screenshots
  and the run summary are in `evidence/creator-mod-intake/`.
- The original `bismutdb` remote announced SHA-256 and could not accept this
  SHA-1 history. The user supplied `https://github.com/Manus-Vindicte/bimutmoddb.git`,
  which announced SHA-1 and was empty at push time. `main` was pushed and
  verified at `1721332b0133433cc284fbb5563ecf1d1c43cedc` before this report
  update; the report update is pushed separately.
- No public website deployment was performed. Hosting remains under the
  user's deployment decision.

## Real Vintage Story mod discovery — 2026-12-05

- The homepage and `/mods` now show actual records from the official Vintage
  Story ModDB API, including upstream names, authors, logos, tags, downloads,
  follows, trend points and release dates. Sorting uses the upstream trend,
  downloads or last-release order. Search and detail links stay read-only.
- The official API documents `/api/mods` and its order fields in the
  [Vintage Story ModDB API reference](https://github.com/anegostudios/vsmoddb/blob/master/README.md).
  Logo hosts are allowlisted; browser delivery bypasses Next image optimization
  for animated upstream logos. No fallback turns fixtures into live results
  when the upstream source is unavailable.
- Bismut community ratings remain illustrative; the old filtered mod catalog
  is explicitly labeled under `?source=community`. Modpack and collection
  entries are labeled as examples because the upstream source does not provide
  those Bismut-specific catalogs. The demo banner now distinguishes live mod
  data from simulated Bismut flows.
- `pnpm test` passed 56/56, `pnpm typecheck` passed, `pnpm build` generated 49
  routes, route smoke passed 49/49, and core interactions passed 17/17.
  `pnpm qualify:live-catalog -- http://localhost:20020` verified 12 real Mod
  cards, VSHUD live search, clear source labeling, and responsive desktop/mobile
  screenshots under `evidence/live-mod-catalog/`. The same qualifier verifies
  13 official Modpack-tag entries (12 per page), scoped search, live detail
  navigation and the labeled Bismut example view.
- Large catalog responses bypass Next.js Data Cache and use a bounded, five-
  minute process-local cache. Official CDN images are allowlisted and served
  directly so animated logos do not hit the image optimizer.

## Vintage ModDB Modpack-tag reference — 2026-12-05

- The Bismut `/modpacks` and `/collections` routes are Bismut-owned product
  concepts. Modpacks are versioned, installation-oriented compositions;
  collections are editorial sets with ordering and rationale. Their current
  public entries are clearly labeled conceptual fixture data.
- `/vintage-modpacks` separately resolves the official `Modpack` tag from
  `/api/tags` and queries matching records through `/api/mods?tagids[]=...`.
  The tag ID is discovered at runtime. Entries typed as external tools are
  excluded. The route links to live detail records and upstream ModDB pages.
- The official `Modpack` tag remains an upstream discovery signal. It is not
  interpreted as a Bismut manifest, dependency list, compatibility claim or
  installation guarantee. The Bismut and upstream lists are not merged.
- The Vintage Story API documents the public `/api/tags` and `/api/mods`
  interfaces and the `tagids[]` filter in the
  [official API reference](https://github.com/anegostudios/vsmoddb/blob/master/README.md).
- Qualification checks native Bismut Modpack/Collection explanations and
  workspace routes alongside upstream tag records, scoped search, read-only
  links, responsive layouts and the explicit source separation.
  `pnpm test`, typecheck, production build, route smoke and interaction smoke
  results are recorded in the current Qualification Report.
