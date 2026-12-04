# Decision Log — GOAL-BMD-001

Jede Entscheidung: ID, Datum, Kontext, Entscheidung, Begründung, Reversibilität.
Owner-Entscheidungen (Q01–Q20) waren nicht verfügbar (siehe D-001); alle
folgenden Entscheidungen sind reversible Standardannahmen und im Route
Registry bzw. Contract Freeze als vorläufig gekennzeichnet.

---

## D-001 · 2026-12-04 · Fehlende Q20-Quelle

**Kontext:** `Bismut-ModDB-Q20.zip`, Baseline-Commit `65d3413…` sowie die
dokumentierten Pfade (`docs/implementation/00_AGENT_ENTRYPOINT.md`,
`docs/decisions/BMD-ADR-020…`, `docs/reconciliation/…`, `docs/contracts/
BMD-ROUTE-REGISTRY-V1.md`, `docs/qualification/BMD-Q20-GATES.md`,
`docs/registry/design-tokens.json`) sind lokal nicht vorhanden und in keinem
erreichbaren Repository enthalten. Die fünf GitHub-Referenz-Repositories
(Bismut-System, Bismut-Launcher-Dev, Bismut-Data-Hub, Bismut-Dependencies,
bismut-system-landing) sind erreichbar und wurden read-only geprüft — keines
enthält ModDB-Q20-Dokumente oder den Baseline-Commit; ein dediziertes
Bismut-ModDB-Dev-Repository existiert nicht (GitHub `404`).

**Entscheidung:** Owner-Anweisung vom 2026-12-04: „stürze dich nicht auf die
ZIP, entwickle den Service alleine". Entwicklung eigenständig auf Basis von
PT-BMD-001 (Waves 0–4, Grenzen, DoD), den Produktanforderungen (Mineral DS,
Themes, Dichte, Responsive, Mock-Interaktivität) und der Read-only-Referenz
(vorhandener Vintage-Story-ModDB-Snapshot unter `references/vsmoddb-adr-bl-014`
sowie Launch-Repo-Strukturen) zur Feature-Realitätsprüfung.

**Konsequenz:** Alle Q20-spezifischen Artefakte (Gate-Evidence G01–G15,
kanonische Contracts, Reconciliation) können nicht referenziert werden. Das
Projekt liefert eigene, als **vorläufig** gekennzeichnete Contracts und eine
eigene Gate-Matrix (Q1–Q12). PARTIAL-Statusbezüge auf fehlende Q20-Nachweise
werden transparent dokumentiert. **Keine** produktive Geschäftslogik wird
erfunden; offene Policies erscheinen als alternative Fixtures.

**Reversibilität:** Hoch — wenn das Q20-Paket auftaucht, sind Contracts/
Fixtures als dünne, typisierte Schicht gegen die kanonischen Verträge
austauschbar.

## D-002 · 2026-12-04 · Single-Package statt pnpm-Monorepo

**Kontext:** PT §5 schreibt `apps/web/`, `packages/ui|fixtures|api-client|
contracts` vor. Parallel schreibende Subagenten + separater Worktree-Overhead
steigen gegen die Fehlerrisiken einer komplexen Workspace-Toolchain (pnpm
workspaces + Turborepo-ähnliche Auflösung) auf Windows.

**Entscheidung:** Ein einziges Next.js-Paket; die `packages/*`-Grenzen werden
als Verzeichnisvertrag abgebildet (`src/contracts`, `src/fixtures`,
`src/services` (= api-client), `src/ui`). Import-Disziplin: Routes importieren
nur über `src/services` — niemals Fixtures direkt (statisch geprüft durch
Test `tests/architecture.test.ts`).

**Reversibilität:** Hoch — Verzeichnisse sind mechanisch in Workspaces
hebbar.

## D-003 · 2026-12-04 · Route Registry vorläufig selbst definiert

**Kontext:** `BMD-ROUTE-REGISTRY-V1.md` fehlt (D-001).

**Entscheidung:** Eigenes, vollständiges Route Registry
(`docs/ROUTE_REGISTRY.md`) abgeleitet aus PT §4 (Waves 2–3: explizit genannte
Produktbereiche) und der Read-only-ModDB-Referenz. Kennzeichnung: PROVISIONAL.

**Reversibilität:** Hoch — Registry ist Daten; Routen sind generisch
strukturiert.

## D-004 · 2026-12-04 · Themes/Dichte/i18n handgerollt statt Bibliotheken

**Kontext:** Dark/Light/System, Dichte (Balanced Default, Compact/
Comfortable) und DE/EN werden benötigt. `next-themes`, `next-intl` wären
Möglichkeiten.

**Entscheidung:** Kleine eigene Provider (`src/ui/theme`, `src/i18n`):
`data-theme`/`data-density` auf `<html>`, System-Theme via `matchMedia`,
Persistenz in `localStorage`. Weniger Abhängigkeiten, volle Kontrolle über
Mineral-Tokens, kein SSR-Hydrationssprung (Inline-Script im Root-Layout).

**Reversibilität:** Hoch.

## D-005 · 2026-12-04 · Mock-State im Client mit localStorage + Reset

**Kontext:** „Funktionierende konzeptuelle Nutzerabläufe" erfordern
Zustandsänderungen (+1, Reviews, Publish, Moderation, Follow) über Reloads.

**Entscheidung:** `src/services/store.ts`: versionsmarkierter JSON-State in
`localStorage` (`bismut-moddb-demo/v1`), Mutationen über Service-Aktionen,
`resetDemoState()` überall erreichbar (Demo-Banner + `/demo`). SSR rendert
Fixtures; clientseitige Interaktionen hydratisieren den Store. Keine
Server-Persistenz (kein produktives Backend).

**Reversibilität:** Hoch — Service-Schnittstelle ist Adapter-tauglich.

## D-006 · 2026-12-04 · Bilder: lokale SVG-Screenshots statt externer Medien

**Kontext:** Galerie/Cover brauchen Medien. Externe CDIs (CDNs) wären
Netzwerkabhängigkeit und potenzielle Kosten/DSGVO-Thema.

**Entscheidung:** Deterministisch generierte Inline-SVG-Cover (`.tsx`-
Komponente `ProjectCover`) aus Projekt-Seed (Hue aus Slug). „Fehlende
Medien"-Zustände werden als eigene Fixtures-Variante dargestellt.

**Reversibilität:** Hoch.

## D-007 · 2026-12-04 · Beliebige Stabilität der Abhängigkeiten

Gepinnte Versionen (README). Kein eslint-plugin-Upgrade-Zwang; Build mit
`eslint` next/core-web-vitals. Falls Registry-Inhalte fehlen: siehe D-003.

## D-008 · 2026-12-04 · Popularität 50/50 als Read-Model

PT §4 Wave 2 (4): Popularität = 50 % Downloads + 50 % Bewertungsanteil
(Confidence-gewichtet, Cold-Start gekennzeichnet). Implementiert als
Mock-Read-Model in `src/services/ranking.ts` — Anzeigewert, **keine**
Ranking-Autorität (jede Kachel zeigt die Formel-Komponenten transparent).

## D-009 · 2026-12-04 · Creator-Trust als vorläufige 4-Faktor-Anzeige

Keine Trust-Policy erfindbar → Trust-Panel zeigt **illustrative** Faktoren
(Medienbeweise, Antwortquote, Historie, verknüpfte Identitäten) mit
„vorerst, illustrativ"-Label. Keine Schwellenwerte, keine Automatik.

## D-010 · 2026-12-04 · Gates: eigene Matrix Q1–Q12

Statt nicht verfügbarer BMD-Gates G01–G15 definiert das Projekt eine eigene
Repro-Gate-Matrix (`docs/QUALIFICATION_REPORT.md`). G14/G15-Äquivalente
(Backend-Freigabe, Public Release) bleiben **bewusst offen**.

## D-011 · 2026-12-04 · DE-first-Strings in Arbeitsbereich-Vertiefungen

**Kontext:** Subagenten durften i18n-Dateien nicht parallel editieren
(Konfliktgefahr auf geteilten Dateien).

**Entscheidung:** Shell, Katalog, Community und Konto/Einstellungen sind
vollständig über i18n-Keys; die Vertiefungen (Workspace, Studio, Admin) nutzen
inline Deutsch und vorhandene Keys. EN-Umschaltung wirkt trotzdem auf die
gesamte Chrome-Navigation. Vollständige EN-Übersetzung ist mechanisch
nachziehbar (Keys nachziehen).

## D-012 · 2026-12-04 · Tailwind-Direktiven korrigiert

**Befund (Q6-Loop):** `globals.css` fehlte — es wurde nur `tokens.css`
geliefert; sämtliche Utility-Klassen waren in den Vorab-Builds wirkungslos.
**Fix:** `src/app/globals.css` mit `@tailwind base/components/utilities`,
Import-Reihenfolge: utilities zuerst, Tokens danach (Vorrang der Token-Styles).
Nach Fix: 196 Screenshots ohne Layout-Verstöße; alle Interaktions-Checks grün.

## D-013 · 2026-12-04 · Field-`group`-Modus (A11y)

**Befund (Q7):** Button-Gruppen innerhalb von `<label>` (Review-Modal: Bewertung,
Gründe) bekamen als erstes form control den gesamten Label-Text als Accessible
Name — Buttons per Screenreader/AT nicht korrekt adressierbar.
**Fix:** `Field` erhält `group`-Prop (div statt label); Review-Modal nutzt es.
Nach Fix: Interaktions-Checks 17/17 PASS.

## D-014 · 2026-12-04 · Areale-Theming zur Ansichtstrennung

**Anforderung:** Die Ansichtsfamilien sollen visuell besser getrennt sein.

**Umsetzung (nur Token-Ebenen, keine Komponenten-Duplikate):**
- `data-area` (`public`/`workspace`/`studio`/`admin`) auf `document.documentElement`:
  synchron vor Paint via Inline-Script (Pfadableitung, kein Flackern) und via
  Layout-Effect in den Shells bei Client-Navigation.
- Per Areal: eigene Hintergrund-/Oberflächentöne je Theme (Workspace = Moos,
  Studio = Kupfer-Werkbank, Admin = Achat-Violett, Public = neutral) und eigene
  Akzentfarbe (`--accent`/`--accent-soft`/`--accent-ink`) — Fokus, aktive
  Sidebar-Elemente und Primärbuttons färben sich mit.
- Kontextstreifen unter der Hauptnavigation mit Bereichs-Icon, Titel, Tagline
  und Bereichs-Chip.
- **Fallback:** `data-area` zusätzlich auf dem Shell-Div wurde entfernt — ein
  element-eigenes Custom-Property überstimmt geerbte Theme-Werte und hätte die
  Dark-Varianten der Areale blockiert (durch Dark-Screenshot-Stichprobe gefunden).

## D-015 · 2026-12-04 · Motion-Fluid Portfolio Design Layer

**Anforderung:** Moderneres Design im Stil eines „motion fluide portfolio“.

**Umsetzung (auf dem bestehenden Mineral-System & D-014 aufbauend):**
- **Tokens & Glassmorphism (`src/ui/tokens.css`, `src/app/globals.css`):**
  Fluid-Type-Scale (`clamp`), Spring-Kurven (`--ease-spring`, `--ease-fluid`),
  transluzente Glass-Oberflächen (`--surface-glass`), Ambient-Mesh-Gradienten
  je Areal/Theme und GPU-kompositierte Spotlight-/Lift-Klassen (`.fluid-card`,
  `.fluid-press`, `.fluid-media-zoom`).
- **Motion-Primitives (`src/ui/motion.tsx`):** `ScrollProgressBar`,
  `FluidReveal` (IntersectionObserver mit sofortigem Viewport-Check),
  `SpotlightBox` (Pointer-Spotlight per CSS-Vars ohne Re-Renders),
  `FluidAurora` (eingegrenzte Ambient-Orbs) und `AnimatedNumber` (SSR-sicher).
- **Geschichtete SVG-Medien (`src/ui/media.tsx`):** Erweiterte Kristall-Facetten-
  Cover mit Blueprint-Raster, Halo-Ringen und Hover-Zoom.
- **Kontrast-Fix im Hero (`src/app/page.tsx`, `StatBlock variant="glass"`):**
  Die 4 Hero-Kennzahlen erhielten im Light-Theme durch vererbte weiße Textfarbe
  auf hellem `bg-surface` zu wenig Kontrast; `variant="glass"` rendert
  transluzente Bento-Kacheln mit garantiertem Kontrast in beiden Themes.
- **NavBar & Skip-Link (`src/ui/shell/shells.tsx`):** `whitespace-nowrap` auf
  Brand/Links/User-Pill, kompakte Segment-Toggles und `<main id="main">` auch
  in `SectionShell`.
- **Accessibility & Grenzen:** Strikt lokal (keine externen Fonts/CDNs), alle
  Animationen und Spotlights werden unter `prefers-reduced-motion: reduce`
  deaktiviert.
