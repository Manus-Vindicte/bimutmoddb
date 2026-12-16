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

## D-016 · 2026-12-04 · Glas-Fallbacks & informative Dichte (Web-Research)

**Anforderung:** Modern-Portfolio-Optik mit Blur/Glasmorphismus **und**
informationsdichter Darstellung; Inspiration aus dem Web (read-only, kostenlos).

**Quellen (abgerufen 2026-12-04):**
- [Glassmorphism Dashboard – Superdesign](https://superdesign.dev/styles/glassmorphism/dashboard):
  Glas nur auf Chrome/Karten, Datentabellen auf nahezu deckender Fläche,
  12–16 px Blur, `@supports`-Fallback mit höherem Fill.
- [Glassmorphism, done accessibly – Farvist](https://farvist.com/blog/glassmorphism-accessibility/):
  Kontrast gegen den hellsten/dunkelsten Hintergrund messen, getrennte
  Text-/Fill-Töne, solide Fallback-Fläche (`--surface-solid`).
- [Accessible Glassmorphism Checklist – AuraGlass](https://auraglass.auraone.ai/docs/guides/accessible-glassmorphism-checklist):
  `prefers-reduced-transparency`, `prefers-contrast: more`, `forced-colors`,
  zweitoniger Fokusring, Fokus-Trap im Dialog.
- [Bento grid layout explained – Setproduct](https://www.setproduct.com/blog/bento-grid-layout-design-guide):
  ungleiche Zellgrößen, ein Gap/Radius-System, gemeinsame Reihenhöhe, DOM-Reihenfolge
  = Mobile-Reihenfolge, keine `grid-auto-flow: dense`.
- [Best developer portfolio templates 2026 – Myseera](https://myseera.com/blog/best-developer-portfolio-templates-2026):
  „minimal" heißt informationsdicht ohne visuelles Rauschen, nicht spärlich.

**Umsetzung:**
- Explizite `.glass-surface`-Kennzeichnung statt pauschalem `[class*="backdrop-blur"]`
  im Fallback; `@supports not (backdrop-filter)`, `prefers-reduced-transparency`,
  `prefers-contrast: more`, `forced-colors: active` mit deckenden Flächen.
  Hero-Klisten bekommen einen **dunklen** Ersatz (`--hero-solid`), damit helle
  Textfarbe auch ohne Transparenz lesbar bleibt.
- Zweitoniger Fokusring (`--focus-halo`) und Glaskante (`--glass-edge`: 1 px
  Lichtkante + Inset-Highlight) für NavBar/Karten.
- Informative Dichte: `.dense-table` mit tabellarischen Zahlen, haftendem
  Tabellenkopf und dichtestufenabhängigem Zeilenabstand (Kompakt/Balanciert/Lufig);
  auf Versions-, Lockfile- und Analyseplan-Tabellen angewendet. Datenflächen
  bleiben nahezu deckend, Glas nur umliegendes Chrome.
- Dichte-Chip im Kontextstreifen zeigt aktiv „Kompakt/Balanciert/Lufig".
- **Screenshot-Befund:** Headless-Chromium meldet `prefers-reduced-transparency:
  reduce`; der vorherige pauschale Fallback machte Hero-Karten/Button weiß auf
  weißem Text. Nach Scope-Korrektur im Light-Hero mit 196 Screenshots/0 Findings
  und 17/17 Interaktionen requalifiziert.

## D-027 · 2026-12-05 · Vintage-ModDB-Globalanalyse: Server-Filter, Low-Effort- und KI-Heuristik

**Anforderung:** Globale Analyse der offiziellen Vintage ModDB — Server-Mods
filtern, Low-Effort erkennen, AI-Mods kennzeichnen (auch ohne Tag).

**Empirie (Live-Abruf, 9.946 Einträge):** `side` = both 8.087 / client 971 /
server 888; 32 % ohne Logo; 18 % Summary < 40 Zeichen; Tag „Server-Specific“
nur 147× (854 Server-Only ohne Tag, 113 getaggt aber nicht server) — Tag ist
unbrauchbar als Filter. Von 120 neuesten Mods legen 16 KI-Nutzung im Text
offen; kein „AI-generated“-Tag in der Taxonomie (211 Tags); „Entity Logic (AI)“
= NPC-Logik, kein Generierungs-Hinweis.

**Umsetzung (`src/services/mod-quality.ts`, rein & erklärbar):**
- Server-Filterung über das autoritative `side`-Feld mit drei Scopes
  (player / server-only / server-installable).
- Low-Effort als erklärbarer Artefakt-Risiko-Score (Logo, Summary-/
  Beschreibungslänge, Links, Releases, Reichweite mit 14-Tage-Grace);
  UI-Label neutral „Wenig Pflegeinfos“, nie automatisches Ausblenden.
- KI-Bewertung zunächst als Offenlegung + Stil-Heuristik angelegt; noch am
  selben Tag per Owner-Direktive wieder entfernt (siehe D-028).
- Dokumentation: `docs/VINTAGE_MODDB_GLOBAL_ANALYSIS.md`. Tests:
  `tests/mod-quality.test.ts`.

## D-028 · 2026-12-05 · Keine automatische KI-Erkennung (Owner-Direktive)

**Kontext:** Die Heuristik aus D-027 konnte KI-Nutzung nur als Verdacht
andeuten (kein „AI-generated“-Tag existiert; Stil ist nach Bearbeitung nicht
unterscheidbar). Falsche Vorwürfe gegen echte Autoren wären der teuerste
Fehler des Systems.

**Owner-Entscheidung:** „AI-Erkennung raus, auf den Community-Badge
verlassen.“ Die KI-Erstellung wird **nicht** automatisch bewertet oder
beschriftet. Maßgeblich sind ausschließlich die Community-Tags der ModDB.

**Umsetzung:**
- `mod-quality.ts` enthält kein KI-Feld und keine KI-Muster mehr; die Analyse
  liefert nur `effortRisk/effortBand/flags`, `side` und `detailComplete`.
- Karten-Badges zeigen nur noch „Wenig Pflegeinfos“; die Detailseite zeigt
  Pflegeartefakte und Server-Einordnung in zwei Spalten; die Fußnote verweist
  auf Community-Tags.
- Der Tag „Entity Logic (AI)“ bleibt ein normaler Community-Tag (NPC-Logik)
  und wird nicht gedeutet.
- Test garantiert, dass kein KI-Verdikt-Feld erzeugt wird.
- Die empirische Analyse (inkl. 16/120 offengelegter Fälle) bleibt als
  Forschungsstand dokumentiert; sie ist keine UI-Funktion.

## D-017 · 2026-12-04 · Player Choice und Weighted Discovery

**Produktentscheidung:** BMD-ADR-021 positioniert Player Choice als
eigenständige Community-Entdeckung und Weighted Discovery als personalisierbare
Ansicht. Das öffentliche Ranking bleibt 50/50; persönliche Presets und Regler
ändern nur die lokal gespeicherte Demo-Sortierung. Fehlende Bewertungen sind
neutral, niedrige Stichproben nähern sich neutral an. Redaktionelle Auswahl,
Community-Rangfolge, Bewertung und Empfehlung erhalten getrennte Beschriftung.
Details: [`BMD-ADR-021.md`](./BMD-ADR-021.md).

## D-018 · 2026-12-04 · Read-only Vintage ModDB V1 adapter

**Kontext:** Die Website braucht für den ersten echten Datenfluss eine stabile,
kleine Verbindung zur öffentlichen Vintage Story ModDB. Die vorhandene
`Bismut.Lib.System.Core.Importers.ModDbNetworkImporter`-Implementierung in
`Bismut System Development` ist ein batchorientierter C#-Importer für
`CatalogDocument` und wird von der Website nicht direkt referenziert.

**Entscheidung:** Web-Service adaptiert das vorhandene Importer-Muster in
TypeScript statt fremde C#-Dateien zu duplizieren: HTTPS GET zur offiziellen
V1-API, Laufzeitvalidierung, normalisierte DTOs, begrenzte Eingabe/Antwort,
Timeout, kurze serverseitige Cachezeit, sichere HTTPS-Projektlinks und klare
Fehlerzustände. Die erste Funktion umfasst Live-Suche und Moddetails. Es gibt
keine Schreiboperation, Anmeldung, Download-Auslösung oder Bewertungssynthese.
Fremdes HTML wird nicht gerendert.

**Begründung:** Der Launcher-Core ist eine brauchbare Quelle für Feldzuordnung,
Provenienz und sichere Fehlerbehandlung. Sein Implementierungscode ist C# und
setzt auf gebatchte Detail-IDs sowie lokales `CatalogDocument`; die Web-App
braucht serverseitige Query-Suche und gerenderte Details. Direkte
Codeübernahme wäre daher keine ausführbare Wiederverwendung.

**Reversibilität:** Hoch — der Service liegt hinter einem typisierten Adapter
und kann bei einem kanonischen API-Client ersetzt werden.

**Folge:** BMD-ADR-021 Punkt 5 gilt in Bezug auf den ModDB-Read-Zugriff als
durch BMD-ADR-022 ergänzt.

## D-019 · 2026-12-05 · Preview deployment and access boundaries

**Entscheidung:** Die Website bleibt ein konzeptuelles Preview ohne öffentliches
Deployment. `pnpm start` nutzt den vom Hosting gesetzten `PORT`; der feste
Workspace-Port 20019 bleibt als `pnpm start:local` verfügbar. Für Moderation
gibt es keine auswählbare Demo-Persona. Die Plattformberechtigung bleibt im
Zugriffsvertrag erhalten, und geschützte Aktionen werden für Demo-Konten
abgelehnt.

**Begründung:** So lässt sich der Produktionsbuild als Node.js-Service auf
einem Preview-Host starten, ohne Simulation als produktive Identität oder
Backend-Funktion auszugeben.

## D-020 · 2026-12-05 · Vintage ModDB Modpack source

**Kontext:** Die Vintage Story ModDB bietet keinen eigenen Modpack-List-
Endpunkt. Der offizielle ModDB-Tag `Modpack` kennzeichnet die entsprechenden
Einträge; derselbe Tag kann auch an externen Pack-Managern hängen.

**Entscheidung:** Die offizielle Vintage-ModDB-Modpack-Tag-Auswertung bleibt
read-only, wird aber unter `/vintage-modpacks` als externe Referenz geführt.
Der Modpack-Tag wird zur Laufzeit über `/api/tags` gesucht; `/api/mods` filtert
passende Projekte über `tagids[]`. `mod`- und `other`-Einträge werden gezeigt,
`externaltool`-Einträge ausgeschlossen. Die Route steht getrennt vom Bismut-
Modpack-Katalog.

**Begründung:** Die offizielle Tag-Taxonomie ist die kleinste belastbare
Upstream-Klassifikation. Zur Laufzeit den Tag-Namen aufzulösen vermeidet eine
stille Abhängigkeit von der aktuellen Tag-ID und lässt die API selbst die
Filterung vornehmen.

**Grenze:** Ein ModDB-Eintrag mit Tag `Modpack` ist ein offizielles
ModDB-Projekt, kein Bismut-Manifest. Die Website erfindet weder enthaltene
Modlisten noch Lockfiles, Kompatibilitäts- oder Installationsgarantien.

## D-021 · 2026-12-05 · Bismut-native Modpacks and collections

**Owner direction:** Modpacks und Kollektionen sind auf der Bismut-ModDB-Seite
zu konzipieren. Vintage ModDB ist die read-only Quelle für einzelne Mods und
eine separate Inspirations-/Referenzliste für dort mit `Modpack` getaggte
Projekte.

**Entscheidung:** `BMD-ADR-023` definiert zwei eigenständige Bismut-Inhaltstypen.
Bismut-Modpacks sind installationsorientierte, reproduzierbare Kompositionen
aus Mod-Referenzen mit Versionen, Ziel-Spielversion, Abhängigkeiten, Konflikt-
und Validierungszustand sowie Manifest/Lockfile. Bismut-Kollektionen sind
redaktionelle Listen aus Mods und Bismut-Modpacks mit Reihenfolge,
Begründungen, Kuratierung und Sichtbarkeit; sie tragen keine Installations-
oder Kompatibilitätsaussagen. Die öffentlichen Routen zeigen Bismut-Konzept-
Einträge; persönliche Entwürfe werden im jeweiligen Workspace-Ablauf erstellt.

**Datenherkunft:** Ein Pack kann auf echte Vintage-ModDB-Mods verweisen. Es
kopiert keine Mod-Binärdateien. Ein Upstream-Projekt mit Modpack-Tag wird
niemals automatisch als Bismut-Pack umgedeutet.

**Reversibilität:** Hoch. Katalog, Builder und Collection-Editor bleiben hinter
den vorhandenen Projekt- und Workspace-Contracts; Backend-Publishing ist
weiterhin nicht implementiert.

## D-022 · 2026-12-05 · Release-Download-Tiefenlinks (Owner-Richtung)

**Owner-Frage:** Koennen wir Download (und Installation) anbieten und dabei die
direkten Links der offiziellen ModDB verwenden?

**Befund:** Die V1-Detailantwort liefert je Release `mainfile` (CDN-URL auf
`moddbcdn.vintagestory.at`), `filename`, `fileid`, Downloadzaehler und
Changelog-Markup.

**Entscheidung:**
- Downloads: Ja. Je Release erscheint ein „Direkt herunterladen“-Tief-Link,
  aber nur bei HTTPS und erlaubtem Host (`moddbcdn.vintagestory.at`,
  `mods.vintagestory.at`); sonst Fallback auf die ModDB-Projektseite.
- Installation: Nein. Dateisystem- und Spielzugriff sind Sache des Bismut
  Launchers; die Website behaelt den Launcher-Handoff als Mock-Flow.
- Bismut hostet, proxied, verifiziert und persistiert keine Mod-Binaries.
- ADR-022 wurde entsprechend ergaenzt; Contract `VintageModRelease` erhaelt
  `fileUrl`/`fileName`.

**Reversibilitaet:** Hoch. Reine Navigation, keine neue Abhaengigkeit, kein
Backend.

## D-023 · 2026-12-05 · Startseite content-first (PT-BMD-004-A1)

**Owner-Richtung:** Hero-Banner und permanente Weighted-Discovery-Erklaerung
entfernen; Player Choice als erster Inhaltsbereich, Community Discovery direkt
darunter; Ranking-Erklärung nur noch über „How it works".

**Entscheidung:**
- Startseite: kompakter Kopfbereich, Player-Choice-Vorschau (bestehende
  Read-Models, Top-Ranking + frische Erfahrungen), darunter der unveränderte
  Live-ModDB-Katalog. Kein Hero, keine Ersatzbanner.
- Neue wiederverwendbare Komponenten: `HowItWorksDialog` (Ranking-Erklaerung
  50/50, Faktoren, Link zu /how-it-works) und `WeightingPopover` (Presets,
  Slider, Top-3 persönliches Ranking).
- Geteilter Hook `useDiscoveryWeights` (localStorage, Default 50/50) für
  WeightedDiscovery und Popover — Standardranking bleibt 50/50.
- Gewichtungskontrolle zusätzlich im Katalogkopf (`CatalogView`), bezogen auf
  den jeweiligen Katalogbereich.
- Player Choice: Hero entfernt, volle Weighted-Discovery-Sektion entfernt;
  Popover ersetzt beide. Keine Formeländerung.

**Reversibilität:** Hoch. Nur Layout/Präsentation; Datenintegration und
Ranking-Formel unverändert.

## D-024 · 2026-12-05 · Mod-Card bildfüllend (Owner-Referenz)

**Owner-Richtung:** Mod-Karten in Richtung der Referenz umstellen — Cover dominiert,
Text auf dem Bild, kompakte Stats-Leiste unten.

**Entscheidung:**
- `ProjectCard` (Standard/Featured): Cover füllt die Karte (neue
  `fullbleed`-Variante von `ProjectCover`), Autor/Team als Eyebrow, Titel in
  Display-Schrift mit Versalien, Kurzbeschreibung als Overlay mit
  Lesbarkeits-Gradient, Kind-/Redaktions-Badge oben rechts.
- Stats-Leiste unten: erste Kategorie als Chip, Downloads, Reviews,
  Positiv-Anteil als Akzent-Pill („Neu" bei Cold Start), Spielversion rechts.
- Popularitäts-Herleitung (D-008) bleibt als Tooltip auf der Leiste; der
  permanente Balken entfällt auf der Grid-Karte (Liste/Detail behalten ihn).
- Compact- und List-Variante unverändert.
- Live-ModDB-Karten (`LiveModCard`) folgen derselben Anatomie (Owner-Zusatz
  2026-12-05): Logo bildfüllend (Fallback: dunkler Verlauf), Autor-Eyebrow,
  Titel, Beschreibung als Overlay; Stats-Leiste mit erstem Tag, Downloads,
  Follows, Kommentaren und Original-Link. Keine erfundenen Wertungen —
  Community-Rating bleibt getrennt (ADR-022).

**Reversibilität:** Hoch. Reine Präsentation, keine Contract-Änderung.

**Nachtrag (Owner-Anmerkung im Preview):** Der Textblock wandert unter das
Cover — viele ModDB-Logos tragen eigene Texte, ein Overlay kollidiert damit.
Cover ohne Overlay (nur Badges oben rechts), Autor/Titel/Beschreibung auf der
Kartenfläche in Theme-Farben, Stats-Leiste theme-tauglich statt dunkler
Hartkodierung. Gilt für ProjectCard und LiveModCard gleichermaßen.

## D-025 · 2026-12-05 · Entklammern der Katalog- und Startseitenköpfe (Owner-Anmerkungen)

**Owner-Richtung (Preview-Annotationen):** Die markierten Blöcke sind
„unnötiger Ballast" und werden gelöscht.

**Gelöscht:**
- Startseite: Seitenkopf (Titel, Untertitel, How-it-works-/Gewichtungs-Buttons),
  Player-Choice-Überschriftszeile, Live-Katalog-Sektionstitel. Inhalt startet
  direkt mit den Karten. Screenreader-Struktur bleibt (sr-only h1/h2).
- /modpacks und /collections: die je drei Erklär-Karten, der
  „Bismut-Konzeptansicht"-Banner und der CatalogView-Header
  (Entdecken-&Filtern-Titel, Gewichtungspopover, Projektzahl, CTA).
- Eyebrow-Zeilen über den Seitentiteln (Modpacks, Kollektionen).

**Konsequenzen:** Die Gewichts- und How-it-works-Komponenten bleiben im Code
erhalten, werden auf diesen Seiten aber nicht mehr gerendert. Das
Konzept-Fixure-Labeling (ADR-023) trägt künftig das globale Demo-Banner und
die Demo-/Footer-Hinweise; die Seiten-Untertitel bleiben in der Seite.
Builder-/Erstellen-CTAs bleiben über die Seitenköpfe erreichbar.

**Reversibilität:** Hoch. Reine Entfernung von Präsentationsblöcken.

**Nachtrag (Live-Preview-Analyse, D-025-Folge):** Gemessen: Die ModDB liefert
Logos in zwei Formaten — 480x320 (1.5:1) und 480x480 (1:1). Ein fest
zugeschnittener Cover-Bereich (1.63:1, object-cover) schnitt bei quadratischen
Logos rund 39 % der Breite weg („gequetscht"-Eindruck). Entscheidung:
- Live-Mod-Cover: scharfes `object-contain` über unscharfem Blur-Backdrop
  (deckelt beide Formate ohne Zuschnitt), Card-Breite über
  `repeat(auto-fill, minmax(300px, 1fr))` gesteuert (schmalere Karten),
  Cover-Höhe h-56.
- Fehlendes Logo: Fallback mit Initial-Buchstabe statt leerem Feld.
- Fixture-Cover (generierte Mineral-Grafik) bleiben Slice-gefüllt; Art ist
  abstrakt, kein Inhaltsverlust.

## D-026 · 2026-12-05 · Server-Mods-Submenu und Katalogtrennung (Owner-Richtung)

**Owner-Richtung:** Preview-Bilder normalisieren; Server-Mods erhalten ein
eigenes Submenu und werden im großen Katalog nicht beruecksichtigt.

**Befunde:**
- ModDB-Logos kommen in zwei Formaten (480x320 = 1.5:1, 480x480 = 1:1);
  die offizielle API ignoriert einen `side`-Query-Parameter.
- Live-Top-40 enthalten Server-only-Mods (z. B. FAST Breeding).

**Entscheidung:**
- Bildnormalisierung: Live-Logos rendern einheitlich — gleichmaessiger
  Blur-Rahmen (unscharfes Selbst-Backdrop), scharfes Bild vollstaendig in
  gleichmaessigem Inset-Rahmen (object-contain), kein Zuschnitt bei beiden
  Formaten; Fallback-Initial bei fehlendem Logo.
- Scope "player" (Standard) blendet `side=server` aus, Scope "server" zeigt
  nur Server-Mods. Gilt fuer Liste und Suche im Live-Katalog
  (`listVintageMods`/`searchVintageMods`), modpack-Listen bleiben unveraendert.
- Submenu: NavBar „Mods" mit Dropdown (Mod-Katalog, Server-Mods,
  Vintage-ModDB-Live, i18n-Key `nav.serverMods`), Eintrag im mobilen Menue,
  Umschalter (Mods | Server-Mods) in den Live-Katalogen; `side` bleibt in
  Suche, Sortierung und Pagination erhalten (URL-teilbar).

**Reversibilitaet:** Hoch. Reiner Lese-Filter und Praesentation; keine
Contract-Aenderung an Bestandsdaten.

**Nachtrag (Owner-Anmerkung, D-026-Folge):** Kein Dropdown — Server-Mods ist
ein eigener Menuepunkt direkt in der Titelbar (Mods, Server-Mods, Modpacks,
Kollektionen, How it works; auch im mobilen Menue). Der
Vintage-ModDB-Live-Eintrag ist aus der Navigation entfernt; die Route
/vintage-mods bleibt technisch bestehen.


## D-029 - 2026-12-05 - Mod-Karten klappen in place auf

**Owner-Anforderung:** Klick auf eine Mod-Karte soll die Mod direkt in der Karte aufklappen statt zu navigieren.

**Umsetzung:** src/ui/domain/live-mod-card.tsx (Client-Komponente) mit <button aria-expanded aria-controls> um Cover/Titel/Summary; das Panel (
ole=region) laedt Details bei Bedarf vom neuen lokalen read-only Endpunkt src/app/api/vintage-mod/[id]/route.ts (nutzt den gecachten ModDB-Adapter, 5-Minuten-Cache, Groessenlimit) und zeigt Beschreibung (scrollbar), Community-Tags, die neuesten Releases mit CDN-Tiefenlinks sowie Projektlinks. Die vollstaendige Detailseite bleibt ueber 'Alle Details' erreichbar. Erneutes Klicken klappt zu; der Ladezustand wird clientseitig nur einmal abgerufen.

**Grenzen:** Der Browser spricht ausschliesslich mit dem eigenen Server; keine Schreibzugriffe, kein Hosting von Dateien. Qualifikation: 67/67 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS (Enter toggelt).

## D-030 - 2026-12-05 - Mod-Details als Modal (Mini-Ansicht) statt In-Place-Panel

**Owner-Anforderung (loest D-029 ab):** "Machen wir daraus ein Modal. Quasi Bismut Launcher ist die Bismut ModDB mini version und Bismut ModDB ist das vollstaendige Seite."

**Rollenbild:** Bismut ModDB = vollstaendige Website (Detailseite bleibt Referenz). Das Modal ist die **Mini-Ansicht** im Stil des Launchers: Kerninfos, Releases, Links, ohne die vollstaendige Seite zu verlassen.

**Umsetzung:**
- `src/ui/domain/live-mod-card.tsx`: Karten-Button (`aria-haspopup="dialog"`) oeffnet ein Modal mit "Mini-Ansicht"-Badge; Details vom lokalen read-only Endpunkt `/api/vintage-mod/[id]` (gecachter ModDB-Adapter). Footer verlinkt prominent "Vollstaendige Seite ->".
- `src/ui/interactive.tsx` `Modal`: Fokus-Falle (Tab/Shift+Tab zyklisch), Scroll-Lock, Fokus-Rueckgabe an den Ausloeser, Escape-Schliessen, `createPortal` an `<body>` (verhindert Clipping durch `overflow-hidden` der Kartenlisten). Das verbessert alle bestehenden Modals mit.

**Qualifikation:** Playwright-Livepruefung (oeffnen, Details laden, Fokus bleibt im Dialog, Escape schliesst, Fokus kehrt zurueck, Scroll-Lock geloest); 67/67 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-031 - 2026-12-05 - Qualitaetsanalyse in der Kopfbox der Mod-Detailseite

**Owner-Anmerkung (Preview-Annotation):** Die QA soll in die kleine Box rechts oben im Kopfbereich, nicht als eigene Sektion darunter.

**Umsetzung:** `src/app/vintage-mods/[id]/page.tsx` Kopf wird zweispaltig (`lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)]`): links Titel, Autor, Summary, Tags, Original-Link; rechts die kompakte `aside`-QA (Risiko-Badge, Fortschrittsbalken, Einzelgruende, Server-Einordnung, einklappbare Hinweise via `<details>`). Die separate QA-Sektion entfaellt. Auf Mobile stapelt sie unter dem Kopf.

**Qualifikation:** Typecheck/Build gruen, 67/67 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS; visuell in Dark/Light und 390 px geprueft.

## D-032 - 2026-12-05 - Seitenableitung aus Text, Player-Choice-CTA und Home-Discovery-Reihen

**Owner-Anforderungen:** Server-Filterung anpassen (Seite steckt oft im Subtext/Beschreibung); Player-Choice-Karte mit echten Beispielen und CTA "Gib deine Stimme ab"; Home umbauen (grosses Player Choice, Aufsteigend, Neue Releases, Updates).

**Server-Filterung (`src/services/mod-quality.ts`, `vintage-moddb.ts`):**
- `inferSideFromText` erkennt starke Formulierungen (server-only, install on the server, requires server, nur auf dem Server, serverseitig, client-only, client and server ...) und schwache Erwaehnungen (blosse "server-side"/"client-side"-Nennung) mit Belegstellen.
- Negationen ("no server-side install required") und Klammer-Erwaehnungen ("(Server-side) mod") werden unterdrueckt (zwei Live-Faelle aus der echten ModDB).
- `effectiveSide`: deklariertes Feld gilt, wird aber korrigiert - client+begruendete Server-Angabe -> server; both+nur bei starkem Server-Only; server wird nur bei starker Client-Only-Aussage zu client. Der Katalog filtert mit der effektiven Seite; die Detailseite zeigt deklariert/effektiv plus Belegzitate.
- `trendingpoints` (offizieller Trend-Wert) vorhanden; `listVintageDiscoveryPool` liefert den vollstaendigen normalisierten Pool aus einer gecachten Listen-Antwort.

**Player Choice (`player-choice-preview.tsx`):** grosser Kopf mit Titel und Direktlink, Ranking-Karte mit 4 Beispielen, CTA "Gib deine Stimme ab" auf /player-choice#rankings, Erfahrungen-Karte mit Verweis.

**Home (`services/home-discovery.ts`, `ui/domain/home-discovery.tsx`):** drei abgeleitete Reihen - Aufsteigend (trendingpoints > 0), Neue Releases (juengstes lastreleased), Updates (etablierte Mods ueber Median-Downloads mit frischem Release). Jede Reihe nennt ihre Heuristik; keine erfundene Historie, da die API keine Erstellungs-/Aenderungszeiten liefert. Kompakte Kartenvariante im LiveModCard.

**Qualifikation:** 81/81 Tests (8 Dateien), Typecheck/Build gruen, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-033 - 2026-12-05 - Kopfzeilen der Katalogseiten entfernt

**Owner-Anmerkung (Preview-Annotationen):** Die Kopfbloecke auf /mods (auch ?side=server), /modpacks und /collections loeschen.

**Umsetzung:** /mods rendert den Live-Katalog mit `showHeading={false}`; auf /modpacks und /collections entfallen die `SectionHeading`-Bloecke (inkl. der darin enthaltenen CTA-Buttons "Builder oeffnen" / "Kollektion erstellen"). Die zugehoerigen Ziele bleiben ueber die Navigation (/workspace/modpacks, /workspace/collections) erreichbar. Keine Aenderung an Filterleiste oder Karten.

**Qualifikation:** Typecheck/Build gruen, 81/81 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS; HTML-Pruefung bestaetigt das Fehlen der vier Kopftexte.

## D-034 - 2026-12-05 - Katalogsteuerung zusammengefuehrt, Ergebnis-Kopfzeile und Live-Badge entfernt

**Owner-Anmerkung (Preview-Annotation):** Auf /mods die markierte Kopfzeile loeschen, die Filterkarte mit der Katalog-Werkzeugleiste verschmelzen und das "Live"-Badge von allen Mod-Karten entfernen.

**Umsetzung:**
- `live-mod-catalog.tsx`: Suche, Seiten-/Sortier-Chips und der Read-only-Hinweis (inkl. Link zur Community-Demo) liegen jetzt in einer gemeinsamen `Card`; die Chips sind durch eine `border-t`-Trennung abgesetzt. Die separate Werkzeugleiste entfaellt.
- Die markierte Ergebnis-Kopfzeile ("Quelle: Vintage Story ModDB · Live", "Echte Mods entdecken", Zaehler/Sortier-Badge) ist entfernt; das Ergebnis-`<section>` erhaelt stattdessen ein `aria-label` mit demselben Text, damit der zugaengliche Name erhalten bleibt. Der Sortierzustand ist weiterhin ueber die aktiven Chips sichtbar, die Trefferzahl ueber die Pagination.
- `live-mod-card.tsx`: Das absolute "Live"-Badge im Cover ist ersatzlos entfernt (Default- und Compact-Variante, also Katalog und Home-Discovery). Die Qualitaets-Badges bleiben unveraendert.

**Qualifikation:** Typecheck/Build gruen (nur bestehende Lint-Warnungen), 81/81 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS; HTML-Pruefung: 0 "Live"-Badges, 0 Ergebnis-Kopfzeilen, verschmolzene Karte in Desktop- und Mobile-Screenshots bestaetigt.

## D-035 - 2026-12-06 - Feste Kartengroesse unabhaengig von Logo und Textlaenge

**Owner-Anforderung:** Die Mod-Karten sollen unabhaengig vom Foto und vom Textinhalt immer gleich gross sein.

**Ursachen der bisherigen Hoehenunterschiede:** unterschiedliche Titel- und Beschreibungsslaengen, das nur bei Bedarf gerenderte Quality-Badge und die optionale Tag-Pille in der Fusszeile. Die 3:2-Medienflaeche war bereits fix.

**Umsetzung (`src/ui/domain/live-mod-card.tsx`):**
- `Card` erhaelt `h-full`, fuellt die vom Grid gestreckte Zelle aus.
- Titel: `line-clamp-2` auf dem Namen plus `min-h-[2lh]`; Autorzeile `truncate`.
- Zusammenfassung: `line-clamp-2 min-h-[2lh]` (kompakt `line-clamp-1 min-h-[1lh]`).
- `QualityBadges` reserviert immer einen Slot (`min-h-6`), Badge nur bei Bedarf.
- Fusszeile mit `min-h-10`, damit Karten mit und ohne Tag-Pille gleich hoch sind.
- Medien bleiben unveraendert bei 3:2 mit `object-contain` (D-034).

**Qualifikation:** Playwright-Messung in 390x844, 768x1024, 1280x900 und 1920x1080: je 12 Karten exakt identische Hoehe, Fusszeilen buendig, Bildverhaeltnis 1.5 => PASS. Typecheck/Build gruen, 81/81 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-036 - 2026-12-06 - Beschreibungen erweitert, persoenliche Gewichtung nur nach Abgabe

**Owner-Anforderung:** Beschreibungen erweitern (Karten und Detailansicht). Die Gewichtung bleibt sichtbar erklaert; die persoenliche Gewichtung soll nur angezeigt werden, wenn tatsaechlich eine abgegeben wurde.

**Umsetzung:**
- `live-mod-card.tsx`: Kurzbeschreibung zeigt 4 statt 2 Zeilen (kompakt 2 statt 1), fester Slot (`min-h-[4lh]`/`[2lh]`), damit alle Karten gleich hoch bleiben (D-035).
- Mini-Ansicht (Modal): Die Beschreibung ist nicht mehr auf `max-h-56` begrenzt; das Modal selbst scrollt (`max-h-[85vh]`).
- Detailseite (`vintage-mods/[id]`): eigener Abschnitt "Beschreibung" mit vollstaendigem Text und Quellenhinweis; Projektlinks-Karte enthaelt nur noch Links.
- `use-discovery-weights.ts`: liefert zusaetzlich `hasCustomWeights` (true, sobald eine gespeicherte oder gesetzte Gewichtung existiert).
- `weighting-popover.tsx`: rendert nichts, solange keine persoenliche Gewichtung abgegeben wurde.
- `weighted-discovery.tsx`: Prozent-Anzeigen (Split-Badge, Community-Prozent am Regler) erscheinen erst nach Abgabe; die oeffentliche Ranking-Erklaerung bleibt unveraendert sichtbar.

**Qualifikation:** Playwright-Messung in 390/768/1280/1920: je 12 Karten exakt gleich hoch, Fusszeilen buendig, Bildverhaeltnis 1.5 => PASS. Typecheck/Build gruen, 81/81 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-037 - 2026-12-06 - Bewertungs-Badges auf den Mod-Karten

**Owner-Annotation:** "zeige in diesen bereich bewertungen" - im reservierten Badge-Slot der Mod-Karte (unter der Kurzbeschreibung).

**Kontext:** Die Vintage ModDB liefert keine eigene Sterne-/Community-Bewertung in der API. Erfunden werden keine Bewertungen (D-028). Verfuegbar ist die transparente Qualitaetsanalyse aus D-027 (fehlende Pflegeartefakte, 0-100).

**Umsetzung (`live-mod-card.tsx`, `QualityBadges`):**
- Immer sichtbar: Badge mit `Risiko {n}/100` (Tooltip nennt die Einzelgruende). Farbe nach Stufe: success (<25), warning (25-44), danger (>=45), neutral (unbekannt).
- Zusaetzlich bei Auffaelligkeiten: `{n} Hinweise` bzw. `1 Hinweis` mit demselben Tooltip.
- Einzeilig ohne Umbruch (`flex-nowrap`), damit der feste Slot (D-035) nicht waechst.
- Das bisherige reine "Wenig Pflegeinfos"-Badge wird dadurch ersetzt; die Detailseite behaelt ihre ausfuehrliche Analyse.

**Qualifikation:** Typecheck/Build gruen, 81/81 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS; Home-Screenshot bestaetigt die Badges auf den Discovery-Karten.

## D-038 - 2026-12-06 - Zuverlaessigkeit getrennt vom Pflege-Risiko, Git-Preflight, eindeutige Punkte-Labels

**Owner-Anforderung:** "Kein Quellcode-Link (+7)" aus der normalen Berechnung herausnehmen und als eigene Zuverlaessigkeit fuehren; dabei einen schnellen Git-Preflight zur Aktivitaet machen. Die Qualitaetspunkte sollen eindeutig beschreiben, wofuer sie stehen (Beispiel: "Kein Logo/Cover" -> "Logo/Cover + N").

**Umsetzung:**
- `mod-quality.ts`: `no-source-link` ist kein Pflege-Flag mehr. Jeder Flag hat jetzt `label` (Artefakt, z. B. "Logo/Cover") und `detail` (Begruendung, z. B. "Kein Logo/Cover hinterlegt"); die Punkte bleiben `weight`. Neue Kennzahl `reliability` (0-100, Band hoch/mittel/niedrig/unknown) aus Quellcode-Link und Git-Aktivitaet, getrennt von `effortRisk`.
- `git-preflight.ts` (neu): read-only Preflight ohne Klon. Nur github.com, gitlab.com, codeberg.org; oeffentliche APIs, 6 s Timeout, 300 KB Limit, 5-Minuten-Prozess-Cache. Aktivitaetsstufen: aktiv (<= 90 Tage), ruhig (<= 365), inaktiv, archiviert, nicht erreichbar. Netzwerkfehler sind ein Ergebnis, kein Fehler.
- Detailseite: Git-Preflight nur fuer den Quellcode-Link; Anzeige "Zuverlaessigkeit X/100 - Band" mit Begruendungen, Repo-Referenz und Sternen. Die Karte zeigt weiterhin nur das Pflege-Risiko (Listen-API hat keine Links).
- Browser-Grenze bleibt unveraendert: Der Preflight laeuft serverseitig, der Browser spricht nur mit unserem Server.

**Qualifikation:** Typecheck/Build gruen, 87/87 Tests (9 Dateien, inkl. neuer Preflight-Tests), 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Live-Nachweis: Mod 13880 -> GitHub Mandikor/Vintage.Story.MoldFrame, letzter Push 2026-12-05, Zuverlaessigkeit 95/100 "hoch"; Mod 14096 ohne Quellcode-Link -> 35/100 "niedrig".

## D-039 - 2026-12-06 - Co-Autoren aus den ModDB-Seiten, Home-Sektionen Top Mods und Top Autoren

**Owner-Anforderung:** API erweitern, dann scrapen, untersuchen, danach die Sektionen "Top Mods" und "Top Autoren" im Home Screen erstellen.

**Kontext:** Das API-Feld `author` nennt nur den Asset-Owner. Die Modseite listet alle Autoren (Beispiel Config lib: VSCustodian, Maltiez, TheInsanityGod) - deshalb die Rückfrage "Config lib hat zwei Autoren?".

**Umsetzung:**
- `vintage-moddb.ts`: `parseModPageAuthors` liest den "Authors:"-Block der Modseite (HTML-Entities dekodiert), `getModPageAuthors` holt ihn mit Timeout, Groessenlimit und 6-Stunden-Cache; Fehler blockieren nie. `VintageModDetail.authors` = Owner plus Co-Autoren (dedupliziert). Detailseite und Mini-Ansicht zeigen die Liste; `/api/vintage-mod/[id]` liefert sie automatisch mit.
- `tools/scrape-mod-authors.mjs`: Top 300 Mods nach Downloads, Concurrency 4, Retry, Wiederverwendung bereits gescrapter Einträge, Snapshot `src/data/moddb-authors.json`. Einträge ohne oeffentliche Seite (kein Alias, /show/mod/{id} 404) behalten den API-Owner und sind als `noPublicPage` markiert.
- `services/top-creators.ts`: Aggregation mit voller Gutschrift fuer jeden genannten Autor, topMod je Autor.
- `ui/domain/home-tops.tsx`: Home-Sektionen "Top Mods" (live, Downloads) und "Top Autoren" (Snapshot) inkl. Quellen- und Coverage-Hinweis.

**Untersuchung (Top-300-Scope):** 300 Mods, 41 ohne oeffentliche Seite, 77 mit mehreren Autoren: 49 mit 2, 18 mit 3, 4 mit 4, 3 mit 5, 1 mit 6, 2 mit 7 Autoren. Maltiez erreicht 3,28 Mio. Downloads (Platz 2), obwohl er als Owner in den Top 300 gar nicht auftaucht; VSCustodian liegt gleichauf. Volle Gutschrift zaehlt ein Mod bei jedem Autor, ist also eine Credit-Rangliste, keine eindeutige Spielerzahl.

**Qualifikation:** Typecheck/Build gruen, 91/91 Tests (10 Dateien, inkl. Parser- und Aggregations-Tests), 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-040 - 2026-12-06 - Risiko heisst Qualitaet, 8 Mods pro Zeile im Katalog

**Owner-Anforderung:** "Risiko sollten wir in Qualität umbenennen" und "Lass uns 8 Mods per Zeile anzeigen" (Katalog-Grid).

**Umsetzung:**
- Mod-Karte und Detail-Analyse zeigen statt "Risiko {effortRisk}/100" jetzt "Qualität {100 - effortRisk}/100": gleiche Analyse, umgedreht dargestellt, damit ein hoeherer Wert besser bedeutet. Die Fortschrittsanzeige der Detailseite zeigt entsprechend vorhandene Pflegeartefakte.
- Katalog-Grid: ab 2xl (1536 px) acht Spalten (`2xl:grid-cols-8`), darunter weiter automatisch gefuellte Spalten ab 300 px Mindestbreite.

**Qualifikation:** Typecheck/Build gruen, 91/91 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-041 - 2026-12-06 - Filter-Panel links, 6 Mods pro Zeile

**Owner-Anforderung:** Acht Karten pro Zeile sind zu viel, "weil wir linken panel verlieren" - gewuenscht: Filter panel + 6 Cards.

**Umsetzung (`live-mod-catalog.tsx`):**
- Das Filter-/Suchpanel liegt jetzt links als eigene Spalte (`xl:grid-cols-[17rem_minmax(0,1fr)]`, auf xl sticky); unterhalb von xl stapelt es ueber den Ergebnissen.
- Das Karten-Grid zeigt ab 2xl sechs Spalten (`2xl:grid-cols-6`) statt acht; darunter automatisch gefuellte Spalten ab 220 px Mindestbreite.
- Die 8-Spalten-Regel aus D-040 ist damit ersetzt.

**Qualifikation:** Typecheck/Build gruen, 91/91 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS; HTML-Pruefung bestaetigt Aside "Filter und Suche", 6er-Grid und 12x "Qualitaet" ohne "Risiko".

## D-042 - 2026-12-06 - Qualitaet des Veroeffentlichungsbeitrags, Community-Qualitaet, Ansicht 4/8/Liste

**Owner-Anforderungen:** 4 Karten pro Zeile; Ansicht-Umschalter Grid 4 / Grid 8 / Liste; Qualitaetsauswertung als interne "Qualitaet von Veroeffentlichungsbeitrag" (25% Profilbild, 25% andere Medien, Rest Beschreibung/Links/Meta); Zuverlaessigkeit bleibt im Profil, aber neutral; Community-Gewicht wird sichtbares Qualitaetsmerkmal (15% Interaktionen, 15% Follows, 15% Downloads, 55% Community-Bewertungen, negative/positive Bewertungen extra gewichtet); Schwellwerte aus den Daten.

**Umsetzung:**
- `mod-quality.ts`: `publicationQuality` (25% Profilbild/Logo, 25% weitere Medien/Screenshots, 50% Inhalt: Beschreibung 20, Links 15, Metadaten 15) und `communityQuality` (15/15/15/55). Fehlende Teile (z. B. Medien oder Bewertungen auf der Listen-API) werden renormalisiert, nicht als 0 gewertet.
- Bewertungen kommen nur aus unserem eigenen System (Reviews); negative zaehlen 1,5-fach: `100 * positiv / (positiv + 1.5 * negativ)`. Live-ModDB-Mods haben keine Bewertung, daher entfaellt der 55%-Anteil dort.
- `COMMUNITY_THRESHOLDS` aus dem Live-Bestand (2026-12-06, 9.791 Mods): Downloads p50 942 / p90 13.365, Follows 22 / 233, Kommentare 5 / 50; Normalisierung stueckweise linear (p50 = 50, p90 = 90, Maximum = 100).
- Karte: Badges "Qualitaet X/100" und "Community Y" mit Tooltip-Aufschluesselung. Detailseite: Abschnitte fuer Veroeffentlichungsbeitrag, Community-Qualitaet, neutrale Zuverlaessigkeit (ohne Score/Band) und aufklappbare Pflegehinweise.
- Ansicht-Umschalter im Filter-Panel (`?view=4|8|list`); Standard 4 Spalten (bei 1920 px mit Sidebar), Liste nutzt die neue horizontale Kartenvariante.
- Vintage Story Mod Auth (fuer echte Interaktionen und Creator Hub) ist als spaetere Integration vorgemerkt, nicht implementiert.

**Qualifikation:** Typecheck/Build gruen, 94/94 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-043 - 2026-12-06 - Kanonische ModDB-Original-URL

**Owner-Meldung:** "Original bei ModDB oeffnen schickt uns oft zu falschen mod".

**Ursache:** Wir bauten Links als `/show/mod/{alias|id}`. Diese Route ist heute tot (404) bzw. kann fuer alte Aliase auf einen anderen Mod zeigen; die ModDB selbst verlinkt `/{alias}`.

**Umsetzung:** `officialModUrl` liefert nur noch `https://mods.vintagestory.at/{alias}` und `null`, wenn kein Alias existiert (Eintraege ohne oeffentliche Seite). Alle UI-Stellen (Karte, Mini-Ansicht, Detailseite, Download-Fallback) behandeln `null`: kein kaputter Link, stattdessen ein neutraler Hinweis. Der Autoren-Scrape laeuft nur noch mit vorhandener Original-URL.

**Qualifikation:** Test auf kanonische URL und null-Fall; Live-Pruefung: Detail 1783 verlinkt /configlib (4x, 0x show/mod), Detail 88 ohne Alias zeigt den Hinweis.

## D-044 - 2026-12-07 - Design-Review (Fireworks) umgesetzt: Discovery-Rails, gruppiertes Filter-Panel, Top-Listen-Flucht

**Anlass:** Owner-Auftrag "whole complete development", Design-Hilfe von AgentRun/Fireworks. Ein Fireworks-Subagent (`fireworks/auto`) hat die Startseite und das Katalog-Panel reviewt; die drei priorisierten Vorschlaege wurden umgesetzt.

**Umsetzung:**
- Discovery-Band (`home-discovery.tsx`): Die drei Reihen sind horizontale Snap-Rails statt mehrzeiliger Grids (1 Karte auf Mobil, 2 ab sm, 4 ab xl). Das Eyebrow "Live aus der Vintage ModDB" steht einmal ueber dem Band statt dreimal.
- Filter-Panel (`live-mod-catalog.tsx`): Suche einzeilig mit kompaktem "Suchen"-Button; Gruppen "Bereich" (2er-Raster: Mods / Server-Mods / Installierbar), "Sortierung" (3er-Raster: Trend / Downloads / Neu) und "Ansicht" als Segment-Control, jeweils mit Label und `role="group"`.
- Top Mods / Top Autoren (`home-tops.tsx`): gleiche Zeilenflucht, Hover-Zustand, gestreckter Link (Zeile klickbar), kompakte Kennzahlen ("33 Mods · 4,5 Mio."), Rang 1-3 dezent hervorgehoben.
- Karten-Badges: umbrechen statt abgeschnitten zu werden (Bug im Review-Fund: bei 8er-Ansicht war das zweite Badge abgeschnitten).

**Bewusst nicht geaendert (laut Review):** fixierte Kartenhoehen (D-035/D-036), URL als einziger State, Player Choice an Position 1, keine erfundenen Bewertungen, 4er-Standard und 17-rem-Panel, nur Design-Tokens.

**Qualifikation:** Typecheck/Build gruen, 94/94 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-045 - 2026-12-07 - Karten und Mod-Ansicht nach Modrinth-Referenz, Mini-Preview entfaellt

**Owner-Anforderung:** (1) Referenz fuer die Cards, (2) Referenz fuer die Mod-Ansicht, (3) die Mini-Preview entfaellt.

**Umsetzung:**
- Karte (`live-mod-card.tsx`): Cover oben, darunter quadratisches Logo + Titel/Autor, Kurzbeschreibung, Tag-Pillen (Seite + ModDB-Tags) und Fusszeile mit Downloads, Follows, Kommentaren und relativer Aktualisierung. Die Karte ist jetzt ein reiner Link auf `/vintage-mods/{id}` (Server-Komponente, kein `useState`/Modal mehr). `relativeReleased` ist exportiert und testbar.
- Die Qualitaets-Badges bleiben im Kartencontent (D-042) und umbrechen statt abgeschnitten zu werden - im 8er-Grid war das zweite Badge vorher abgeschnitten (Review-Fund).
- Detailseite (`vintage-mods/[id]`): Kopf mit Logo, Titel, Autoren, Kurzbeschreibung, Downloads/Follows/Kommentaren, Tags und Original-Button; darunter URL-Tabs (Beschreibung / Releases / Qualitaetsanalyse) und rechts eine Sidebar mit Kompatibilitaet (effektive Seite D-032), Links, Tags, Autoren und Details. Die Qualitaetsanalyse (Veroeffentlichungsbeitrag, Community, neutrale Zuverlaessigkeit, Pflegehinweise) liegt im eigenen Tab.
- `MiniModDetail`/`Modal`-Nutzung im Mod-Kontext entfernt; das `Modal`-Primitive bleibt fuer andere Bereiche bestehen.

**Qualifikation:** Typecheck/Build gruen, 94/94 Tests, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS; gezielte Screenshots der Default-, 8er- und Listen-Ansicht sowie der Detail-Tabs geprueft.

## D-046 - 2026-12-07 - Galerie-Tab auf der Mod-Detailseite

**Anlass:** Die Modrinth-Referenz (D-045) hat einen Gallery-Tab; die ModDB-API liefert Screenshots, die bisher verworfen wurden.

**Umsetzung:**
- Contract: `VintageModScreenshot` (`url`, `thumbnailUrl`, `fileName`, `createdAt`) und `screenshots` in `VintageModDetail`; Schema validiert `fileid/mainfile/thumbnailfilename/created`.
- Service: Screenshot-URLs laufen durch dieselbe Host-Allowlist wie Logos (nur ModDB-CDN/https), sonst null. `screenshotCount` bleibt fuer die Medien-Qualitaet erhalten.
- Detailseite: vierter Tab "Galerie" mit 16:9-Kacheln (object-contain), Klick oeffnet das Originalbild im neuen Tab; Hinweis auf CDN und keine Datei-Hosting.

**Qualifikation:** Typecheck/Build gruen, 94/94 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS; Galerie-Tab live geprueft (4 Tabs, 2 Medien von moddbcdn).

## D-047 - 2026-12-07 - Startseite ohne Vollkatalog, globale Kopf-Suche entfaellt (Owner-Annotationen)

**Owner-Annotationen:** "löschen" auf der globalen Suche im Kopfbereich; "Dieses Teil aus dem Homescreen löschen" auf dem eingebetteten Live-Katalog der Startseite.

**Umsetzung:**
- Startseite (`src/app/page.tsx`): `LiveModCatalog` entfernt; die Seite zeigt nur Player Choice, Discovery-Rails sowie Top Mods/Top Autoren. Kein `searchParams`-State mehr auf `/`. Der vollstaendige Katalog mit Suche, Filtern, Sortierung und Ansichten bleibt unter `/mods`; alle Deep-Links (`?q=...&side=...&sort=...&view=...`) sind unveraendert.
- Kopfbereich (`shells.tsx`, `interactive.tsx`): `SearchBox` (Desktop und mobiles Menue) sowie die Komponente selbst entfernt; nicht mehr benoetigte Imports (`globalSearch`, `Input`, `Search`, `Link`, `useRef`) bereinigt. Die globale Suche bleibt als Route `/search` erhalten, der Katalog bringt seine eigene Suche mit.
- Seitentitel der Startseite von "ModDB-Katalog" auf "Mods entdecken" korrigiert.

**Begruendung:** Beide Bloecke wurden vom Owner im Preview markiert. Die Startseite wirkt dadurch als kuratierter Einstieg statt als zweiter Katalog; der Kopf bleibt auf Navigation, Theme und Konto beschraenkt. Reversibel: der D-046-Stand stellt beide Komponenten wieder her.

**Qualifikation:** Typecheck/Build gruen, 94/94 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS; `/` enthaelt Player Choice und die Top-Sektionen ohne Katalog-Grid, `/mods` bleibt vollstaendig, der Kopf enthaelt kein Suchfeld.

## D-048 - 2026-12-07 - Top-Listen als Seitenpanels, leere Tag-Pillen, Low-Effort-Badge (Owner-Annotationen)

**Owner-Annotationen:** "Die sollten wir auch seitlich anzeigen" auf Top Mods/Top Autoren; "ein fehler?" auf einer leeren Tag-Pille; "Mods ohne Bild bestraffen wir harder die bekommen direkt Low effort badge".

**Umsetzung:**
- Startseite (`src/app/page.tsx`): Hauptspalte sind die Discovery-Rails; die Seitenleiste stapelt Player Choice, Top Mods und Top Autoren. Unterhalb von `xl` stapelt alles in einer Spalte; die Panelbreite ist 22 rem ab `xl`, 26 rem ab `2xl`.
- `PlayerChoicePreview` und `HomeTops` haben jetzt eine `variant`-Auswahl (`band`/`panel`). Die Panel-Variante ist kompakt: gestapelte Sektionen, kleinere Ueberschriften, gekuerzte Zahlen ("3,3 Mio.") und ein kuerzerer Fussnotentext. Die fruehere `sticky`-Position entfaellt, weil die Seitenleiste laenger als der Viewport ist.
- Discovery-Rails: 2 Karten pro Reihe ab `sm`, 3 ab `xl`, 4 ab `2xl` - passend zur schmaleren Hauptspalte.
- Leere Tags: `normalizeSummary` trimmt, dedupliziert und verwirft leere Tag-Namen; die Karte filtert zusaetzlich defensiv.
- Low effort (Owner-Regel): Ohne Logo setzt `publicationQuality.lowEffort = true`, der Veroeffentlichungs-Score wird auf 35/100 gedeckelt. Badge "Low effort - kein Bild" (Tone `danger`) auf Karte und Qualitaets-Tab, mit Begruendung im Tooltip bzw. als Klartext.

**Qualifikation:** Typecheck/Build gruen, 98/98 Tests; die vollstaendige Qualifikation wurde im gemeinsamen Commit mit D-049 gefahren (109/109 Tests, 50/50 Routen, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS).

## D-049 - 2026-12-07 - Beschreibung mit Bildern und Typografie, robusterer Cache, verlaesslicher Server-Filter (Owner-Annotationen)

**Owner-Annotationen:** "mod detail panel fetch nicht bilder und setz kein style auf beschreibungs text. Haben wir kein Cache?" und "Die server mod sind nicht zuverlaesig gefiltert".

**Beschreibung und Bilder:**
- Neuer Parser `src/services/html-description.ts`: Die ModDB liefert WordPress-HTML. Der Parser erzeugt ein typisiertes AST aus einer festen Whitelist (Ueberschriften, Absaetze, Listen, Zitate, Code, Trennlinien, Links, Bilder). Skripte, Styles, Frames und unbekannte Tags werden entfernt; Links nur http(s), Bilder nur https. Relative Links werden gegen die ModDB aufgeloest.
- `VintageModDetail.descriptionBlocks` traegt das AST; `descriptionText` bleibt als Plaintext fuer Analyse, Kurzbeschreibung und Fallback. Der bestehende Test "Upstream HTML is not rendered" prueft jetzt zusaetzlich das AST.
- Neuer Renderer `src/ui/domain/mod-description.tsx`: echte Ueberschriften, Absaetze, Listen, Zitate, Code und Bilder. Icons (22x22, auch wenn die Groesse nur im Inline-Style steht) bleiben klein; Screenshots werden gross dargestellt und oeffnen das Original. Bilder in bestehenden Links werden nicht doppelt verlinkt.
- Leerraum an Block- und Listengrenzen wird getrimmt; dadurch sitzen Listenpunkte wieder auf derselben Zeile wie der Text.

**Cache (Antwort auf die Owner-Frage):** Es gab bereits einen prozesslokalen Cache (5 Minuten, 8 Eintraege, ohne Notfallkopie). Jetzt: 5 Minuten frisch, 12 Stunden als Notfallkopie bei Upstream-Fehlern, 32 Eintraege und Request-Deduplizierung fuer parallele identische Abrufe. Next's Data Cache bleibt aussen vor, weil die Listenantwort mit ~6 MB ueber dem 2-MB-Limit liegt. `resetVintageModdbCachesForTests()` isoliert die Tests.

**Server-Filter:** Der Filter lief bisher erst nach dem Kuerzen auf die Top 40. Dadurch enthielt "Server-Mods" nur die 0-2 Server-Mods, die zufaellig in den Top 40 aller Mods lagen - und der Spielerkatalog hatte Luecken. Jetzt wird zuerst der volle Pool (~9.999 Eintraege) gescoped und danach auf 40 gekuerzt. Live geprueft: Server-Scope zeigt 40 Server-Mods (4 Seiten, alle mit Server-Badge), der Spielerkatalog keine. Die dokumentierte Regel bleibt: nur das `side`-Feld plus Textkorrektur (D-032), der Tag "Server-Specific" ist dafuer zu unvollstaendig.

**Nebenbefund:** Der neue "Alle"-Link bei Top Autoren zeigte auf `/creators`, das es nicht gibt. Next prefetchte die 404-RSC-Route und blockierte `networkidle` bis zum Timeout. Link entfernt (es gibt keine Autoren-Uebersicht); die Screenshot-Qualifikation ist wieder 230/230.

**Qualifikation:** Typecheck/Build gruen, 109/109 Tests (11 Dateien), 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Live: 7/7 Beschreibungsbilder auf Mod 792, Icons 22 px, keine Inline-Styles; `/mods?side=server` 12 Karten/Seite mit Server-Badge, `/mods` ohne Server-Badge.

## D-050 - 2026-12-07 - Eyebrow im Discovery-Band entfernt (Owner-Annotation)

**Owner-Annotation:** "loeschen" auf dem Eyebrow "Live aus der Vintage ModDB" ueber den Discovery-Rails der Startseite.

**Umsetzung:** Das Eyebrow `<p>` in `home-discovery.tsx` ist entfernt; die Hauptspalte beginnt direkt mit der ersten Rail ("Aufsteigend"). Das Eyebrow im Top-Mods-Seitenpanel bleibt bestehen, weil es dort die Live-Herkunft der Liste kennzeichnet und nicht markiert war.

**Qualifikation:** Typecheck/Build gruen, 109/109 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS; `/` geprueft: kein Eyebrow in der Hauptspalte, Sidebar-Panels unveraendert.

## D-051 - 2026-12-07 - Erklaer- und Fussnotentexte auf der Startseite entfernt (Owner-Annotation)

**Owner-Annotation:** "Die texte loeschen" auf neun markierten Absaetzen der Startseite.

**Umsetzung:**
- Discovery-Rails (`home-discovery.tsx`): Die Begruendungszeilen unter den Ueberschriften (`sub={section.rationale}`) entfallen; jede Rail zeigt nur noch Titel und "Alle ansehen". Die Fussnote "Abgeleitet aus 10.001 Live-Eintraegen - Heuristiken erklaert je Liste - read-only" samt Icon-Importen ist entfernt. Die `rationale`-Daten bleiben im Service erhalten (Datenmodell unveraendert), werden aber nicht mehr gerendert.
- Top Mods / Top Autoren (`home-tops.tsx`): `PanelHeading` hat kein Eyebrow mehr, dadurch verschwinden "Live aus der Vintage ModDB" und "Co-Autoren der ModDB-Seiten". Die Basis-Fussnote unter Top Autoren ("Basis: Top 300 Mods nach Downloads ...") ist entfernt; `creatorSnapshotInfo()` wird hier nicht mehr aufgerufen. Die Band-Variante (ungenutzt) bleibt unveraendert.
- Player Choice (`player-choice-preview.tsx`): Die Ranking-Beschreibung ("Viele geteilte Erfahrungen mit hoher Zustimmung.") und die Fussnote "Community-Ranking - fiktive Demo-Daten - Reihenfolge ohne Autoritaet" sind entfernt. Die CTA "Gib deine Stimme ab" bleibt und ist jetzt rechtsbuendig.

**Nicht markiert, daher unveraendert:** Eyebrow "Community-Entdeckung", Karteninhalte, Panel-Ueberschriften, "Positive und kritische Aspekte gleichwertig".

**Qualifikation:** Typecheck/Build gruen, 109/109 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS; `/` geprueft: keiner der neun Texte ist im HTML enthalten.

## D-052 - 2026-12-07 - 2-px-Raster als verbindliche Abstands-Skalierung (Owner-Direktive)

**Owner-Direktive:** "als skala benutzen, ab jetzt immer 2px".

**Umsetzung:**
- Alle Spacing-Tokens sind jetzt Vielfache von 2 px. In `compact` wurden die drei ungeraden Werte angepasst: `--row-md` 5 -> 6, `--row-lg` 9 -> 10, `--pad-sm` 7 -> 8. Balanced und comfortable waren bereits gerade.
- `dense-table` in `globals.css`: vertikales Zellen-Padding compact 3 -> 4 px.
- Fortschrittsbalken in `motion.tsx`: 2.5 -> 2 px.
- Tailwind-Zahlen sind konform, weil 0.5 Schritte 2 px entsprechen (`gap-1.5` = 6 px, `py-2.5` = 10 px); es gibt keine ungeraden Spacing-Klassen.
- `Contract/style-bmdb.md`: neuer Abschnitt 1.1 "2-px-Raster", Regel G0, aktualisierte Token-Tabelle und Pruefschritt. Ausgenommen bleiben 1-px-Raender/Linien, Schatten und die Typografie-Skala (11 / 12.5 px), weil sie eine eigene, bewusst feinere Hierarchie bildet.

**Qualifikation:** Typecheck/Build gruen, 109/109 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Live geprueft: `compact` liefert `--gap-page: 22px`, `--row-md: 6px`, `--pad-sm: 8px`; `comfortable` unveraendert 42/12/16 px. Katalog in beiden Dichten visuell ohne Bruch.

## D-053 - 2026-12-07 - Mod-Detail benannt, Show-Panel neu geschnitten (Owner-Annotationen)

**Owner-Annotationen:** "text anpassen" auf dem Ruecklink "Zur Live-Suche"; "wie nennen wir den Bereich Subseite? Mod-Show-Panel muss ein kleines Redesign bekommen".

**Benennung (ab jetzt):**
- **Live-Katalog** = Liste unter `/vintage-mods` (Titel "Vintage ModDB Live-Katalog").
- **Mod-Detail** = die Unterseite `/vintage-mods/[id]` (Dokumenttitel jetzt "Vintage ModDB Mod-Detail").
- **Show-Panel** = der Kopfbereich des Mod-Details; Komponente `src/ui/domain/mod-show-panel.tsx` (`ModShowPanel`). Damit ist "Subseite" eindeutig benannt; `docs/ROUTE_REGISTRY.md` fuehrt die Begriffe.

**Ruecklink:** "Zur Live-Suche" war falsch (die Zielseite ist ein Katalog, keine Suche). Jetzt "Zurueck zum Live-Katalog".

**Show-Panel-Redesign (klein, ohne neue Daten):**
- Zwei Zonen: oben Identitaet (Logo 80/96 px, Eyebrow, Titel, Autoren, Kurzbeschreibung) plus Primaeraktion rechts; unten eine Metaleiste mit Kennzahlen (Downloads, Follows, Kommentare) links und Tags rechts.
- Tags stehen nur noch dort; die doppelte Tags-Karte in der Seitenleiste ist entfernt (Kompatibilitaet, Links, Autoren, Details bleiben).
- CTA nutzt `buttonClass("primary")` statt eigener Farbklassen; auf Mobil ist er volle Breite, damit die Textspalte nicht kollabiert (im ersten Entwurf passiert, behoben).
- Eyebrow nutzt jetzt die echten Token-Klassen; die bisher verwendete Klasse `eyebrow` existiert im CSS nicht und war wirkungslos.

**Qualifikation:** Typecheck/Build gruen, 109/109 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Visuell geprueft: Desktop dunkel (1600 px), Mobil hell (390 px).

## D-054 - 2026-12-07 - Bilder lokal ausgeliefert, In-Page-Bildansicht (Owner-Annotation)

**Owner-Annotation:** "Wir sollten die bilder bei uns haben, blur und offnen in neuen tab ist nicht gut."

**Umsetzung:**
- Neuer lokaler Bild-Proxy `/media/[key]` (`src/app/media/[key]/route.ts`): Key ist die base64url-kodierte Original-URL. Erstaufruf holt das Bild einmal vom Original-Host, danach kommt es aus `.cache/media` (SHA-256-Dateiname, Sidecar mit Content-Type). `.cache/` ist in `.gitignore`.
- Schutz in `src/services/media-cache.ts`: nur https, nur oeffentliche Hosts (DNS-Aufloesung gegen private/loopback/link-local Netze), max. 3 Redirects mit erneuter Pruefung, nur Bild-Content-Types, max. 12 MB, 15 s Timeout, parallele Anfragen teilen einen Fetch, Cache-Pruning ab 2.000 Dateien. Antwort mit `Cache-Control: immutable` und `X-Content-Type-Options: nosniff`.
- `src/services/media-url.ts` kodiert/dekodiert Keys und lehnt Zugangsdaten, Sonderports, `localhost`, `.local`/`.internal`/`.lan` ab.
- Karten (`live-mod-card.tsx`), Show-Panel (`mod-show-panel.tsx`), Galerie und Beschreibungsbilder laufen ueber den Proxy; `unoptimized` ist ueberall entfallen, der Next-Optimizer liefert verkleinerte Varianten aus dem Cache.
- **Bugfix:** Die Detail-API der ModDB liefert kein `logo`, sondern `logofile`/`logofilename`. `normalizeSummary` liest jetzt die Fallback-Kette - vorher hatte **jede** Mod-Detailseite ein leeres Show-Panel-Logo, der Katalog dagegen Bilder. Test ergaenzt.
- Weichzeichner entfernt: Der `blur-2xl`-Backdrop auf Karten und der Hex-Verlauf `to-[#0d1512]` sind ersetzt durch `object-contain` auf `from-surface-raised via-surface to-surface-raised`. Damit entfaellt eine der zwei Hex-Ausnahmen aus Contract §4.
- Galerie: Statt der 55x60-Thumbnails (`thumbnailfilename`) dient das Original (`mainfile`) als Vorschau im 16:9-Rahmen; kein Upscaling mehr.
- Kein neuer Tab mehr: `src/ui/media-lightbox.tsx` (Portal, `role="dialog"`, Esc/Pfeiltasten, Fokus-Rueckgabe, Body-Scroll-Lock). Galerie (`media-gallery.tsx`) und Beschreibungsbilder (`mod-description.tsx`) oeffnen sie; Klicks auf Bilder in Community-Links werden abgefangen. Die Copy "oeffnet in neuem Tab" ist entfernt.

**Qualifikation:** Typecheck/Build gruen, 116/116 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Live geprueft: `/vintage-mods` rendert Logo-`src` als `/media/...`; erster Proxy-Aufruf `miss` (268 KB PNG), zweiter `hit`; Optimizer `w=640` liefert 87 KB; Detailseite #7 zeigt Logo + 4 proxied Beschreibungs-Icons; Galerie #16 zeigt 7 Original-Screenshots; Klick oeffnet Dialog "Bild 1 von 7", Esc schliesst, kein Popup, URL unveraendert; Beschreibung #15: 27 Bilder, Klick oeffnet "Bild 1 von 27" ohne neue Seite.

## D-055 - 2026-12-07 - Bereichsfilter nur ueber das deklarierte `side`-Feld (Owner-Annotation)

**Owner-Annotation:** "Die Filtrirung von Server Mods ist nicht zu zuverlaessig."

**Ursache:** Der Filter nutzte `effectiveSide`, also das `side`-Feld **plus** eine Text-Heuristik auf der Kurzbeschreibung (D-032). Ein Vollpool-Abgleich (10.002 Eintraege) zeigte vier Kippfaelle, davon drei falsch positiv: "Niltrias's Sinister Cookery", "Flawless Server Mod Downloader" und "red clay to blue clay" tragen `side = both`, der Text klingt server-only; "ModCheck" traegt `side = client`. Zusaetzlich schnitt der Katalog nach dem Filtern auf 40 Treffer: "Server-Mods" zeigte 40 von 895 als "Top 40" ueber vier Seiten - der Eindruck einer Stichprobe.

**Umsetzung:**
- `filterBySideScope` filtert ausschliesslich `matchesSideScope(mod.side, ...)`; `effectiveSide` bleibt nur als Hinweis auf der Detailseite ("deklariert" vs. "effektiv").
- Vier Scopes mit echten Zahlen aus demselben gecachten Pool (`getVintageSideCounts`): "Alle" 10.002, "Client & Universal" 9.107, "Nur Server" 895, "Fuer Server" 9.025. Die Chips zeigen Label + Zahl, darunter der Satz "Gezaehlt wird ausschliesslich das offizielle ModDB-Feld side - keine Textdeutung."
- Kein 40er-Deckel mehr: Der Katalog paginiert ueber alle Treffer (895 Server-Mods = 75 Seiten), mit "Erste/Zurueck/Weiter/Letzte" und der Gesamtzahl in der Seitenanzeige.
- Karten labeln das Feld explizit ("Server-only", "Client-only", "Universal", "Seite unbekannt"); die Chip-Zeile hat `title` mit dem Rohwert (`side="server"`).
- Leerzustaende und Ergebnisueberschriften nennen den Scope beim Namen ("Echte Server-only-Mods entdecken").

**Qualifikation:** Typecheck/Build gruen, 116/116 Tests (neu: Filter ignoriert Textsignale; Zaehlung 60/15/45/52 aus einem einzigen Abruf; Deckel-Test auf 45 Zeilen umgestellt), 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Live: `/vintage-mods` zeigt 10.002 / 9.107 / 895 / 9.025; `?side=server` zeigt "Seite 1 von 75" und 895 Ergebnisse, alle Karten "Server-only"; `?side=all` zaehlt 10.002.

## D-056 - 2026-12-07 - Beschreibungen als bereinigtes Roh-HTML, eigenes Restyle (Owner-Annotation)

**Owner-Annotation:** "Die beschreibungen sollen wir raw importiren und dan restylen wie die comminity hat wilde vorstellungen."

**Umsetzung:**
- `src/services/html-description.ts` ersetzt den Token-Parser durch `sanitizeDescriptionHtml`: Whitelist erlaubter Tags (p, br, strong, em, ul/ol/li, h1-h6, table/thead/tbody/tr/th/td, img, a, code, pre, blockquote, details/summary, figure/figcaption, dl/dt/dd, center, small, mark, sub/sup, hr, wbr ...), Attribut-Whitelist je Tag.
- Entfernt werden Skripte, Styles, `class`, `id`, `on*`, fremde Attribute sowie komplette Bloecke fuer script/style/object/embed/svg/form/video/audio/canvas/template/iframe. Iframes werden zu einem externen Link ("Externes Medium oeffnen"), unsichere Links (`javascript:`, relative Ziele ohne Basis) zum reinen Text; ein verworfener Start-Tag zieht sein End-Tag mit (kein verwaistes `</a>`).
- Text bleibt als HTML-Text erhalten (Entities werden nicht doppelt dekodiert), nur nackte `&` werden escaped; Laenge auf 120.000 Zeichen begrenzt.
- Bilder: nur https, ueber den lokalen Proxy; Pixelmaße aus `width`/`height` oder Inline-Style werden uebernommen, Icons (<= 96 px) als `data-icon="true"` markiert, `loading="lazy"` + `decoding="async"` ergaenzt.
- `VintageModDetail.descriptionHtml` ersetzt `descriptionBlocks` im Contract; `descriptionText` bleibt als Plaintext fuer Analyse/Fallback.
- `src/ui/domain/mod-description.tsx` rendert das bereinigte HTML in `.mod-description` (`dangerouslySetInnerHTML` nur nach Server-Sanitizer), haengt breite Tabellen in einen Scrollrahmen und oeffnet Bilder in der In-Page-Ansicht (D-054).
- `globals.css` erhaelt einen abgeschlossenen `.mod-description`-Block: Mineral-Typografie fuer alle erlaubten Elemente, Akzent-Links, ruhige Tabellen mit 1-px-Rahmen, Codebloecke auf `surface-raised`, Bilder max. 30 rem hoch mit 1-px-Rahmen, Inline-Icons ohne Rahmen. Alle Abstaende sind Vielfache von 2 px; Farben ausschliesslich Tokens.

**Qualifikation:** Typecheck/Build gruen, 116/116 Tests (Sanitizer: Struktur/Text, Bild-Proxy, Icon-Masse, Skripte/Styles/Klassen, iframe-Ersatz, unsichere Links, Tabellen, Entity-Erhalt, Attribut-Drop, Laengenlimit; zusaetzlich Proxy-Kodierung und Key-Validierung), 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Live: `/vintage-mods/7` rendert `<h3>`, Listen und Discord/GitHub/Crowdin-Icons aus der Originalbeschreibung, ohne `style=`/`class=` im Beschreibungs-Markup; `/vintage-mods/15` 27 Bilder, Klick oeffnet die Bildansicht in der Seite.

## D-057 - 2026-12-07 - Mod-Detail nach Layout-Blueprint V2, Demo-Aktionen klar markiert (Owner-Freigabe)

**Owner-Freigabe:** Auf die Rueckfrage zur Reichweite des Blueprints: "Blueprint komplett als Demo".

**Umsetzung (nur Mod-Detail, `/vintage-mods/[id]`):**
- **Show-Panel:** Primaeraktion heisst jetzt **Download** (Deep-Link zur neuesten Release-Datei, sonst ModDB-Seite) und zeigt die Version. Daneben **Install in Bismut** als Konzept-Demo (`src/ui/domain/install-demo.tsx`): Der Dialog sagt offen, dass nichts heruntergeladen, entpackt oder gespeichert wird, und verlinkt Datei, ModDB-Seite und "Wie Bismut arbeitet". Die ModDB-Originalseite bleibt als leiser Textlink.
- **Kennzahlenzeile:** Downloads, Upstream-Follows, Kommentare und **Bismut Review**. Der Review-Wert ist ehrlich "keine Bewertung" mit Tooltip - fuer Live-Mods existieren keine Bismut-Reviews, es werden keine Zahlen erfunden.
- **Tabs in Blueprint-Reihenfolge:** Beschreibung, Versionen, Galerie, Player Choice, Intelligenz, Abhaengigkeiten. Alte Links bleiben gueltig (`?tab=releases` -> Versionen, `?tab=quality` -> Intelligenz).
- **Beschreibung:** Karte traegt die Ueberschrift "Ueber diesen Mod".
- **Player Choice:** eigener Tab mit "Konzept-Demo"-Badge, ehrlichem Leerzustand (keine strukturierten Spielerfahrungen zu diesem Live-Mod) und einer kurzen Liste, was dort spaeter steht (Erfahrungen mit Begruendung, Trade-offs, getrennte redaktionelle Einordnung) plus Link `/player-choice`.
- **Intelligenz:** bisherige Qualitaetskarten (Veroeffentlichungsqualitaet, Community-Qualitaet, Zuverlaessigkeit, Pflegehinweise); die Analyse wird jetzt einmal pro Seite berechnet und von Tab und Seitenleiste geteilt.
- **Abhaengigkeiten:** eigener Tab, der sagt, dass die ModDB-API keine maschinenlesbare Abhaengigkeitsliste liefert und Beschreibungstexte wie "Requires CommonLib" redaktionell sind; kein Raten.
- **Seitenleiste:** Kompatibilitaet, **Mod Intelligence** (kompakter Score + Link auf den Tab), **Player Choice** (Leerzustand + Erklaerung), danach unveraendert Links, Autoren, Details.
- Alle neuen Bloecke nutzen bestehende Tokens/Klassen (`Card`, `Badge`, `ProgressBar`, `buttonClass`), Abstaende auf dem 2-px-Raster; keine neuen Farben.

**Qualifikation:** Typecheck/Build gruen, 116/116 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Live geprueft: `/vintage-mods/7` zeigt die sechs Tabs in Blueprint-Reihenfolge, Download "1.14.4", Install-Dialog ("Installation ist simuliert", Esc schliesst), Kennzahlenzeile mit "Bismut Review - keine Bewertung", Seitenleisten Mod Intelligence (100/100, Community 90/100) und Player Choice; `?tab=releases` rendert Versionen, `?tab=quality` die Analyse; Player-Choice- und Abhaengigkeiten-Tab gerendert und gesichtet.

## D-058 - 2026-12-07 - PT-BMD-005: Spacing-System normalisiert, Mod-Detail auf gemeinsame Layoutgrenzen (Owner-Task)

**Owner-Task:** PT-BMD-005 (UI Spacing & Style Normalization) mit verbindlicher Style-Contract-Tabelle und der goldenen Regel: Gap = Abstand zwischen Komponenten, Padding = Abstand innerhalb einer Komponente, Margin nur in begruendeten Sonderfaellen.

**Kanonische Skala (`src/ui/tokens.css`):** `--space-1..12` = 4, 8, 12, 16, 20, 24, 32, 48 px. Daraus semantische Layout-Tokens: `--gap-inline` 8, `--gap-component` 12, `--gap-layout` 24, `--gap-section` 32, `--gap-major` 48, `--stack-panel` 16, `--pad-card` 16, `--pad-panel` 24, `--pad-page` 32 (mobil 16 per Media-Query), `--shell-max` 1600, `--shell-max-narrow` 1280.

**Dichte-Grenze (bewusst):** Layout ist Architektur und dichteunabhaengig (Seitenrand, Panel-Padding, Content/Sidebar-Gap, Sidebar-Stack). Der Inhalts-Rhythmus `--row-*` bleibt dichteabhaengig (2-px-Raster, dokumentiert in Contract §1.2). Die Rhythmus-Tokens wurden auf die Skala gezogen: `--pad-md` 18 -> 16, `--pad-lg` 26 -> 24, `--gap-card` 18 -> 16 (balanced); `--pad-lg` 18 -> 16, `--gap-page` 22 -> 24 (compact); `--pad-lg` 34 -> 32, `--gap-page` 42 -> 48 (comfortable).

**Wiederverwendbare Layout-Muster (`src/app/globals.css`):** `page-gutter` (horizontaler Seitenrand), `layout-stack` (24), `layout-stack-tight` (16), `layout-body` (Grid, 24 Gap, ab xl 2 Spalten mit 20-rem-Sidebar), `stack-content` (12), `stack-panels` (16), `panel-pad` (24, mobil 16), `panel-gutter`. Tailwind mappt zusaetzlich `inline`, `component`, `layout`, `section`, `major`, `panel`, `stack` als semantische Spacing-Keys.

**Shell (`shells.tsx`, `interactive.tsx`):** `PublicShell`, `NavBar`, `Footer` und `DemoBanner` nutzen `page-gutter` und dieselbe Layoutgrenze (`wide` = 1600, sonst 1280) - Navigation, Footer und Content fluchten jetzt. `SectionShell` ebenfalls auf `page-gutter`/`py-section`. Tab-Leiste auf `gap-2 pb-3` und Tabs auf `px-4 py-2` normalisiert.

**Mod-Detail (`src/app/vintage-mods/[id]/page.tsx`, `mod-show-panel.tsx`):**
- Show-Panel: Padding 24 (mobil 16), interner Gap 16, Identitaetsblock 4, Identitaet -> Kurzbeschreibung 12, Aktionsgruppe 8; Metaleiste `panel-gutter py-3`.
- Abstaende: Zurueck-Link -> Panel -> Tabs je 16 (`layout-stack-tight`), Tabs -> Content 24 (`layout-stack`); Content/Sidebar 24 (`layout-body`); Sidebar-Panels 16 (`stack-panels`).
- Alle Karten und Sidebar-Panels: `panel-pad` (24). Karteninhalte als Flex-Spalten mit 12/16 Gap statt Margin-Ketten; Listen mit Gap statt `space-y-*`; Versionen-Kacheln 16-Gap-Raster, innen 16 Padding.
- Beschreibung: 16 px, Zeilenhoehe 1.65, `p`/`li` maximal 80ch; Bilder und Tabellen bleiben volle Breite.
- Einheitliche Radien auf der Seite: aeussere Karten `rounded-lg`, innere Kacheln `rounded-md`.
- Screenshots: Original statt Thumbnail, Galerie-Raster 16.

**Contract:** `Contract/style-bmdb.md` Abschnitt 1.3a (Skala), 1.4 (Muster), 1.5 (G4 ueberarbeitet, neu G8/G9), 3.6 (Beschreibungs-Typografie) und 5 (Pruefschritte) aktualisiert.

**Qualifikation:** Typecheck/Build gruen, 116/116 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Live gemessen bei 1280: Seitenrand 32, Show-Panel-Padding 24 / Gap 16, Tabs Gap 8, Content/Sidebar 24 (Spalten 872 + 320), Sidebar-Stack 16, Panel-Padding 24, Beschreibung 16 px / 1.65 / 80ch; mobil 390: Seitenrand 16, eine Spalte, kein horizontaler Overflow; `compact` und `comfortable` bei 1280/1920 ohne Overflow. Vorher/Nachher-Aufnahmen (1280x720, 1920x1080, dark/light) unter `evidence/screenshots/pt-bmd-005-{before,after}-*`.

## D-059 - 2026-12-07 - Mod-Detail-Panels 1:1 nach Owner-Vorgabe (Header, Kennzahlen, Tabs, Sidebar)

**Owner-Vorgabe:** "Bitte den Layout fürs Mod-Panels 1:1 integriren" (Referenzbild: Header-Karte, vier Kennzahlen-Karten, Tab-Leiste, Content + Sidebar mit Kompatibilitaet / Player Choice / Mod Intelligence).

**Umsetzung (`src/app/vintage-mods/[id]/page.tsx`, `src/ui/domain/mod-show-panel.tsx`, `src/ui/interactive.tsx`):**
- **Kopf:** Breadcrumb (`Live-Katalog / <Name>`) statt Ruecklink. Header-Karte mit Logo, Titel, Zeile "von <Autoren> · Vintage Story ModDB" (verlinkt), Kurzbeschreibung und Tags (Seite + ModDB-Tags). Rechts gestapelt: **Download** (voll breit, Version im Tooltip), **Install in Bismut** (Demo) und der Hinweis "Launcher-Integration geplant". Die fruaehere Metaleiste im Header ist entfallen.
- **Kennzahlen:** Vier eigene Karten in einem 2/4-Spalten-Raster (`ModStatGrid`): Downloads, Upstream Follows, Kommentare, Bismut Reviews ("Unbewertet"). Ehrlich ohne erfundene Bewertung.
- **Tabs:** Gleichmaessige Zellen ueber die volle Breite (`stretch`-Variante, 2/3/6 Spalten), aktiver Tab in `accent-soft`/`accent` statt vollflaechigem Akzent. Die Tab-Komponente wurde global auf `gap-2`, `pb-3`, `px-4 py-2` normalisiert.
- **Content/Sidebar:** `layout-body` (24 Gap). Sidebar in der Reihenfolge des Bildes: **Kompatibilitaet** als Definitionsliste (Spielversion, Umgebung im Akzent) mit erklaerender Fussnote, **Player Choice** ("Noch keine Bismut-Bewertungen", Button "Erfahrung teilen" -> `/player-choice`), **Mod Intelligence** als kompakte Statuszeilen (Veroeffentlichungsqualitaet, Pflege-Risiko, Performance "Keine Daten"). Darunter unveraendert Links, Autoren, Details, damit keine Funktion verloren geht.
- **Konsolidierung:** `sideLabel` liegt jetzt in `src/ui/domain/mod-side-label.ts` und wird von Karte, Detail und Show-Panel geteilt. Radien auf der Seite: aeussere Karten `rounded-lg`, innere Elemente `rounded-md`.

**Abweichungen (bewusst):** Die zusaetzlichen Sidebar-Panels Links/Autoren/Details bleiben unterhalb der drei Blueprint-Panels, statt geloescht zu werden; die Sidebar bleibt 20 rem breit. Das Referenzbild ist ein Mockup, daher wurden reale Daten (Version, Umgebung, Scores) statt Platzhaltertexten eingesetzt.

**Qualifikation:** Typecheck/Build gruen, 116/116 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Gemessen bei 1280: Kennzahlen 4 Spalten, Tabs 6 gleich breite Zellen, Content/Sidebar 24 Gap; mobil 390: Kennzahlen 2 Spalten, Tabs 2 Spalten, kein horizontaler Overflow. Geprueft in Dark und Light.

## D-060 - 2026-12-07 - PT-BMD-005-A3: Überflüssige Leerflächen entfernt, Mod-Detail verdichtet (Owner-Task)

**Owner-Task:** PT-BMD-005-A3 (Excessive Whitespace Correction): gestreckte Container und künstliche Leerflächen reduzieren, Informationsdichte erhöhen, tatsächlich verfügbare Inhaltsbreite nutzen. Nicht pauschal Abstände verkleinern.

**Ursachen (an den tatsächlichen CSS-Regeln gemessen, 1920 px):**
1. **Statistik-Karten:** `grid xl:grid-cols-4` liess jede `Card` als Grid-Item auf 1fr wachsen (372 px breit, 83 px hoch); der Inhalt (Label + Zahl, ~100-150 px) wurde durch das Flex-Spalten-Layout zusätzlich auf volle Kartenbreite gestreckt. Vier Karten belegten 1.536 px für ~500 px Inhalt.
2. **Tabs:** Die `stretch`-Variante war `grid xl:grid-cols-6` mit zentrierten Links. Jede Zelle war 249 px breit, der Text nur 43-98 px - rund 1.050 px ungenutzte Fläche.
3. **Sidebar:** `.panel-pad { padding: 24px }` galt auf allen sechs Sidebar-Karten; bei 320 px Breite blieben nur 272 px Inhalt, jede Karte verbrauchte 48 px horizontal für Padding.
4. **Header-Aktionen:** `md:w-64` plus `w-full`-Buttons erzwangen eine 256-px-Spalte, obwohl der Inhalt (Download/Install/Hinweis) 155 px braucht.
5. **Bewusst behalten (keine Streckung):** `max-w-prose` an der Kurzbeschreibung und 80ch am Beschreibungstext sind Lesemasse, keine gestreckten Container; `--shell-max: 1600px` ist Layout-Architektur. Beide wurden geprüft und bleiben (Begründung: Zeilenlänge). Bilder und Tabellen der Beschreibung nutzen weiterhin die volle Breite.

**Umsetzung:**
- `ModStatGrid` (vier Karten) ersetzt durch `ModStatsBar`: eine Inline-Leiste `w-fit max-w-full` mit Downloads, Upstream Follows, Kommentaren und Bismut Reviews. Gemessen: **633 x 44 px** statt 1.536 x 83 px (Desktop-Summe) - weniger Höhe und ~900 px weniger Horizontalfläche.
- `Tabs` ohne `stretch`-Variante: `flex flex-wrap gap-4` (16 px), linksbündig. Gesamtbreite der sechs Tabs **707 px** statt 1.494 px; aktiver Tab bleibt `accent-soft`.
- Sidebar-Karten nutzen `p-4` (16 px) statt `panel-pad` (24 px). Inhalt pro Karte: 288 statt 272 px; jede Karte ist 16 px flacher.
- Header-Aktionsspalte `sm:w-fit` statt `md:w-64`: **155 px** statt 256 px, Buttons bleiben untereinander gleich breit (Spalte = max-content).
- `Mod Intelligence`-Zeilen ohne `ml-auto` (Label: Wert inline), um nicht überall `justify-between` zu verwenden.
- Keine Mindesthöhen, keine Card-in-Card-Struktur, keine Änderung der Geschäftslogik.

**Qualifikation:** Typecheck/Build grün, 116/116 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Mobil 390 px: kein Overflow, Leiste bricht auf 74 px Höhe um, Tabs auf 159 px (Umbruch). Vorher/Nachher bei 1280x720 und 1920x1080 (dark/light): `evidence/screenshots/pt-bmd-005-a3-{before,after}-*`.

## D-061 - 2026-12-07 - Importierte Beschreibungen konsistent normalisiert (Owner-Annotation)

**Owner-Annotation:** Auf der Beschreibungs-Karte von `/vintage-mods/13423`: "Wir müssen diese Bereiche konsistent machen" und "dazu wird der Text centred allign to left".

**Gemessene Ursachen (13423, bereinigtes HTML, 1280 px):** 15.026 Zeichen Text, Karte ca. 10.100 px hoch. 19 leere Blöcke (`<p>&nbsp;</p>`, `<div>&nbsp;</div>`) belegten ca. **717 px**; 99 bedeutungslose `<span>`-Wrapper; 6 Absätze mit aneinandergeklebten Span-Zeilen ("waterworksRoad, rail…"); 19 Stellen `<strong>Titel</strong>Text`; 3 Tracking-Pixel (2×2 px); `<center>` wurde bisher übernommen. Dieselben leeren Blöcke fanden sich bei Mod 15 (18) und 16 (22).

**Umsetzung:**
- **Sanitizer (`html-description.ts`):** Zwischen Spans ohne Leerzeichen wird ein Trenner eingefügt; danach werden alle Spans entfernt (sie tragen nach dem Attribut-Strip keine Information). Leere Blöcke mit nur Whitespace/`&nbsp;`/`<br>` werden in bis zu vier Durchläufen entfernt (verschachtelt); Elemente mit Bildern bleiben. Fehlendes Leerzeichen nach `</strong>` wird nur vor Buchstaben/Zahlen ergänzt.
- **Links ausgerichtet:** `<center>` ist nicht mehr in der Whitelist (Text bleibt erhalten); die CSS-Regel `.mod-description center` ist entfernt. Der Hinweis "Launcher-Integration geplant" ist nicht mehr zentriert.
- **Bild-Artefakte (`mod-description.tsx`):** Nach dem Laden werden Bilder mit ≤ 2 px natürlicher Größe sowie kaputte Bilder entfernt, inklusive leer zurückbleibender Links. Lazy-Bilder werden beim Laden geprüft.
- **Nicht geändert (geprüft):** 80ch-Fliesstext-Mass und `--shell-max` sind Lesemasse bzw. Architektur; das Bild-Maximum (30 rem) und eine mögliche Zusammenklapp-Funktion bleiben offene Produktentscheidungen aus A3.

**Verifikation (Live-DOM 13423):** Spans 99 → 0, leere Blöcke 19 → 0, aneinandergeklebte Strong-Titel 19 → 0, zentrierte Elemente → 0. Contract §3.6 ergänzt.

**Qualifikation:** Typecheck/Build grün, **121/121 Tests** (5 neue Normalisierungs-Tests), 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-062 - 2026-12-08 - Beschreibung: 1000-px-Lesespalte zentriert, Einklappen, konsistente Panel-Hierarchie (Owner)

**Owner-Vorgaben:** "Setze die maximale breite von beschreibung auf 1000px", "Zusätzlich Beschreibungsposition zentriert. Textausrichtung zu links" und die Freigabe des Konsistenz-Pakets.

**Umsetzung:**
- **Lesespalte:** neues Token `--reading-measure: 1000px`. `.reading-measure` ist `width:100%; max-width:1000px; margin-inline:auto`; die Beschreibung (inkl. Überschrift und Quellen-Fussnote) sitzt darin. Text bleibt explizit `text-align:left`. Messung bei 1920: Karte 1192 px, Lesespalte 1000 px, links/rechts je 72 px Innenabstand - mittig, nicht gestreckt.
- **Einklappen:** neues Token `--desc-clamp: 2400px`. `.mod-description-clamp` begrenzt die Höhe; `ModDescription` misst `scrollHeight` gegen `clientHeight`, blendet einen Verlauf ein und bietet "Mehr anzeigen"/"Weniger anzeigen" (`aria-expanded`, `aria-controls`). Auf 13423: eingeklappt 2400 von 8390 px; aufklappen zeigt 8390 px, zuklappen wieder 2400 px.
- **Titel-Hierarchie:** Lesefläche 16 px (`Über diesen Mod`, Tabellen-Inhalte), Metadaten-Panels 14 px, Analyse-Mikrolabels 11 px uppercase. Panel-Padding: Lesefläche 24 px, Metadaten-Panels 16 px (bewusste Rollen, dokumentiert).
- **Bilder in Beschreibungen:** max. Höhe 20 rem statt 30 rem; Vollbild weiterhin über die Lightbox/Galerie.

**Nicht geändert:** Inhalte, Sanitizer-Whitelist, Datenmodell. Das 1000-px-Mass ersetzt die 80ch-Regel aus D-058.

**Qualifikation:** Typecheck/Build gruen, 121/121 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Live geprüft: zentrierte 1000-px-Spalte, Clamp/Toggle, Bildhöhe 320 px, Text linksbündig, kein Overflow.

## D-063 - 2026-12-08 - Bilder in Beschreibungen zentriert (Owner)

**Owner-Vorgabe:** "Centrire die bilder".

**Umsetzung:** `.mod-description img` nutzt `margin: 12px auto` statt `12px 0`; Block-Bilder sitzen damit horizontal mittig in der 1000-px-Lesespalte. Inline-Icons (`data-icon="true"`) behalten ihr `margin: 0 2px` und bleiben im Textfluss.

**Verifikation:** 1920 px, Lesespalte 1000 px, erstes Bild 614 px breit → links/rechts je 193 px Abstand, kein Overflow. Typecheck, 121/121 Tests, 50/50 Routen, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-064 - 2026-12-08 - Beschreibungsbilder schweben rechts, Text umfliesst sie (Owner)

**Owner-Vorgabe:** "hmm doch Text left foto recht in einer linie" - nach Rueckfrage gewaehlt: "Bild schwebt rechts, Text umfließt es".

**Umsetzung:** `.mod-description img` nutzt `float: right`, `max-width: min(50%, 30rem)`, `max-height: 20rem`, `margin: 4px 0 12px 16px`. Inline-Icons (`data-icon="true"`) bleiben ungefloated im Textfluss (`margin: 0 2px`). Unter 640 px wird nicht gefloatet: Bild volle Breite, zentriert.

**Verifikation:** 1280 px - Lesespalte 822 px, Bild 411 px, rechter Abstand 0; 1920 px - Spalte 1000 px, Bild 480 px. Kein Overflow, kein Umbruch durch das Float. Typecheck, 121/121 Tests, 50/50 Routen, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-065 - 2026-12-08 - Mod-Detail: 1124-px-Gesamtbreite, 800 px Content, 300 px Sidebar (Owner-Referenz)

**Owner-Vorgabe:** Referenzbild der Mod-Detail-Seite mit den Annotationen "800 px (Content)", "24 px", "300 px (Sidebar)" und "Gesamtbreite: max. 1124 px"; Text links, Bild rechts in einer Linie.

**Umsetzung:**
- Neues Token `--shell-max-detail: 1124px`; der Mod-Detail-Inhalt (`layout-stack`) ist darauf zentriert. NavBar/Footer bleiben in der breiten Shell.
- Neues Token `--sidebar-detail: 300px`; `.layout-body.mod-detail-layout` nutzt ab xl `minmax(0, 1fr) 300px` bei 24 px Gap, darunter eine Spalte.
- Ergebnis bei 1280 und 1920 px gemessen: Gesamt 1124, Content 800, Gap 24, Sidebar 300, Beschreibung 750 (800 minus 2x24 Padding und Rahmen), kein Overflow.

**Nicht geändert:** globale Shell (1600/1280), Katalog- und Projektseiten, Sanitizer, Inhalte. Die Lesespalte bleibt als Token bei 1000 px, wird in der 800-px-Content-Spalte aber ohnehin unterschritten.

**Qualifikation:** Typecheck/Build gruen, 121/121 Tests, 50/50 Produktionsrouten, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-066 - 2026-12-08 - Raw-Content-Standard am Beispiel Alegacy SteamWorks 2.0 (Owner)

**Owner-Vorgabe:** "benutze den beispiel von Alegacy SteamWorks 2.0 Content Bereich und erstelle ein standard layout für raw implementirung".

**Referenz:** Mod 13423 ("Alegacy SteamWorks 2.0", DreadMob) - 61.528 Zeichen Roh-HTML; nach der Bereinigung 32 Wrapper-`div`, 53 `p`, 115 `strong`, 43 `br`, 20 `a`, 9 `img`, 3 `ul` mit 9 `li`, 1 `code`. Die dekorierten WordPress-Container tragen keine eigene Gestaltung mehr.

**Umsetzung (`globals.css`, Abschnitt `.mod-description`):**
- **Wrapper transparent:** `div`/`section`/`article`/`header`/`footer` haben 0 Margin, leere Wrapper sind ausgeblendet; reiner Text in kindlosen `div`s erhält 12 px Absatzluft.
- **Inline-Semantik vollständig:** `em`/`i`/`cite`/`dfn` kursiv, `u`/`ins` unterstrichen, `s`/`strike`/`del` gedämpft durchgestrichen, `abbr` gepunktet, `sub`/`sup` ohne Zeilenversatz, `kbd`/`samp`/`var` in Mono, `kbd` als Chip, `time` mit Tabellenziffern.
- **Medien und Tabellen:** `figure img` ohne Float und zentriert, `caption` linksbündig 11 px, Zellpadding 8 px, `hr` 24 px, `details` 8/16 px.
- **Raster:** Listen-Einzug 24 px (vorher 22), alle Abstände weiterhin Vielfache von 2 px.

**Contract:** neuer Abschnitt §3.7 "Raw-Content-Standard" mit der verbindlichen Element-zu-Regel-Tabelle für alle `ALLOWED_TAGS`.

**Verifikation:** Beschreibungshöhe auf 13423 bei 1280 px unverändert 7379 px (keine unbeabsichtigte Streckung), Lesespalte 750 px in der 800-px-Content-Spalte, Bilder schweben rechts (375 px). Typecheck/Build gruen, 121/121 Tests, 50/50 Routen, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-067 - 2026-12-09 - Zoom-Hinweis auf Beschreibungsbildern (Owner)

**Owner-Vorgabe:** "Die bilder sollten eine icon zu vergrößern bekommen".

**Umsetzung:**
- **Markup im Sanitizer (`html-description.ts`):** Nach der Normalisierung wird jedes Block-Bild in `<span class="mod-image-frame">…<span class="mod-image-zoom" aria-hidden="true"></span></span>` gefasst. Community-Icons (`data-icon="true"`) bleiben inline und unverpackt.
- **Warum im Sanitizer:** DOM-Mutationen im `dangerouslySetInnerHTML`-Container überleben React-Re-Renders nicht (belegt: manuell eingefügter Rahmen war nach dem Aufklappen verschwunden, das `img`-Knotenobjekt war ersetzt). Der Rahmen muss Teil des HTML-Strings sein.
- **CSS (`globals.css`):** Der Rahmen trägt den Float (`max-width: min(50%, 30rem)`, 4/12/16-px-Ränder), das Bild füllt ihn. Das Zoom-Icon sitzt 8 px von rechts/unten, ist 28 px groß, halbtransparent auf `--surface` und zeichnet eine Lupe mit Plus per CSS-Maske (kein Icon-Font, kein Fremd-SVG im Markup). In `figure` steht der Rahmen zentriert ohne Float; unter 640 px volle Breite.
- **Aufräumen (`mod-description.tsx`):** Der bestehende Prune-Schritt entfernt bei Tracking-Pixeln und kaputten Bildern auch den leeren Rahmen.
- **Klickverhalten unverändert:** Das Bild öffnet die In-Page-Lightbox; der Hinweis ist dekorativ (`aria-hidden`, `pointer-events: none`).

**Verifikation (13423, 1280/1920 px):** 9 Rahmen und 9 Icons, Rahmen 375 px, Icon 28 px, kein Overflow, Beschreibungshöhe unverändert 7379 px; Bild-Knoten bleiben nach dem Aufklappen erhalten. Typecheck/Build gruen, 121/121 Tests (3 Bild-Erwartungen angepasst), 50/50 Routen, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-068 - 2026-12-09 - "Erfahrung teilen" als rechtes Seitenpanel (Owner)

**Owner-Vorgabe:** "Erfahrung teilen sollte ein modal sein neben kommentaren, das könnten wir als ein Seitenpanel darstellen".

**Umsetzung:**
- **Modal-Primitive (`interactive.tsx`):** neuer `side`-Modus. Statt zentriertem Dialog erscheint das Panel rechtsbuendig, volle Hoehe, `max-w-md` (448 px), linke Kante und 24 px Padding. Fokus-Falle, Escape, Scroll-Lock und Fokus-Rueckgabe bleiben identisch. `ToggleChip` hat jetzt `type="button"`, damit Chips in Formularen nichts absenden.
- **Neues Panel (`ui/domain/experience-share-panel.tsx`):** Trigger `ExperienceShareButton` + Formular mit Aspekt-Chips (Fun, Balance, Performance, Mehrspieler, Kompatibilitaet), Einordnung (Positive Erfahrung/Trade-off), Textfeld (20-800 Zeichen) und Validierung. Die Demo speichert lokal (`experience-entries-v1`) und zeigt einen Danke-Zustand; nichts wird an einen Server geschickt.
- **Platzierung:** eine Trigger direkt neben der Kennzahl "Kommentare" in der Statistikleiste, eine im Player-Choice-Panel der Sidebar (ersetzt den Link auf `/player-choice`). Im Panel steht der Bezug: ModDB-Kommentare und getrennte Bismut-Erfahrungen.
- **Nicht geaendert:** ModDB-Kommentare werden weiterhin nur als Anzahl gezeigt (keine API fuer Inhalte), Player-Choice-Seite bleibt bestehen.

**Verifikation (13423, 1280 px):** Panel 448 x 868 px rechts, Fokus im Dialog, `body`-Scroll gesperrt, Speichern legt den Eintrag lokal ab, Escape schliesst und gibt den Fokus zurueck. Typecheck/Build gruen, 121/121 Tests, 50/50 Routen, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-069 - 2026-12-09 - Mod-Detail nach verbindlicher Owner-Referenz (1920x1080)

**Owner-Vorgabe:** "Das ist dein verbindliches Layout ... halte es auf 1920x1080p". Die Referenz zeigt Kopfkarte mit integrierter Kennzahlenzeile, sechs Tabs (Uebersicht, Versionen, Galerie, Community, Intelligence, Abhaengigkeiten), Community-Chips, Galerie-Vorschau, "Auf einen Blick", Beschreibung, Community-Feedback und eine fuenfzonige Sidebar.

**Umsetzung:**
- **Breiten:** `--shell-max-detail` 1600 px (volle breite Shell), Sidebar `min(30rem, 32%)`. Bei 1920 gemessen: Inhalt 1032 px, Sidebar 480 px, Gap 24 px, kein Overflow.
- **Kopfkarte (`ModShowPanel`):** Titel, Autorenzeile, Kurzbeschreibung, Tags, gestapelte Aktionen (Download, Install in Bismut) und eine Kennzahlenzeile mit Icons am Kartenboden (Downloads, Follows, Bewertung, Kommentare, Empfehlungen). Die separate Statistik-Karte entfaellt.
- **Tabs:** neue Reihenfolge und Namen; alte URLs bleiben ueber Aliase gueltig (`description` -> `overview`, `player-choice` -> `community`, `releases`, `quality`). Auf dem Community-Tab stehen die Chips "Bewertungen (0)" und "Diskussion (n)" (letzterer verlinkt die ModDB-Seite).
- **Uebersicht:** Galerie-Vorschau als Karussell mit Zaehler, Pfeilen und Thumbnail-Leiste (Lightbox bleibt), "Auf einen Blick" mit vier ModDB-Tags und Icon-Zuordnung, Beschreibung, Community-Feedback-Karte.
- **Sidebar:** Kompatibilitaet (inkl. Abhaengigkeiten-Zeile), Player Choice mit Sterne-Platzhalter und "Bewertung schreiben" (bestehendes Seitenpanel), Mod Intelligence, Autoren mit Initialen-Avataren, Details (Release, Medien, Zuletzt aktualisiert, Lizenz, Quelle/Links). Das separate Links-Panel entfaellt.
- **Ehrliche Platzhalter statt erfundener Zahlen:** Die ModDB-API liefert keine Bewertung, keine Empfehlungen und keine Aspektwerte. Statt "4,6 / 5", "+284 Empfehlungen" oder "92 %" stehen "Unbewertet", "Keine Daten" und "0 Bewertungen"; die Flaeche bleibt fuer echte Daten sichtbar.

**Verifikation:** Typecheck/Build gruen, 121/121 Tests, 50/50 Routen, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Messung bei 1920: Kopfkarte 1536 px, Content 1032, Sidebar 480, Gap 24, Tabs korrekt, kein horizontaler Overflow.

## D-070 - 2026-12-10 - Feedback nach oben, Beschreibung gekuerzt, 1920x1080 geprueft (Owner)

**Owner-Vorgabe:** "Backe Community feedback in den linken Spalte als neues Feedback. Kuerze die Beschreibung. Stelle sicher dass die Seite auf 1920x1080 alle wichtigen Elemente anzeigt."

**Umsetzung:**
- **Feedback zuerst:** Die Karte steht jetzt direkt unter den Tabs in der linken Spalte (vor Galerie, "Auf einen Blick" und Beschreibung) und heisst "Neuestes Feedback". Sie bleibt ein ehrlicher Leerzustand mit CTA "Bewertung schreiben".
- **Kurze Beschreibung:** `--desc-clamp` von 2400 px auf **480 px**. Auf 13423 sind das 480 von 6388 px; "Mehr anzeigen" oeffnet die volle Beschreibung weiterhin.
- **Kompaktere Galerie:** Hauptbild auf 21:9 und max. 18 rem Hoehe begrenzt (statt freiem 16:9).
- **Dichterer Rhythmus:** `.layout-stack-detail` nutzt 16 px statt 24 px zwischen Kopfkarte, Tabs und Inhalt.

**Messung bei 1920x1080 (13423):** Kopfkarte endet 466, Tabs 533. Im ersten Screen voll sichtbar: Neuestes Feedback (549-719), Kompatibilitaet (549-715), Player Choice (731-918), Mod Intelligence (934-1066). Angeschnitten: Galerie (731-1190). Darunter (Scroll): Auf einen Blick, Beschreibung, Autoren (ab 1082), Details (ab 1226). Kein horizontaler Overflow.

**Grenze der Referenz:** Die Owner-Referenz selbst ist bei 1200 px Breite 1250 px hoch; alle fuenf Sidebar-Panels und die volle linke Spalte passen bei 1080 px Hoehe nicht ohne massive Verluste zusammen in den ersten Screen. Die Verdichtung bringt die Kernbereiche in Sicht, der Rest bleibt normal scrollbar.

**Qualifikation:** Typecheck/Build gruen, 121/121 Tests, 50/50 Routen, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS.

## D-071 - 2026-12-10 - PT-BMD-008: Single-Screen Project Overview V3

**Owner-Vorgabe:** PT-BMD-008 (UX_REFINEMENT, Mod-Detail, Ziel 1920x1080, Single Screen First) als verbindliches Layout.

**Umsetzung:**
- **Layout Contract:** 1124 px gesamt (800 Content + 24 Gap + 300 Sidebar), Abschnittsgap 16 px. Vertikales Budget (Shell 56, Breadcrumb 32, Header 160, Tabs 44, Galerie 300, Kurzbeschreibung 100, Community 180, Abstaende 96 = max. 968) ist im Contract dokumentiert.
- **Project Header:** kompakter Kopf mit Logo, Titel + Autor in einer Zeile, dreizeilig gekappter Kurzbeschreibung, platzsparenden Tags (max. 5 + Sammelbadge), gestapelten Download-Aktionen und einzeiliger Inline-Statistik (Downloads, Follows, Bewertung, Kommentare, +1-Empfehlungen). Keine Erklarungstexte.
- **Tabs:** Uebersicht, Versionen, Galerie, Community, Intelligence, Abhaengigkeiten; alte URLs bleiben Aliase. Auf Community die Chips Bewertungen (0) und Diskussion (n).
- **Content:** Galerie-Karussell mit Zaehler und Thumbnails, Kurzbeschreibung mit Disclosure (96 px, "Vollstaendige Beschreibung anzeigen"), Community-Bereich mit Bewertungsuebersicht (Positiv/Trade-off, kein Sterne-System) und Diskussionsblock nebeneinander.
- **Decision Sidebar:** Kompatibilitaet & Abhaengigkeiten (Versionen und Abhaengigkeiten als Disclosure), Player Choice (Erfahrungsaspekte + Bewertungsaktion), Mod Intelligence, Projektinformationen/Autoren/Quellen als ein kompakter Accordion-Bereich.
- **Wiederverwendbar:** neues `Disclosure`-Primitive in `ui/primitives.tsx`, `ModGalleryPreview` in `ui/domain/mod-gallery-preview.tsx`, Beschreibungs-Disclosure erweitert (`footer` nur im geoeffneten Zustand).
- **Ehrliche Datenlage:** Die ModDB-API liefert keine Bewertung, Empfehlungen oder Aspektwerte. Es stehen "Unbewertet", "Keine Daten", "0 Bewertungen" statt erfundener Zahlen.

**Qualification (`tools/qualify-overview.mjs`, drei Mods: 13423 mit Galerie, 42 ohne Galerie, 16 langer Name):**

| Viewport | Mod | X-Overflow | Entscheidungsbereich bis | Vertikaler Overflow |
|---|---|---:|---:|---:|
| 1920x1080 CSS | 13423 | 0 | 1069 px | 0 px |
| 1920x1080 CSS | 42 | 0 | 1062 px | 0 px |
| 1920x1080 CSS | 16 | 0 | 1069 px | 0 px |
| 1920x950 (Browserleisten ca. 130 px) | 13423 | 0 | 1069 px | 119 px |
| 1280x720 | 13423 | 0 | 1069 px | 349 px |
| 390x844 mobil | 13423 | 0 | 2077 px | 1233 px |

Beschreibung oeffnen/schliessen: 96 -> 7180 -> 96 px (13423); 96 -> 118 -> 96 (42); 96 -> 9115 -> 96 (16). Auf 1920x1080 passt der komplette Entscheidungsbereich in den ersten Screen; mit realen Browserleisten, bei 1280x720 und mobil ist natuerliches Scrollen noetig (wie im Contract erlaubt). Die Browserleisten-Hoehe ist eine Annahme (130 px), da sie von Browser und Zoom abhaengt.

**Regression:** Typecheck/Build gruen, 121/121 Tests, 50/50 Routen, 230 Screenshots/0 Findings, 17/17 Interaktionen, Keyboard PASS. Vorher/Nachher-Screenshots liegen unter `evidence/screenshots/pt-bmd-008-*` (gitignored).

**Status: STOP FOR OWNER REVIEW.**

## D-072 - 2026-12-15 - Mod-Vorschau-Bilder wieder sichtbar (Owner-Befund)

**Befund (live, `moddb.bismutsystem.com/mods`):** Mod-Karten zeigen keine Vorschaubilder. Ursachen, beide belegt: (1) `next/image` wurde mit relativer `/media/…`-URL des lokalen Proxys gefüttert – der Next-Optimizer antwortet darauf mit HTTP 400; (2) der `/media/[key]`-Proxy selbst antwortete auf Vercel mit 502, weil das Schreiben des Datei-Caches auf dem readonly/serverlosen Dateisystem fehlschlug und die ganze Auslieferung verwarf.

**Entscheidung:** Karten, Detail-Kopf und Galerien laden die Proxy-Bilder als Plain-`<img>` (lazy/async) statt verschachteltem Optimizer; das Proxy-Prinzip (D-054, lokaler Cache, kein Direkt-Hotlink im Browser) bleibt. Der Cache-Write ist best-effort: Ein Schreibfehler liefert das Bild trotzdem aus, nur der Datei-Cache bleibt kalt. Regressionstest `tests/media-cache.test.ts` erzwingt einen nicht beschreibbaren Cache-Pfad.

**Reversibilität:** Hoch – Rückkehr zu `next/image` mit Original-URL (Remote-Patterns sind konfiguriert) wäre eine Zeilenänderung je Komponente.

## D-073 - 2026-12-15 - Server-Mods pro Server-Anforderung gruppiert, Kollektions-Einstieg (Owner)

**Owner-Vorgabe:** „Server Mods hier sollten wir Kollektionen direkt machen, Mods per Server“ – präzisiert zu: Server-Mods nach Server/Voraussetzung gruppiert anzeigen, mit direktem Einstieg in passende Kollektionen.

**Entscheidung:** Die Server-Ansichten (`/mods?side=server` und `side=installable`) gruppieren die aktuelle Seite nach dem offiziellen ModDB-`side`-Feld: „Nur auf dem Server“ → „Server + Client“ (both/universal) → „Ohne Angabe zur Seite“, mit Zähler je Gruppe und Hinweistext. Ein Einstiegs-Panel „Server-Mods als Kollektion führen“ verlinkt direkt auf `/collections`. Gruppierung ist reine Funktion `groupModsByServerRequirement` in `services/mod-quality.ts` (kein neuer Endpunkt, keine erfundenen Server-Namen). Spieler-/Alle-Ansichten und die Paginierung bleiben unverändert.

**Reversibilität:** Hoch – Gruppierung ist eine reine Render-Ebene über denselben Daten.

## D-074 - 2026-12-15 - UI-Skalierung genormt: `text-3xs`-Stufe + semantische Statusfarben

**Befund:** Die Skalierung war nicht genormt: drei Stellen nutzten harte Schriftgrößen (`text-[10px]`, `text-[11px]`, `text-[0.625rem]` – offener Punkt §4.3 im Style Contract), Statusfarben liefen als `bg-[var(--…-soft)]`/`text-[var(--…)]` an der Tailwind-Semantik vorbei, und Shell/Katalog mischten feste Tailwind-Zahlen mit dichteabhängigen Tokens.

**Entscheidung:** Neue kleinste Typo-Stufe `--text-3xs` (10 px, `text-fluid-3xs`) für Mikro-Badges/Zähler; `11px` wird zu `text-fluid-2xs`. `*-soft`-Statusfarben sind jetzt semantische Tailwind-Farben (`bg-warning-soft`, `text-danger` …) statt Arbitrary-`var()`. Header, Kartenkopf, Filter und Server-Panel nutzen Token-Abstände (`gap-inline/component`, `py-row-*`, `px-pad-sm`, `p-pad-md`) statt fester Zahlen, damit die Dichte-Einstellung überall greift. Eyebrow-`tracking-[0.12em]` bleibt (Contract-Vorgabe).

**Reversibilität:** Hoch – rein klassennamenbasiert, keine Werte geändert ausser den dokumentierten 10/12-px-Angleichungen in der Shell.

## D-075 - 2026-12-15 - Breakpoint-/Skalierungs-Normierung (MODDB-BP-FIX)

**Befund (Audit MODDB-BP, gemessen 320–2560 px):** Katalog-Karten oszillierten per `auto-fill,minmax(300px,1fr)` zwischen 300 und 608 px; Bereichs-Sidebar hatten je Seite andere Breite (228/252/272/320/352/416 px) und Schwelle (`lg` vs. `xl`); Mod-Detail schaltete erst bei 1280 px Viewport zweispaltig, obwohl der 1124-px-Wrapper ab 1188 px passt; Display-Clamps sättigten je Stufe bei anderen Viewportbreiten (914/1091/1120 px); Breakpoints waren undokumentierte Tailwind-Defaults.

**Entscheidung:**
- **Katalog-Raster:** Container-Queries (`.catalog-scope` + `.catalog-grid-4/-8` in `globals.css`) mit Spaltenstufen 480/832/1184 px (4er) bzw. 340er-Schritten (8er). Zielkorridor ~280–380 px; in den mathematisch unvermeidlichen Totzonen (Container 381–479 / 777–831) begrenzte Abweichung (max. 479 px einspaltig, min. 232 px zweispaltig an der Stufe) — explizit dokumentiert statt 300–608-px-Schaukel.
- **Sidebar-Standard:** `--sidebar-width: 272px`, Schwelle `xl` (1280 px) für Live-Katalog, Katalog-View, Shell-Unternavigation, Home und How-it-works. Detail-Sidebar bleibt 300 px.
- **Mod-Detail:** Umschaltung per Container-Query am 1124-px-Wrapper (`.layout-stack-detail` als Container) — exakt bei 1188 px Viewport.
- **Typografie:** Display-Clamps (2xl–4xl, balanced + comfortable) auf gemeinsames Fenster 320–1200 px harmonisiert (Minimum bei 320, Maximum bei 1200). Min/Max je Stufe unverändert; das wachsende 4xl/2xl-Verhältnis (1,43→1,68) ist damit bewusste Fluid-Hierarchie. **Kleintext (2xs–sm) bleibt bewusst in allen Dichten fix** (Kontrolle der Meta-Ebene; Dichte steuert Abstände und Basis+).

**Reversibilität:** Hoch – Stufen sind Zahlen in `globals.css`/`tokens.css`; Raster-Klassen sind eine Stelle je Katalog.

**Qualifikation:** siehe Commit zu MODDB-BP-FIX (Browser-Matrix 320–2560 px, Vorher/Nachher in `evidence/breakpoint-audit.json` + `evidence/screenshots/bpfix-*`).

## D-076 - 2026-12-15 - Katalog-Sidebar-Schwelle 2xl + Kompakt-Raster max. 6 Spalten

**Befund (Nachmessung 8er/Liste/Totzonen):** Die 4er-Ansicht fiel bei 1280 px von 4 auf 3 Spalten (Container schrumpft durch die einsetzende Sidebar von 1215 auf 928 px), die Kompakt-Ansicht von 6 auf 5. Listenansicht ist per Definition volle Containerbreite (288–1248 px, kein Defekt). 2xl/3xl/4xl sättigen nach D-075 alle bei 1200 px (gemessen 30,0/37,6/50,4 px).

**Entscheidung:** Die Filter-Sidebar der beiden Kataloge (Live-Katalog + Katalog-View) setzt erst ab `2xl` (1536 px) ein — dann ist der Container mit Sidebar 1248 px, die Spaltenzahl fällt nie. Bereichs-Navigation (Shell, Home, How-it-works) bleibt bei `xl`; Breiten-Token `--sidebar-width` unverändert. Die kompakte Ansicht (`?view=8`, jetzt „Kompakt“ beschriftet) endet bei 6 Spalten; 7er/8er-Schritte entfallen, weil die Shell-Kappe mit Sidebar nur 1248 px zulässt (8 Spalten = 142 px Karten, unlesbar).

**Reversibilität:** Hoch – drei Klassenstellen je Katalog plus zwei Container-Stufen.

## D-077 - 2026-12-15 - Eine Sidebar-Schwelle fuer alle Bereichsseiten (2xl)

**Befund:** Nach D-076 gab es zwei Sidebar-Schwellen (Bereichs-Navigation `xl`, Kataloge `2xl`) — B wörtlich („eine Schwelle“) damit nicht erfüllt, nur dokumentiert.

**Entscheidung:** Alle Bereichs-Sidebar auf die eine Schwelle `2xl` (1536 px) vereinheitlicht: SectionShell-Unternavigation, Home, How-it-works und das generische `.layout-body` folgen jetzt den Katalogen. Inhalt-Raster (`xl:grid-cols-4` u. ä.) sind keine Sidebar und bleiben. Die Mod-Detail-Sidebar schaltet weiter per Container-Query (Aufgabe C), die Kataloge nie fallen Spalten. Preis: Zwischen 1280 und 1535 px stapeln die Bereichsseiten ihre Sidebar unter den Inhalt — bei Shell-Kappen 1280/1600 vertretbar und konsistent.

**Reversibilität:** Hoch – Schwellen sind Klassenwechsel an fuenf Stellen.

## D-078 - 2026-12-15 - Gestapelte Filterleiste kompakt (Owner-Befund 1143×640)

**Befund (Owner-Screenshot + Messung):** Bei 1143×640 war die gestapelte Katalog-Filterleiste 440 px hoch und 1079 px breit; die erste Mod-Karte begann bei 687 px — im Viewport keine Mod sichtbar. Die Pills spannten die volle Breite.

**Entscheidung:** Die Filterkarte wird ab 880 px Container-/Viewportbreite zweispaltig im Innenlayout (Suche über beide Spalten, max. 2xl breit; Bereich und Sortierung nebeneinander, Hinweis-Text und Ansicht in der zweiten Zeile), in der 2xl-Sidebar wieder einspaltig. Analog die Katalog-View-Filtergruppen (zweispaltig gestapelt). Mobile (<880 px) bleibt einspaltig unverändert.

**Reversibilität:** Hoch – reine Klassen am Filter-Container.

## D-079 - 2026-12-15 - Gestapelte Filterleiste noch kompakter (einzeilige Pills)

**Befund (Owner-Screenshot nach D-078):** 321 px Leistenhöhe bei 1143 px war noch zu hoch; Bereich-Pills zweizeilig 2×2, Labels über den Controls.

**Entscheidung:** Im gestapelten Bereich (880–1535 px) einzeilige Werkzeugleiste: Suche oben, Bereich als eine Pill-Reihe (Label inline links, Pills einzeilig Label·Zahl, Hinweis darunter einzeilig), Sortierung und Ansicht in einer Zeile (Labels inline), Info-Zeile als letzte, einzeilige Text+Link-Zeile. Ab 2xl (Sidebar) alle Layouts per `2xl:`-Reset wieder einspaltig wie bisher.

**Reversibilität:** Hoch – Klassen an den Filtergruppen.

## D-080 - 2026-12-15 - Hinweis-Texte in gestapelter Filterleiste entfernt

**Owner-Vorgabe:** „Weg mit den Texten“ (Preview-Annotation auf die fünf `<p>` der Filterleiste).

**Entscheidung:** In der gestapelten Ansicht (880–1535 px) sind die Gruppen-Labels (Bereich/Sortierung/Ansicht) nur noch `sr-only` (bleiben per `aria-labelledby` für Screenreader erhalten), die beiden Hinweiszeilen (side-Feld-Erklärung, Read-only-Notiz) sind ausgeblendet. Sidebar (ab 2xl) und Mobile (<880 px) zeigen alle Texte wie bisher (`2xl:not-sr-only`/`2xl:block`).

**Reversibilität:** Hoch – Sichtbarkeitsklassen an fünf `<p>`.

## D-081 · 2026-12-15 · Entdecken mit wenig Begleittext

Die öffentliche Oberfläche nutzt kühlere Mineralflächen und Malachit für Aktionen.
Eine eigene Pixelgrafik trägt die Startseitensuche. Ihre Kontrastfarben bleiben in
beiden Themes gleich. Die Grafik enthält keine Mod-Inhalte. Projektbilder kommen
weiterhin unbeschnitten über /media. Kompakte Karten zeigen Bild, Titel, Autor,
Downloads und Aktualisierung. Raster und Liste ergänzen Beschreibung und Qualität.
Die Filter behalten zugängliche Namen und größere mobile Trefferflächen.

## D-082 · 2026-12-15 · Player Choice auf der Startseite

Player Choice steht mit einem direkten Einstieg und der Modsuche im Titelbild.
Die drei Live-Listen und die Ranglisten teilen sich einen umschaltbaren Bereich.
Sie bleiben von Spielerbewertungen getrennt. Es werden keine Stimmen simuliert.
Nur die Startseite nutzt ab 1024 px eine kompakte Fußzeile und passt Bildhöhen
und Abstände fließend an die Fensterhöhe an. Inhalte dürfen bei Platzmangel
weiter wachsen. Zielgrößen sind 1280 × 720 und 1920 × 1080 in allen Dichten.

## D-083 – 2026-12-15 – Globaler Katalog und Server-Mods, Phase 1

`/mods` zeigt alle Einträge. Client, Universal (both/universal) und Server
filtern ausschließlich nach der offiziellen Installationsseite. Unbekannte
Seiten bleiben in „Alle“. Alte Links mit side=player oder side=installable
behalten ihre Bedeutung. Die Standardwerte der Service-API bleiben erhalten.

`/server-mods` zeigt unter „Entdecken“ reine Server-Mods sowie Universal-Mods
mit dem exakten Tag Server-Specific (Großschreibung und Randabstände egal).
„Serverspezifisch“ berücksichtigt alle Seiten mit diesem Tag, einschließlich
separat gruppierter Client-Erweiterungen. „Alle kompatiblen“ umfasst Server
und Universal laut Metadaten und ist keine Prüfung einer Spielversion.
D-055 gilt weiterhin für die Installationsseite. D-073 gruppiert je Seite.
Beschreibungen verändern die Auswahl nicht.

Die Zähler verwenden denselben normalisierten Suchbestand wie die Treffer,
vor Bereichsfilter und Seitenteilung. Browserabgleich mit der Live-API über
`node tools/qualify-catalog-scopes.mjs http://127.0.0.1:20020`.

## D-084 – 2026-12-15 – Server-Kategorien, Phase 2

Neun optionale Themen ergänzen ausschließlich /server-mods. Pro Thema gilt
ModDB-Tag vor Titel vor Kurzbeschreibung. Exakte Tags sind Quellenangaben,
keine Prüfung durch Bismut. Texttreffer sind unbestätigte Vorschläge. Die
Karte nennt die Fundstelle. Ohne Treffer bleibt die Mod unter Alle sichtbar.
Server-Specific allein belegt weder Administration noch die Zugehörigkeit zu
einem bestimmten Server. D-083 und die offizielle Installationsseite bleiben
unverändert. Kein Schreibzugriff, kein zusätzlicher Abruf, kein KI-Dienst.

Ein Thema pro URL (category), mehrere Themen pro Mod. Themen zählen innerhalb
des Bereichs, Bereiche innerhalb des gewählten Themas, jeweils nach der Suche
und vor der Paginierung. Die Summe der Themen ist daher keine Gesamtzahl.
Die deutsch- und englischsprachigen Regeln sind konservativ und unvollständig.
Weitere Begriffe nur mit Gegenbeispielen in tests/server-categories.test.ts.

## D-085 – 2026-12-15 – Getrennte Kataloge für Spieler, Server und Server-Projekte

Variante C ersetzt die überlappenden öffentlichen Einstiege aus D-083.
Der exakte ModDB-Tag Server-Specific hat Vorrang auf allen Installationsseiten
(/server-projects). Übrige reine Server-Mods landen in /server-mods, alle
anderen einschließlich unbekannter Seiten in /mods und der Mod-Auswahl
der Startseite. Die Zuordnung belegt weder einen Betreiber noch einen
Entwicklungsstatus. Keine Zuordnung anhand von Namen oder Beschreibung.
Modpack-Ansichten und direkte Projektlinks bleiben eigenständig.

Suche wird vor der Aufteilung angewendet. Suchbereiche zeigen Gesamtzahlen
vor Seiten- und Themenfiltern. Der Wechsel erhält Suche, Sortierung und
Darstellung. Server-Projekte gruppieren nach Installationsseite. Das bisherige
Thema Server-Specific ist jetzt ein eigener Bereich, acht weitere Themen
aus D-084 bleiben verfügbar.

Alte /mods-Links mit side=server oder installable gehen zu /server-mods.
filter=specific und category=content dort führen zu /server-projects.
player und all führen zum Spielerkatalog. discover, compatible und server-only
öffnen allgemeine Server-Mods. Die überlappende Kompatibilitätsansicht entfällt.

## D-086 – 2026-12-15 – Unbestätigte Projektgruppen

Nur der Server-Specific-Bestand aus D-085 liefert Kandidaten. Auf der ersten
ungefilterten Seite erscheinen zusätzlich Projektvorschläge, ab zwei Mods.
Die Detailroute /server-projects/[slug] wird aus derselben Live-Liste abgeleitet.
Einzelmods, Filter und Paginierung bleiben unabhängig. Kein Betreiberstatus,
keine bestätigte Kollektion, kein Persistieren von Zuordnungen.

Für den Einstieg dienen sechs öffentlich beobachtete Namen und Kürzel als
Suchmuster. Neue mehrteilige Namen und Akronyme können aus ausdrücklichen
Servernennungen entstehen. Titel, Kurzbeschreibung und ModDB-Alias liefern
Namenshinweise. Ein Präfix ohne Namensfund braucht denselben bekannten Autor
wie eine direkt passende Mod mit diesem Präfix. Mehrdeutige Zuordnungen
entfallen. Sprachvarianten und fehlende Tags begrenzen die Abdeckung.
Bei geänderten Metadaten können Vorschläge und ihre URLs entfallen.

Prüfung mit node tools/qualify-server-projects.mjs und
node tools/qualify-catalog-scopes.mjs gegen den lokalen Produktionsbuild.

## D-087 – 2026-12-15 – Semantische Darstellung von ModDB-Inhalten (BMD-CE-001)

Volltext: `docs/BMD-CE-001.md`. Der Server erzeugt aus Original-HTML eine
bereinigte Dokumentstruktur, Klartext und einen geordneten Index erkannter
Inhaltsblöcke (`compileContent` in `src/services/content-engine.ts`, Palette
Editorial/Technical/Media/Community/Release); der Browser erhält nur das
aufbereitete HTML. Verlinkte Bilder behalten ihr Ziel (Lightbox nur für
eigenständige Bilder), Release-Changelogs werden vollständig übernommen.
Die Erkennung verändert weder Katalog noch Ranking und persistiert nichts.

Qualifikation: Offline-Audit über den vollständigen lokalen Corpus
(7.944 Mods, 40.556 Changelogs; 0 Textdifferenzen, 0 verlorene zulässige
Link-/Bildziele, 0 unsichere Tags) und Browser-Qualifikation
(`tools/qualify-content.mjs`, 42 Messungen Mods 322/890/8900, Dark/Light,
320–2560 px, Banner-Link nicht abgefangen, Changelog-Disclosure bedienbar).
Media-Cache verwirft leere/verstümmelte Einträge (Größenprüfung gegen die
Meta-Datei) statt sie als Hit auszuliefern.

## D-088 – 2026-12-15 – „Server“ im Mod-Namen → Server-Bereich (Owner)

**Owner-Vorgabe:** Server-Mods waren im globalen Katalog (`/mods`) und im
Aufsteigend-Band der Startseite sichtbar (Live-Beispiel „TFK Server Mod
Loader“, deklariert `side=both`). Der Owner entschied: Alles mit „Server“
als Wort im Namen gehört in den Server-Bereich.

**Entscheidung:** `catalogPlacement` erhält nach dem Server-Specific-Tag
(Vorrang bleibt Projekte) die Namensregel: Wort „server“ im Namen
(CamelCase getrennt geprüft, „Observer“ ohne Wortgrenze unberührt) →
`server`, unabhängig vom deklarierten `side`. Damit verlassen betroffene
Mods `/mods`, die Startseiten-Auswahl (Aufsteigend/Neue Releases/Updates,
Top Mods) und erscheinen unter `/server-mods`. Bewusste Folge: Auch
Client-Tools mit „Server“ im Namen (z. B. ein Server-Mod-Downloader)
landen im Server-Bereich. Das ersetzt die D-085-Regel „keine Zuordnung
anhand von Namen“; Beschreibungen zählen weiterhin nicht.

**Reversibilität:** Hoch - eine Funktion plus Tests.

## D-089 – 2026-12-15 – Spieler-Katalog teilt Client und Universal (Owner)

**Owner-Vorgabe:** „Dann brauchen wir in Mods die Teilung auf Client und Universal.“

**Entscheidung:** Die Alle-Ansicht von `/mods` (und `/vintage-mods`) gruppiert die aktuelle Seite in „Nur Client“, „Universal“ und bei Bedarf „Ohne Angabe zur Seite“ – analog zur Server-Gruppierung (D-073), ausschließlich nach dem offiziellen `side`-Feld (`groupModsByPlayerRequirement`). Die Bereichs-Pills Alle/Client/Universal bleiben Filter für die Einzelansicht; bei gewählter Einzelseite wird flach gelistet. Server-Ansichten und Modpacks sind unverändert.

**Reversibilität:** Hoch – eine Gruppierungsfunktion plus Render-Bedingung.

## D-090 – 2026-12-15 – Bereichs-Pills in /mods komplett entfernt (Owner)

**Owner-Vorgabe:** „Das komplett löschen“ (Preview-Annotation auf die Bereichs-Gruppe Alle/Client/Universal in `/mods`).

**Entscheidung:** Die Bereichs-Gruppe wird im Mods-Modus nicht mehr gerendert; `side=client/universal` ist dort wirkungslos, die Seite zeigt immer den Gesamtbestand mit Client/Universal-Abschnitten (D-089). Server-Mods/Modpacks bleiben unverändert, die Server-Projekte behalten ihre Bereichs-Pills inklusive der Server-Option. Alte Links mit `side=server/installable` leiten weiterhin nach `/server-mods` um.

**Reversibilität:** Hoch - Render-Bedingung und Scope-Ableitung an je einer Stelle.

## D-091 – 2026-12-15 – Filter-Pills inhaltsbreit statt gestreckt (Style §7)

**Owner-Befund:** Die grossen, ausgeschriebenen Buttons im Flex-/Filterbereich widersprachen dem eigenen Style (`BismutStyle.md` §7: Buttons in sm/md/lg, inhaltsbezogen; `Contract/style-bmdb.md`).

**Entscheidung:** In der gestapelten Filterleiste (880–1535 px) sind Sortierungs-Pills, Bereichs-Pills (Server-Projekte) und das Ansicht-Segment inhaltsbreit (`flex-wrap`, `shrink-0`, Ansicht ohne `flex-1`) statt über die volle Spaltenbreite gestreckt. Mobile (<880 px) und die 2xl-Sidebar behalten ihre gleichmässigen Raster/Segmente per `2xl:`-Reset unverändert.

**Reversibilität:** Hoch - Klassen an den drei Pill-Containern.

## D-092 – 2026-12-15 – Filterleiste icon-getrieben mit Tooltips (Owner)

**Owner-Vorgabe:** „Redesigne den Bereich simpler, icon driven mit Tooltip“ (Preview-Annotation auf die ganze Katalog-Filterkarte).

**Entscheidung:** Suchen-Button, Sortierung (Trend/Downloads/Neu) und Ansicht (Raster/Kompakt/Liste) sind Icon-Buttons mit `title`-Tooltip und vollem `aria-label`; die Textnamen bleiben als `sr-only`-Span im Link. Player-Choice wird ein Trophy-Icon-Link (Tooltip „Player Choice“). Bereichs- und Kategorie-Pills mit Zahlen/Bezeichnungen bleiben Text (Aussagekraft). Gilt in allen Layouts der Kataloge (Sidebar, gestapelt, mobil), Touch-Ziele bleiben ≥36 px hoch.

**Reversibilität:** Hoch - Icon-Ersetzungen an vier Stellen.

## D-093 – 2026-12-15 – Kein KI-Badge/Filter; Neutralitätshinweis in Intelligence + einzeilige Toolbar

**Owner-Vorgabe:** „Wir machen kein Badge global, stattdessen packen wir Neutralitätshinweis in Intelligence“ – plus Preview-Befund „viele Gaps, gestreckte Flächen“ in der Filterkarte.

**Entscheidung:** Kein „KI“-Badge und kein globales KI-Filter (die Datenbasis wäre unehrlich dünn: 3 Mods in Kurzbeschreibungen; der Tag Entity Logic(AI) bedeutet Kreaturen-Logik). Stattdessen steht im Intelligence-Tab der Modseite ein Neutralitätshinweis (D-028 sichtbar gemacht): KI-gestützte Entwicklung wird nicht gewertet. Die gestapelte Filterleiste (880–1535 px) wird eine einzeilige Flex-Werkzeugzeile ohne 2-Spalten-Gaps und ohne Gruppen-Trennlinien; Suche wächst begrenzt (max-w-2xl), übrige Elemente bleiben inhaltsbreit. Sidebar/mobil unverändert.

**Reversibilität:** Hoch – ein Hinweis-Absatz plus Klassen an der Filterkarte.

## D-094 – 2026-12-15 – Neutralitätshinweis als Owner-Zitat mit Autor-Einsatz

**Owner-Vorgabe:** Zitat für den Neutralitätshinweis: „Eine gute Idee überzeugt, egal wie sie entstanden ist. Und wenn sie nicht funktioniert, ist die KI keine Ausrede. Sie hat mitgebaut. Der Architekt bin <Autor>.“

**Entscheidung:** Das Zitat ersetzt die erklärende Formulierung aus D-093 im Intelligence-Tab; `<Autor>` wird je Mod durch die echten ModDB-Autoren (`authors`, Owner plus Co-Autoren) ersetzt – die Verantwortung liegt beim Architekten, nicht beim Werkzeug. Sidebar-Kurzkarte bleibt unverändert.

**Reversibilität:** Hoch – ein Absatz plus ein Prop.

## D-095 – 2026-12-15 – Neutralitäts-Zitat nur bei deklarierter KI-Nutzung

**Owner-Frage:** Zeigen wir das Zitat global oder nur bei Mods mit benutzter KI?

**Entscheidung:** Nur bei Mods, deren Kurzbeschreibung oder Langtext KI-gestützte Entwicklung explizit deklarieren (`declaresAiSupportedDevelopment`, starke Muster, Negationen ausgeschlossen; „Entity Logic(AI)“ zählt nicht). Das Zitat („Sie hat mitgebaut“) wäre sonst falsch. Es bleibt ein Hinweis ohne Wertung – kein Badge, kein Score-Feld, kein Ranking-Signal (D-028). Reihenfolge danach: Verbindungen/Kommentare/Interaktionen über die User-Suite fertigstellen, dann Creator-Seite; Launcher-Module später übernehmen, wenn der Launcher die ModDB anzeigt.

**Reversibilität:** Hoch – eine Erkennungsfunktion plus Render-Bedingung.

## D-096 – 2026-12-15 – i18n in die Hauptflächen eingebaut

**Owner-Vorgabe:** „Nee wir bauen ein i18n rein“ – statt den DE/EN-Umschalter zu entfernen, die Sprache wird überall wirksam.

**Entscheidung:** Locale wird zusätzlich als Cookie (`bismut-locale`) gehalten und serverseitig gelesen (`getServerLocale`); die reine `translate()`-Funktion liegt ohne Next-Abhängigkeit in `i18n/dictionary.ts`, damit Server- und Client-Komponenten dieselbe Funktion nutzen. Umgestellt: Kopf-/Fusszeile (bestand), Startseite (Hero, Discovery-Titel), Live-Katalog (Suche, Filter, Sortierung/Ansicht-Icons mit lokalisierten Tooltips, Gruppenüberschriften, Karten-Badges, relative Zeiten, Zahlenformat, Leer-/Fehlerzustände, Paginierung) und Mod-Detail (Tabs, Intelligence-Panel inkl. Zitat und Teilwert-Labels, Sidebar-Kurzwerte). Deutsch bleibt Standard und unverändert im Wortlaut der umgestellten Flächen.

**Rest:** Studio/Workspace/Admin/Account/Login, Fixture-Katalog (`catalog-view`), Server-Kategorie-Namen und vom Service erzeugte Begründungstexte (Low-Effort-Gründe, Zuverlässigkeits-Faktoren) sind noch nicht lokalisiert – Folgeschritt je Fläche mit denselben Schlüsseln.

**Reversibilität:** Hoch – Cookie ist additiv, `de` bleibt Fallback in jedem Dictionary.

## D-097 – 2026-12-15 – Seitenweite Layout-/UI-/UX-Hygiene (Audit & Bereinigung)

**Anlass:** Vollständiger Seiten-Audit über alle 56 Routen (320–1920 px, Light & Dark) gegen `Contract/style-bmdb.md` und `BismutStyle.md`.

**Befunde & Korrekturen:**
- **Überschriften-Landmarks (`h1` und Hierarchie):** `/mods`, `/vintage-mods`, `/vintage-modpacks`, `/demo`, `not-found.tsx` sowie die Produktions-Leerzustände (`/modpacks`, `/collections`, `/workspace`) erhielten echte `<h1>`-Elemente (`SectionHeading as="h1"`, `EmptyState headingLevel="h1"` bzw. `sr-only`-`<h1>` bei kompaktem Katalog). Fehlende `<h2>`-Zwischenebenen in `DiscoverySwitcher`, `LiveResults` (`/mods`, `/server-mods`, `/vintage-mods`, `/vintage-modpacks`), `/server-projects/[slug]` und `ReviewThread` ergänzt bzw. von `<h3>` auf `<h2>` gehoben (`h1 -> h3`-Sprünge auf 0 reduziert).
- **React-19-Key-Warnung in `ModDescription`:** Serverseitig übergebenes `footer`-Element in `<div key="desc-footer">{footer}</div>` gefasst — beseitigt den `Each child in a list should have a unique "key" prop`-Fehler auf `/vintage-mods/322` und `/vintage-mods/13423`.
- **Kontrast & Style-Contract (`Contract/style-bmdb.md` §4):** Light-Theme `--ore` von `#ad6522` (`3.65:1`) auf `#96551a` (`4.72:1` auf `--ore-soft`, AA) gehoben; `--hero-ink` als Token eingeführt (letzter harter Hex-Wert `#f6f3ec` in `primitives.tsx` entfernt); `ModGalleryPreview`-Zählerpill (`1 / N`) von `bg-overlay/70 text-ink` (im Light-Theme dunkel auf dunkel) auf `bg-surface/90 text-ink border-border` umgestellt; geklappte `ModDescription`-Ausblendung von `h-24` auf `h-10` gekürzt, damit Vorschautext lesbar bleibt.
- **Defekte Klassen & Token-Bereinigung:** Wirkungslose `.eyebrow`-Klasse in `how-it-works/page.tsx` und `player-choice/page.tsx` durch kanonische Eyebrow-Tokens ersetzt; ungültiges `mt-row-xs` in `mod-intake.tsx` und `studio/overview.tsx` zu `mt-row-sm` korrigiert; verbleibende `bg-[var(--*)]`/`text-[var(--*)]`-Klassen in `primitives.tsx`, `live-mod-card.tsx` und `admin.tsx` auf Tailwind-Semantik (`bg-success`, `text-trust`, `skeleton`, `border-warning`) umgestellt; `ModShowPanel`-Titel auf schmalen Screens von `truncate` auf `line-clamp-2 break-words` geändert; `type="button"` auf Nicht-Submit-Buttons ergänzt.

**Reversibilität:** Hoch — reine Präsentations-, Token- und Semantik-Korrekturen ohne Änderung von Datenmodellen oder Routen.
