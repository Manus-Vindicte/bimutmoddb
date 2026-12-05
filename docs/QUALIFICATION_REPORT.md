# Qualification Report — GOAL-BMD-001 (Wave 4)

Datum: 2026-12-04 · Scope: konzeptuelles Frontend V0.1, lokale Demo
Hinweis: Die im PT referenzierten BMD-Gates G01–G15 (Q20) waren nicht
verfügbar (Decision Log D-001); dieses Projekt nutzt eine eigene,
reproduzierbare Gate-Matrix Q1–Q12 (D-010).

## Gates

| Gate | Prüfung | Befehl/Nachweis | Ergebnis |
|---|---|---|---|
| Q1 Build | Produktions-Build kompiliert, 48 Routen | `pnpm build` → exit 0 | **PASS** |
| Q2 Typecheck | `tsc --noEmit` über alle Slices | `pnpm typecheck` → exit 0 | **PASS** |
| Q3 Unit/Contract-Tests | Fixtures gegen zod-Schemas, Determinismus, Eindeutigkeit und Live-Adapter-Vertrag | `pnpm test` → 50/50 (5 Dateien) | **PASS** |
| Q4 Service-Abläufe | Reviews (Pflicht-Gründe), Konflikte, Lockfile, Publishing-Zustände, Budget/Cache, Rollen-Guards | `pnpm test` (services-mutations) → 33 Assertions | **PASS** |
| Q5 Architekturdisziplin | Routen importieren Fixtures nur über Registry; Services als Grenze | `tests/architecture.test.ts` | **PASS** |
| Q6 Responsive | 9 Viewports (320→3440) × Light/Dark, 20 repräsentative Routen | `node tools/qualify-screenshots.mjs http://localhost:20020` → **230 Screenshots**, 0 Overflow-Findings, 0 Browser-/Konsolenfehler | **PASS** |
| Q7 Interaktive Abläufe | 17 Ablauf-Checks (Katalogfilter, Deep-Links, Review-Modal, +1, Bibliothek, Builder, Studio-Validierung, Rollen-Guard, Theme/Dichte/Sprache, Reset, Netzwerkgrenze) | `node tools/qualify-interactions.mjs` → 17/17 PASS | **PASS** |
| Q8 Keyboard/Fokus | Skip-Link erster Tab-Stopp, ≥10 Fokusstopps, sichtbarer Fokusindikator | `node tools/qualify-keyboard.mjs` | **PASS** |
| Q9 Reduced Motion | `prefers-reduced-motion` deaktiviert Animationen/Transitions | tokens.css Media-Query | **PASS** (Code-Nachweis) |
| Q10 Themes & Dichte | Dark/Light/System, Compact/Balanced/Comfortable wirksam & persistiert | Interaktions-Checks 11–12, Screenshots light+dark | **PASS** |
| Q11 DE/EN | Sprachumschaltung wirkt, DE default | Interaktions-Check 13 | **PASS** (Shell/Katalog/Community vollständig; Arbeitsbereich-Vertiefungen DE-first, siehe D-011) |
| Q12 0-EUR & Grenzen | Keine externen Netzwerkaufrufe, keine realen Operationen, alles lokal | Interaktions-Check 15 (Request-Monitoring), Code-Review | **PASS** |

## Bewusst offen (keine PASS-Behauptung)

- **Q20-Gate-Nachweise G01–G15:** Quellpaket nicht verfügbar → eigene Matrix
  Q1–Q12 statt BMD-Gates. Keine Behauptung kanonischer Konformität.
- **Backend-Handoff (PT G14-Äquivalent):** getrennte Autorisierung des Owners
  erforderlich — nicht Teil dieses Auftrags.
- **Public Release (PT G15-Äquivalent):** bleibt gesperrt (PT §8).
- **WCAG 2.2 AA:** als Ziel verfolgt (Fokus, Kontraste über Tokens, aria-*,
  Tastatur), aber **keine Compliance-Zertifizierung** durchgeführt; automatische
  axe-Suite nicht Teil der Evidence.
- **i18n-Vollabdeckung:** Arbeitsbereich-Vertiefungen (Workspace/Studio/Admin)
  sind DE-first mit inline Texten (D-011); die Umschaltung EN wirkt auf Shell,
  Katalog, Community und Konto/Einstellungen.

## Evidence-Artefakte

- `evidence/screenshots/*.png` (230 aktuelle Screenshots) + `evidence/screenshots/summary.json`
- `evidence/interactions/summary.json` (17 Checks)
- Tests: `pnpm test` (Vitest, 50 Tests in 5 Dateien)
- Commits: siehe Delivery Report

## GOAL-BMD-002 — Player Choice & Weighted Discovery

Status: **PASS** · 2026-12-04 · Die Konzeptoberfläche ist implementiert,
gebaut und auf dem registrierten lokalen Preview responsiv sowie interaktiv
qualifiziert.

| Gate | Prüfung | Ergebnis |
|---|---|---|
| Q1 Build | `pnpm build` · exit 0 · 48 App-Routen, inklusive `/player-choice` | **PASS** |
| Q2 Typecheck | `pnpm typecheck` nach Änderungen | **PASS** |
| Q3 Ranking-/Contract-Review | Typisierte Discovery-Contracts und Laufzeitvalidierung; gewichtete Rangfolge, Presets, neutrale fehlende Bewertungen und Cold-Start-Text durch Unit-Tests abgesichert. `pnpm test` → 50/50. | **PASS** |
| Q4 UI-Terminologie | Sichtbare Routen- und Komponenten-Texte auf Architekturbegriffe geprüft; „Fixtures“, „Read-Model“, „Cold Start“ und „Ranking-Autorität“ entfernt. Verbleibende Treffer im Source sind Imports und Kommentare. | **PASS** |
| Q6 Responsive & visuell | `node tools/qualify-player-choice.mjs http://localhost:20020` → 24/24 Screenshots über Katalog-Landing, How it works und Player Choice, 390×844, 768×1024, 1280×720, 1920×1080 sowie Light/Dark; alle Antworten 200, 0 horizontaler Overflow, 0 Asset-/Console-Fehler. | **PASS** |
| Q7 Interaktionen | Player Choice Qualifier: 7/7 PASS (Katalog-Landing, getrennte How-it-works-Seite, Player-Choice-Einstieg, 50/50-Standard, Popular-First-Preset, Erfahrungsfilter, Ranking-Pfeiltasten, Merken). Gesamtabläufe: `node tools/qualify-interactions.mjs http://localhost:20020` → 17/17 PASS. | **PASS** |
| Q8 Keyboard/Fokus | `node tools/qualify-keyboard.mjs http://localhost:20020` → Skip-Link zuerst, mindestens 10 unterschiedliche Fokusstopps, Fokusindikator sichtbar. | **PASS** |

### Port und Launcher-Wiederverwendung

- Die Registry unter `C:\Project Development\37 Leitung\config\ports\workspace-port-registry.v1.json`
  weist `bismut-moddb-web` die Ports CDP 20018, Dev 20019 und Localhost 20020
  zu. `PORT-001-READ-CONFIRMED`; Registry-CLI-Preflight bestätigte den Block mit
  `PORT-REGISTRY-READ-CONFIRMED`; `pnpm dev` und `pnpm start` verwenden 20019.
- Der Launcher-Review blieb read-only. Seine `MockUiPrimitives` sind an
  `MockReadModelProvider` und Launcher-Layout gekoppelt; für ModDB werden die
  vorhandenen Mineral-Primitives und semantischen Projektkarten weiterverwendet.
  Es wurde kein zweites Designsystem eingeführt.
- Vorher-Bilder: `evidence/goal-bmd-002/before/`.
- Nachher-Bilder und Messwerte: `evidence/goal-bmd-002/after/`.
- Der frühere 3111-Fehlversuch bleibt in der vorherigen Historie dokumentiert;
  der neue Preview lief auf 20019 und lieferte gültige Assets.
- Der Produktions-Build meldet weiterhin 7 `no-unused-vars`-Warnungen in
  unveränderten Dateien außerhalb dieses Slices; keine davon liegt in den hier
  geänderten Dateien.

## Addendum — Read-only Vintage ModDB connection (D-018)

The earlier Q12 claim of **no external network calls** applies to the original
mock-only frontend and is superseded for this scoped catalog feature. The new
adapter makes server-side HTTPS GET requests to the official Vintage ModDB V1
API only. It does not authenticate, write upstream data, launch downloads,
render upstream HTML, or merge upstream popularity into Bismut ratings.

| Check | Evidence | Result |
|---|---|---|
| Reuse review | Read-only inspection of `Bismut.Lib.System.Core.Importers.ModDbNetworkImporter`, `CatalogEntry`, and `WebsiteCatalogConsumer`; patterns adapted to TypeScript because donor contract is C# and batch-import oriented. | **PASS** |
| Adapter contract | `pnpm test` → 50/50 tests, including query validation, malformed JSON and HTTP failures, response-size limit, normalized fields, HTTPS trending query, release ordering, safe links, and HTML-to-plain-text normalization. | **PASS** |
| Typecheck/build | `pnpm typecheck` exit 0; `pnpm build` exit 0, including `/vintage-mods` and `/vintage-mods/[id]`. Build retains 7 warnings in unchanged files. | **PASS** |
| Live read-only search | Local preview `GET /vintage-mods?q=VSHUD` returned 6 upstream records, including VSHUD #12; zero page/console errors on the search page. | **PASS** |
| Live detail | Local production preview `/vintage-mods/12` returned upstream releases, safe project links, and a text-only excerpt of the live HTML description. HTTP response contained the excerpt and no upstream paragraph markup. A fresh production tab had no console errors; an earlier Fast Refresh dev tab retained a hydration warning. | **PASS** |
| Creator profile review | `/creators/steinmetzin` rendered at 1280×800 with no console errors. The mismatched trust factor was changed to display the same illustrative 20% response rate as the profile statistic. | **PASS** |
| Delegation | T3 capability snapshot exposed no OpenCode model IDs; AgentRun identity (`whoami`) tool was unavailable. No provider/model was guessed and no run was fabricated. | **BLOCKED** |

The local preview uses the registered `bismut-moddb-web` block (CDP 20018,
dev 20019, localhost 20020); the Launcher registry CLI confirmed the block.
The observed VSHUD search and detail pages are point-in-time live evidence and
can change when upstream records change.

## Deploy-ready conceptual preview — 2026-12-05

| Gate | Evidence | Result |
|---|---|---|
| Frozen dependency install | `pnpm install --frozen-lockfile` → exit 0; lockfile unchanged | **PASS** |
| Tests/typecheck/build | `pnpm test` 56/56; `pnpm typecheck` exit 0; `pnpm build` exit 0, 49 routes | **PASS** |
| Host port behavior | `pnpm start` with `PORT=20020` started at `http://localhost:20020`; port preflight returned `PORT-REGISTRY-READ-CONFIRMED` | **PASS** |
| Built route smoke | `pnpm qualify:routes -- http://localhost:20020` exercised 49/49 routes with HTTP 200, a `<main>` landmark, and no browser errors | **PASS** |
| Creator package intake | `pnpm qualify:mod-intake -- http://localhost:20020` selected a ZIP, validated it, displayed SHA-256, stored its blob in IndexedDB, created a draft, confirmed both package and draft survived reload, and captured 1280×900/390×844 screenshots in `evidence/creator-mod-intake/` | **PASS** |
| Real live catalogs | `pnpm qualify:live-catalog -- http://localhost:20020` rendered 12 live Mods, 13 official `Modpack`-tag entries (12 per page), verified scoped search and live details, confirmed both example routes are labeled, and captured desktop/mobile screenshots in `evidence/live-mod-catalog/` | **PASS** |
| Interactive flows | `node tools/qualify-interactions.mjs http://localhost:20020` → 17/17; moderator demo persona is absent and admin actions fail closed | **PASS** |
| Responsive display | Existing app matrix: 230 screenshots across 9 viewport sizes, Light/Dark, 0 overflow and browser-error findings; current live Mods and Modpacks views: 1280×900 and 390×844 screenshots, 0 overflow and browser errors | **PASS** |
| Player Choice / How it works | 24 screenshots and 7/7 interactions, including separated catalog landing and How-it-works route | **PASS** |
| Keyboard/focus | `node tools/qualify-keyboard.mjs http://localhost:20020` → skip link first, 10 distinct focus stops, visible focus indicator | **PASS** |

The host-ready runtime is a Node.js server using the host-provided `PORT`.
Public hosting was not selected or performed. This release candidate remains a
conceptual preview: the homepage, Mods catalog and official Modpack-tag
catalog use actual read-only Vintage ModDB records; authentication, Bismut
ratings, accounts, publishing, workspace writes, moderation, Bismut-authored
modpacks, collections and analytics remain simulated. See
`docs/DEPLOYMENT_READINESS.md`.
