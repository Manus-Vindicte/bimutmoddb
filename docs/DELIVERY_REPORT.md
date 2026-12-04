# Delivery Report — GOAL-BMD-001 · Bismut ModDB Conceptual Frontend V0.1

Datum: 2026-12-04 · Status gesamt: **PASS** (mit offen markierten Q20-Bezügen,
siehe Qualification Report) · Nächster Schritt: **Owner Concept Review** —
keine Produktions- oder Veröffentlichungsfreigabe.

## 1. Repository & Baseline

- Repo: `C:\Project Development\projects\bismut-moddb-web` (lokal, **kein
  Remote** — D-001/PT §5)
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

**46 Routen** über alle Produktbereiche (vollständige Liste: `docs/ROUTE_REGISTRY.md`,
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
| `pnpm dev` (Port 3111) | Ready in ~3 s |
| `pnpm build` | ✓ Compiled, 37 statische Generierungen, 46 Routen |
| `pnpm typecheck` | 0 Fehler |
| `pnpm test` | 42/42 Tests (4 Dateien) |
| `node tools/qualify-screenshots.mjs` | 196 Screenshots, **0 Findings** |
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

- Startseite mit nutzenorientiertem Hero, separat ausgewiesener redaktioneller
  Auswahl, Community Favorites, Hidden Gems, Rising Stars und gewichteter
  Entdeckung.
- Eigenständige `/player-choice`-Seite mit strukturierten Aspekten, positiven
  Erfahrungen und Trade-offs, auswählbaren Community-Rankings sowie klar
  getrennter Community- und Redaktionsauswahl.
- Lokale Community-First-, Balanced- und Popular-First-Presets plus
  5%-Schritt-Regler, auf Startseite und Player Choice.
- Typisierte Discovery-Contracts, Mock-Fixtures, Services und Zod-Schemas;
  öffentliche Standardgewichtung bleibt 50/50 und nicht bewertete Projekte
  erhalten ein neutrales Community-Signal.
- Semantisch markierte Kartenvarianten und gruppierte Katalogfilter.
- Produktentscheidung [BMD-ADR-021](./BMD-ADR-021.md).

### Evidence and qualification

- `pnpm typecheck`: PASS; `pnpm test`: 45/45 PASS.
- `pnpm build`: PASS, 37 Routen generiert; sieben bestehende Lint-Warnungen
  in unveränderten Dateien.
- Workspace-Portscope `bismut-moddb-web`: CDP 20018, Dev 20019, Localhost
  20020; der Launcher-Registry-Preflight meldet `PORT-REGISTRY-READ-CONFIRMED`.
- `node tools/qualify-player-choice.mjs http://localhost:20019`: 16/16
  Nachher-Screenshots, alle vier Viewports × beide Themes über Home und
  Player Choice, 0 Overflow und 0 Browser-/Asset-Fehler.
- Player Choice Interaktionen: 6/6 PASS (Einstieg, 50/50, Preset,
  Erfahrungsfilter, Ranking-Tastatur und Merken); allgemeine Browser-Abläufe
  17/17 PASS; Keyboard/Fokus PASS.
- Vorher-Bilder: `evidence/goal-bmd-002/before/`; Nachher-Bilder:
  `evidence/goal-bmd-002/after/`.
- Der Bismut-Launcher wurde read-only geprüft. Launcher-eigene Module hängen
  an Electron-/Mock-ReadModel-Kontexten; ModDB verwendet die vorhandenen
  Mineral-Primitives und Projektkarten. Kein Neuaufbau und keine Launcher-
  Quelldateien verändert.
