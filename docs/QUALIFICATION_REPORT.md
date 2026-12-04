# Qualification Report — GOAL-BMD-001 (Wave 4)

Datum: 2026-12-04 · Scope: konzeptuelles Frontend V0.1, lokale Demo
Hinweis: Die im PT referenzierten BMD-Gates G01–G15 (Q20) waren nicht
verfügbar (Decision Log D-001); dieses Projekt nutzt eine eigene,
reproduzierbare Gate-Matrix Q1–Q12 (D-010).

## Gates

| Gate | Prüfung | Befehl/Nachweis | Ergebnis |
|---|---|---|---|
| Q1 Build | Produktions-Build kompiliert, 46 Routen | `pnpm build` → exit 0 | **PASS** |
| Q2 Typecheck | `tsc --noEmit` über alle Slices | `pnpm typecheck` → exit 0 | **PASS** |
| Q3 Unit/Contract-Tests | Fixtures gegen zod-Schemas, Determinismus, Eindeutigkeit | `pnpm test` → 42/42 | **PASS** |
| Q4 Service-Abläufe | Reviews (Pflicht-Gründe), Konflikte, Lockfile, Publishing-Zustände, Budget/Cache, Rollen-Guards | `pnpm test` (services-mutations) → 33 Assertions | **PASS** |
| Q5 Architekturdisziplin | Routen importieren Fixtures nur über Registry; Services als Grenze | `tests/architecture.test.ts` | **PASS** |
| Q6 Responsive | 9 Viewports (320→3440) × Light/Dark, 17 Routen | `node tools/qualify-screenshots.mjs` → **196 Screenshots**, 0 Overflow-Findings | **PASS** |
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

- `evidence/screenshots/*.png` (196) + `evidence/screenshots/summary.json`
- `evidence/interactions/summary.json` (17 Checks)
- Tests: `pnpm test` (Vitest, 42 Tests in 4 Dateien)
- Commits: siehe Delivery Report

## GOAL-BMD-002 — Player Choice & Weighted Discovery

Status: **PARTIAL** · 2026-12-04 · Die Konzeptoberfläche ist implementiert und
produziert; Browser- und Responsive-Qualifikation wartet auf einen autorisierten
Preview-Start mit aktuellem Build.

| Gate | Prüfung | Ergebnis |
|---|---|---|
| Q1 Build | `pnpm build` · exit 0 · 37 statische Routen generiert, inklusive `/player-choice` | **PASS** |
| Q2 Typecheck | `pnpm typecheck` nach Änderungen | **PASS** |
| Q3 Ranking-/Contract-Review | Typisierte Discovery-Contracts; `playerChoiceReadModels` validiert die Discovery-Fixtures zur Laufzeit. Erwartung im bestehenden Service-Test an die neutrale Cold-Start-Formulierung angepasst; nach den Review-Korrekturen nicht erneut ausgeführt. | **PARTIAL** |
| Q6 Responsive & visuell | Vorher-Stände für Home und Player Choice in Desktop-/Mobile-Größe gesichert. Nachher-Aufnahmen noch nicht möglich: Der laufende Preview liefert den alten Build; Port `3111` hat keinen Owner-Eintrag in der Shared Port Registry. Kein Neustart oder Portwechsel ohne registrierte Ownership. | **BLOCKED** |
| Q7 Interaktionen | Gewichte, Presets, Erfahrungsfilter, Community-Ranking-Tabs und lokale Merken-Aktion sind implementiert; live im Browser noch nicht abgenommen | **PARTIAL** |

### Offene Qualifikation

- Ein autorisierter Port-Eintrag/Scope für den Bismut-ModDB-Preview ist nötig,
  damit der aktualisierte Build ohne fremde Portbelegung gestartet und visuell
  geprüft werden kann. Die Workspace-Registry liegt außerhalb des allein
  beauftragten `bismut-moddb-web` Repositorys und wurde deshalb nicht verändert.
- Bis zur frischen Browser-Qualifikation keine PASS-Aussage zu Nachher-Screenshots,
  responsive Layouts oder abgeschlossenen Nutzerabläufen.
- Vorher-Bilder: `evidence/goal-bmd-002/before/`.
- Der Produktions-Build meldet weiterhin 7 `no-unused-vars`-Warnungen in
  unveränderten Dateien außerhalb dieses Slices; keine davon liegt in den hier
  geänderten Dateien.
