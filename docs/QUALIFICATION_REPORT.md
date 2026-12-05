# Qualification Report — GOAL-BMD-002 / PT-BMD-004-A1 (aktualisiert 2026-12-05)

Datum: 2026-12-05 · Scope: konzeptuelles Frontend nach BMD-002 (Player Choice & Weighted Discovery) und PT-BMD-004-A1 (image-led cards, content-first home, server-mods)
Hinweis: BMD-Gates G01–G15 (Q20) bleiben nicht verfügbar (D-001); eigene Gate-Matrix Q1–Q12 (D-010) plus BMD-ADR-021/022/023.

## Gates

| Gate | Prüfung | Befehl/Nachweis | Ergebnis |
|---|---|---|---|
| Q1 Build | Produktions-Build kompiliert | `pnpm build` → exit 0 · 48 Routen | **PASS** |
| Q2 Typecheck | `tsc --noEmit` | exit 0 | **PASS** |
| Q3 Unit/Contract-Tests | 6 Testdateien | `pnpm test` → **58/58** | **PASS** |
| Q4 Service-Abläufe | Weighted Discovery (neutral missing ratings, presets 80/20·50/50·20/80), Reviews, Konflikte, Publishing, Budget/Cache, Rollen-Guards | services + services-mutations + vintage-moddb | **PASS** |
| Q5 Architekturdisziplin | Routen importieren Fixtures nur über Registry/Services | architecture.test.ts | **PASS** |
| Q6 Responsive | 9 Viewports × Light/Dark, 23 Routen | `qualify-screenshots.mjs` → **230 Screenshots**, 0 Findings | **PASS** |
| Q7 Interaktive Abläufe | 17 Ablauf-Checks (Filter, Deep-Links, Review, +1, Bibliothek, Builder, Studio, Rollen, Theme/Dichte/Sprache, Reset, Netzwerk) | `qualify-interactions.mjs` → 17/17 | **PASS** |
| Q8 Keyboard/Fokus | Skip-Link, ≥10 Tabstopps, sichtbarer Fokus | `qualify-keyboard.mjs` | **PASS** |
| Q9 Reduced Motion | Animationen deaktiviert | tokens.css + globals.css Media-Query | **PASS** |
| Q10 Themes & Dichte | Dark/Light/System, Compact/Balanced/Comfortable | Screenshots + Interaktionen | **PASS** |
| Q11 DE/EN | Sprachumschaltung wirkt | Interaktion 13 | **PASS** |
| Q12 0-EUR & Grenzen | Keine externen Requests, keine echten Operationen | Interaktion 15 | **PASS** |

## Neue/überarbeitete Kernfunktionen (BMD-002 / PT-BMD-004-A1)

- **Content-first Startseite** (`src/app/page.tsx`): Player Choice Preview + Live-ModDB-Katalog, kein Hero-Ballast, sr-only h1.
- **Player Choice** (`src/app/player-choice`): Aspekte, geteilte Erfahrungen, Community-Rankings vs. kuratierte Empfehlungen klar getrennt, kompaktes Gewichtungs-Popover (Presets Community First/Balanced/Popular First + Custom-Slider), How-it-works-Dialog.
- **Weighted Discovery** (`src/services/weighted-discovery.ts`): 50/50 default, persönliche Gewichtung, fehlende Bewertungen = neutral (0.5), kein negatives Signal.
- **Image-led Projekt-Cards** mit kind-spezifischen Akzenten, blur-backdrop/contain Cover, Text unter Cover (Owner-Note).
- **Server-Mods** als Top-Level-Navigation, normalisierte Preview-Cover.
- **Areal-Theming** (D-014) + **Motion-Fluid Portfolio** (D-015) + **Glas-Fallbacks** (D-016) bleiben wirksam.

## Evidence-Artefakte

- `evidence/screenshots/*.png` (230) + `summary.json`
- `evidence/interactions/summary.json` (17 Checks)
- Tests: `pnpm test` (58 Tests, 6 Dateien)
- Commits: 10+ lokal (GOAL-BMD-001 … PT-BMD-004-A1), keine Pushes ohne Freigabe.
- ADRs: BMD-ADR-021/022/023, DECISION_LOG D-001…D-016.