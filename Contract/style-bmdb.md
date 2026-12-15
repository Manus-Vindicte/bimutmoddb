# Style Contract — Bismut ModDB (`style-bmdb.md`)

**Status:** verbindlich für `projects/bismut-moddb-web` · Stand 2026-12-07
**Quellen:** `src/ui/tokens.css` (Werte), `tailwind.config.ts` (Mapping), `src/ui/primitives.tsx` (Komponenten)
**Änderungen:** nur in `tokens.css` bzw. `tailwind.config.ts` plus Eintrag in `docs/DECISION_LOG.md`. Diese Datei beschreibt den Ist-Zustand und die Regeln, sie ersetzt keine Tokens.

---

## 0. Kurzregeln

1. **Keine harten Farben in Komponenten.** Immer semantische Tokens (`bg-surface`, `text-ink`, `border-border`, `text-accent` …).
2. **Layout-Abstände nur über die Rhythmus-Tokens** `row-*`, `pad-*`, `gap-card`, `gap-page`. Zahlen aus der Tailwind-Skala sind nur für Mikro-Abstände (< 8 px) erlaubt. Alle Werte liegen auf dem **2-px-Raster**.
3. **Dichte steuert alles.** `data-density="compact|balanced|comfortable"` ändert Abstände *und* Schriftgrößen. Keine Komponente darf das lokal überschreiben.
4. **Schriftgrößen nur `text-fluid-*`** (2xs … 4xl). Keine `text-sm`/`text-lg` aus Tailwinds Default-Skala, kein `text-[Npx]` (zwei dokumentierte Ausnahmen, siehe §3.5).
5. **Akzentfarbe = Handlung.** `accent` markiert Aktion, Auswahl, aktive Links – nicht große Flächen. Flächen bekommen `accent-soft`.
6. **Kontrast ist Teil des Vertrags:** Fließtext ≥ 4.5:1, Meta-Text (11 px) ebenfalls ≥ 4.5:1.

---

## 1. Gaps-Strategie (Abstände)

### 1.1 Das 2-px-Raster

**Jeder Abstand ist ein Vielfaches von 2 px** — 2, 4, 6, 8, 10, 12, … Ungerade Pixelwerte (1, 3, 5, 7, 9 …) sind im Layout verboten.

- Gilt für Margin, Padding, Gap, Breiten, Höhen, Radien und Positions-Offsets.
- Tailwinds Skala passt: `0.5` = 2 px, `1` = 4 px, `1.5` = 6 px, `2` = 8 px, `2.5` = 10 px, `3` = 12 px …
- Ausnahmen sind nur: **1-px-Ränder/Linien** (z. B. `border`, Grid-Linien), **Schatten** und die **Typografie-Skala** (eigene Stufen, siehe §3).
- Konsequenz für Tokens: keine ungeraden Werte in `tokens.css`; `compact` nutzt jetzt 6/10/8 statt 5/9/7.

### 1.2 Zwei Ebenen

| Ebene | Mittel | Werte |
| --- | --- | --- |
| **Layout** (Seite, Raster, Panels) | Semantische Tokens `--gap-*`, `--pad-*`, `--space-*` (PT-BMD-005) | 4–48 px, dichteunabhängig |
| **Rhythmus** (Karteninhalt, Zeilen) | Tokens aus `tokens.css` | 4–42 px, dichteabhängig |
| **Mikro** (Icon ↔ Label, Badge-Innenleben) | Tailwind-Zahlen | 4 / 6 / 8 px (`gap-1`, `gap-1.5`, `gap-2`) |

Alles ab 8 px ist strukturell und gehört auf die Token-Ebene.

### 1.3 Die acht Rhythmus-Tokens (Minimum 2 px)

| Token | balanced | compact | comfortable | Einsatz |
| --- | --- | --- | --- | --- |
| `--row-xs` | 2 px | 2 px | 4 px | feinste Gruppen, Segmented-Inset, Mikro-Abstände (Minimum 2 px) |
| `--row-sm` | 4 px | 2 px | 6 px | Icon ↔ Text, Badge-intern, feine Stapel |
| `--row-md` | 8 px | 6 px | 12 px | Standard-Zeile/Stack in Karten, Label ↔ Wert |
| `--row-lg` | 14 px | 10 px | 18 px | Absätze innerhalb einer Karte, größere Blöcke |
| `--pad-sm` | 12 px | 8 px | 16 px | kompakte Karte, Input, dichte Zeile |
| `--pad-md` | 16 px | 12 px | 24 px | **Standard-Innenabstand** von Karten und Shell |
| `--pad-lg` | 24 px | 16 px | 32 px | Hero-/Feature-Fläche, große Panels |
| `--gap-card` | 16 px | 12 px | 24 px | Kartenraster, Abstand Kopf → Inhalt |
| `--gap-page` | 32 px | 24 px | 48 px | Abschnitte, Spalten, Seitenränder vertikal |

> Alle Werte sind Vielfache von 2 px. `compact` ist die dichteste Stufe (Tabellen, Verwaltung), `comfortable` die luftigste (Leseflächen). Die Stufen sind bewusst nicht linear skaliert, sondern an die jeweilige Aufgabe angepasst.

### 1.3a Die kanonische Layout-Skala (PT-BMD-005)

Dieselbe Leiter für alle strukturellen Abstände, unabhängig von der Dichte:

| Token | Wert | Rolle |
| --- | --- | --- |
| `--space-05` | 2 px | Minimum-Token (Segmented Inset, Mikro-Offset) |
| `--space-1` | 4 px | Mikro |
| `--space-15` | 6 px | Kompakt-Chip, feiner Schritt |
| `--space-2` | 8 px | Inline-Gap |
| `--space-3` | 12 px | Komponenten-Gap |
| `--space-4` | 16 px | Karten-Gap, Karten-Padding, Sidebar-Stack |
| `--space-5` | 20 px | obere Karten-Padding-Grenze |
| `--space-6` | 24 px | Layout-Gap (Content ↔ Sidebar), Panel-Padding |
| `--space-8` | 32 px | Abschnitts-Gap, Seitenrand Desktop |
| `--space-12` | 48 px | Großabschnitt |

Daraus abgeleitet: `--gap-inline` (8), `--gap-component` (12), `--gap-layout` (24), `--gap-section` (32), `--gap-major` (48), `--stack-panel` (16), `--pad-card` (16), `--pad-panel` (24), `--pad-page` (32 Desktop / 16 Mobil), `--shell-max` (1600), `--shell-max-narrow` (1280).

**Goldene Regel:** Gap ist der Abstand *zwischen* Komponenten, Padding der Abstand *innerhalb* einer Komponente, Margin nur in begründeten Sonderfällen. Der Parent-Container trägt das Layout (`flex`/`grid` mit `gap`), nicht das einzelne Kind mit `mt-*`.

### 1.4 Wofür welcher Token (Muster)

| Ebene | Muster | Klassen |
| --- | --- | --- |
| Seite | Shell-Rahmen | `page-gutter mx-auto w-full py-section` (`max-w-[var(--shell-max)]`, schmal `max-w-[var(--shell-max-narrow)]`) |
| Abschnitt | vertikaler Rhythmus | `layout-stack`, `space-y-gap-page`, `mt-section` |
| Abschnittskopf | Abstand zum Inhalt | `layout-stack-tight` (16), `mb-gap-card` (`SectionHeading`) |
| Zweispalter | Content + Sidebar | `layout-body` (24 px Gap, ab `xl` 2 Spalten) |
| Mod-Detail-Spalte | Detailseite | `--shell-max-detail` 1124 px = 800 Content + 24 Gap + 300 Sidebar (PT-BMD-008) |
| Lesespalte | Beschreibung | `reading-measure` (max. 1000 px, horizontal zentriert) |

**Vertikales Budget der Mod-Detail-Übersicht (PT-BMD-008):** Application Shell 56 px, Breadcrumb 32 px, Project Header 160 px, Tabs 44 px, Galerie 300 px, Kurzbeschreibung 100 px, Community-Bereich 180 px, Abstände 96 px – Ziel max. 968 px. Die tatsächlich verfügbare Browser-Viewport-Höhe ist maßgeblich; auf kleineren Viewports ist natürliches Scrollen erlaubt.
| Kartenstapel | Karten in einer Spalte | `stack-content` (12), `flex flex-col gap-4` (16) |
| Sidebar | Panels untereinander | `stack-panels` (16); Panel-Padding `p-4` (16, A3) |
| Kennzahlen | kompakte Inline-Leiste | `flex w-fit max-w-full flex-wrap ... gap-x-6 gap-y-2` (A3) |
| Karte | Innenabstand | `panel-pad` (24, mobil 16); Sidebar-Panels 16 (A3); kompakt `p-pad-sm`; Hero `p-pad-lg` |
| Kartenraster | Spalten + Zeilen | `gap-gap-card` (16) |
| Gruppe | Elemente in einer Reihe/Spalte | `gap-inline` (8), `gap-component` (12), Tabs `gap-4` (16, A3), `gap-row-sm|md|lg` |
| Liste | Zeile | horizontale `px-pad-md`, vertikal 10–12 px (`py-2.5`/`py-3` bzw. `py-row-md`) |
| Mikro | Icon ↔ Label, Badge, Zähler | `gap-1`, `gap-1.5`, `gap-2`, `px-2.5`, `py-0.5` |

### 1.5 Regeln

- **G0 — 2-px-Raster.** Kein ungerader Pixelwert für Abstände, Größen, Radien oder Offsets (siehe §1.1).
- **G1 — Container trägt den Rhythmus.** Abschnitte bekommen `space-y-gap-page` oder `layout-stack`; die erste Karte bekommt kein `mt-*`.
- **G2 — Kartenraster immer `gap-gap-card`**, nie Pixelwerte.
- **G3 — Innenabstand sitzt auf der Karte**, nicht auf deren Kindern; Kinder erben über den Container.
- **G4 — Mikro-Abstände dürfen Zahlen nutzen** (`gap-1`, `gap-1.5`, `gap-2`). Ab 8 px gilt die kanonische Skala: Zahlen sind nur erlaubt, wenn sie exakt einen `--space-*`-Wert treffen (4/8/12/16/20/24/32/48), sonst Token oder Layout-Klasse.
- **G5 — Keine Arbitrary-Werte für Margin/Padding.** `[Nrem]`/`[Npx]` ist nur für Breiten, Höhen und Medien erlaubt (aktuell 10 Stellen, z. B. `max-h-[30rem]`, `min-w-[640px]`, `w-[21rem]`).
- **G6 — Dichte nicht überschreiben.** Kein `p-6` „weil es hier besser aussieht“; wenn die Dichte nicht passt, ist der Token falsch.
- **G7 — Panelbreiten sind Layout, keine Gaps:** Startseiten-Sidebar `22rem` ab `xl`, `26rem` ab `2xl` (D-048); Mod-Detail-Sidebar `20rem`.
- **G8 — Gap vor Margin.** Abstände zwischen Geschwistern über `gap` des Parents; `mt-*`/`mb-*` nur, wenn kein Flex-/Grid-Container möglich ist.
- **G9 — Keine Abstands-DIVs und keine gestapelten Padding-Container.** Eine Karte trägt ihr Padding einmal (`panel-pad`), Kinder setzen keins drauf, nur um Abstand zu erzeugen.

### 1.6 Gemessene Verteilung (Ist)

Häufigste Klassen in `src/**/*.tsx`: `p-pad-md` (86), `mt-row-md` (63), `gap-row-md` (54), `mb-row-md` (43), `gap-gap-card` (32), `space-y-gap-card` (26), `space-y-gap-page` (9). Mikro: `gap-2` (85), `gap-1` (37), `gap-1.5` (34). Seit PT-BMD-005 kommen die Layout-Muster `layout-stack`, `layout-body`, `stack-panels` und `panel-pad` hinzu; sie ersetzen auf dem Mod-Detail gestapelte Margin-Ketten.

---

## 2. Farben

### 2.1 Semantische Tokens (Basis)

| Token | Light (Sandstein) | Dark (Basalt) | Einsatz |
| --- | --- | --- | --- |
| `--bg` | `#f3f1ec` | `#121210` | Seitenhintergrund (plus Mesh-Gradient) |
| `--surface` | `#ffffff` | `#1b1a17` | Karten, Header, deckende Flächen |
| `--surface-raised` | `#faf8f4` | `#24231f` | Hover, eingebettete Flächen, Chips |
| `--surface-glass` | `rgba(255,255,255,.78)` | `rgba(27,26,23,.76)` | nur Chrome mit Fallback (D-016) |
| `--overlay` | `rgba(22,21,18,.48)` | `rgba(8,8,7,.68)` | Modals, Backdrops |
| `--border` | `rgba(29,27,23,.10)` | `rgba(236,233,227,.10)` | Standard-Trennlinien |
| `--border-strong` | `rgba(29,27,23,.20)` | `rgba(236,233,227,.20)` | Inputs, interaktive Ränder |
| `--border-glow` | `rgba(31,111,92,.34)` | `rgba(82,204,169,.36)` | Hover/Fokus am Akzent |
| `--ink` | `#191814` | `#f1eee8` | Primärtext |
| `--ink-secondary` | `#4a453c` | `#beb9ad` | Fließtext, sekundär |
| `--ink-muted` | `#706b5c` | `#8e897d` | Meta, Zeitstempel, Fußnoten |
| `--accent` | `#186b58` (Malachit) | `#52cca9` | Aktion, Auswahl, aktive Links |
| `--accent-soft` | `#dbf0e8` | `#1d3d35` | Badge-/Auswahlfläche |
| `--accent-ink` | `#ffffff` | `#091b15` | Text auf `accent` |
| `--skeleton` | `#e6e2d9` | `#292723` | Ladeplatzhalter |

### 2.2 Status- und Mineralpaare

Jede Statusfarbe hat eine `-soft`-Variante für die Fläche. Paarung ist Pflicht: `text-[var(--info)]` **auf** `bg-[var(--info-soft)]`.

| Ton | Light (Text / Soft) | Dark (Text / Soft) | Bedeutung |
| --- | --- | --- | --- |
| `info` | `#265b88` / `#dce9f4` | `#73aee0` / `#1e3247` | Hinweis, neutral-informativ |
| `success` | `#25763b` / `#ddefe0` | `#74c789` / `#1f3a28` | verfügbar, bestätigt |
| `warning` | `#876010` / `#f6ecd2` | `#dfb85c` / `#3d311e` | prüfen, unvollständig |
| `danger` | `#a33a2a` / `#f7ded8` | `#e48e7e` / `#43231d` | Fehler, Low effort |
| `trust` | `#6b4b9f` / `#e9e2f6` | `#b097e0` / `#2c2440` | Vertrauen/Moderation |
| `ore` | `#ad6522` / `#f5e5d3` | `#df9e57` / `#40301d` | Mineral/Kupfer, redaktionell |

### 2.3 Areale (Akzent pro Ansichtsfamilie, D-014)

| Areal | Light | Dark | Familie |
| --- | --- | --- | --- |
| Standard (Entdecken/ModDB) | `#186b58` | `#52cca9` | Malachit |
| `workspace` | erbt Akzent | erbt Akzent | nur Hintergrund/Flächen grünlicher |
| `studio` | `#b06a28` | `#df9e57` | Kupfer-Werkbank |
| `admin` | `#6d4fa1` | `#b097e0` | Achat-Verwaltung |

### 2.4 Gemessene Kontraste (WCAG 2.x, sRGB)

| Paar | Light | Dark | Anforderung |
| --- | --- | --- | --- |
| `ink` auf `bg` | 15.74 | 16.20 | AAA |
| `ink-secondary` auf `bg` | 8.43 | 9.58 | AAA |
| `ink-muted` auf `bg` | **4.71** | 5.38 | AA — **Untergrenze, nicht weiter aufhellen** |
| `accent` auf `bg` | 5.67 | 9.44 | AA |
| `accent-ink` auf `accent` | 6.40 | 8.96 | AA |
| `accent` auf `accent-soft` | 5.37 | 5.97 | AA |
| `info` auf `info-soft` | 5.80 | 5.53 | AA |
| `success` auf `success-soft` | 4.69 | 6.06 | AA |
| `warning` auf `warning-soft` | 4.81 | 6.73 | AA |
| `danger` auf `danger-soft` | 5.13 | 5.66 | AA |
| `trust` auf `trust-soft` | 5.32 | 5.82 | AA |
| `ore` auf `ore-soft` | **3.65** | 5.53 | **Light verfehlt AA** (offener Punkt, §4) |

### 2.5 Regeln

- **C1 — Keine harten Farben auf Theme-Flächen.** Kein `#hex`, `rgb()`. Weiß-/Schwarz-Alpha (`text-white`, `bg-white/10`, `bg-black/55`, `border-white/15`) ist nur auf fest dunklen Flächen erlaubt: Hero, Bild-Overlay, Badge auf Cover — nie auf `bg`/`surface`.
- **C2 — Akzent sparsam.** `accent` für Aktion/Auswahl/aktive Links; große Flächen über `accent-soft`.
- **C3 — Status immer als Paar** (Text + Soft-Fläche) aus derselben Zeile der Tabelle; Statusfarbe nie frei auf `bg` ohne Kontrastprüfung.
- **C4 — Ränder semantisch:** `border` (Trennung), `border-strong` (Input/interaktiv), `border-glow` (Hover/Fokus mit Akzent).
- **C5 — Glas nur Chrome.** `.glass-surface` + `bg-surface-glass` nur für Header, Drawer, Hero; der deckende Fallback (D-016) muss greifen.
- **C6 — Fokus gehört dem System.** `:focus-visible` nutzt `--focus-ring`; kein eigener `outline`.
- **C7 — Text auf Bildern/Hero** liegt auf `--hero-solid` (fest dunkel), nicht auf der Theme-Surface.
- **C8 — Selection** nutzt `--accent-soft`; nicht überschreiben.

---

## 3. Fonts

### 3.1 Familien

| Token | Stack | Einsatz |
| --- | --- | --- |
| `--font-sans` | `"Segoe UI Variable", "Segoe UI", ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif` | alles außer Code |
| `--font-mono` | `ui-monospace, "Cascadia Mono", Consolas, "JetBrains Mono", monospace` | IDs, Hashes, Code, technische Werte |

Kein Webfont-Laden: System-Stack, kein FOUT, keine externen Font-Requests. Wird je ein Webfont eingeführt, gilt: selbst hosten, `font-display: swap`, Fallback-Stack behalten.

Die Typo-Skala steht **außerhalb des 2-px-Rasters** (§1.1): 11 px und 12.5 px sind bewusst gewählt, um Hierarchie ohne Rundungsverlust zu erhalten. Spacing und Typografie werden nicht gegeneinander gerundet.

### 3.2 Skala

| Klasse | Token | balanced | compact | comfortable |
| --- | --- | --- | --- | --- |
| `text-fluid-2xs` | `--text-2xs` | 11 px | 11 px | 11 px |
| `text-fluid-xs` | `--text-xs` | 12.5 px | 12.5 px | 12.5 px |
| `text-fluid-sm` | `--text-sm` | 14 px | 14 px | 14 px |
| `text-fluid-base` | `--text-base` | 16 px | 15 px | 17 px |
| `text-fluid-lg` | `--text-lg` | 18 px | 17 px | 19 px |
| `text-fluid-xl` | `--text-xl` | 22 px | 20 px | 24 px |
| `text-fluid-2xl` | `--text-2xl` | 24 → 30 px (fluid) | 24 px | 27.2 → 33.6 px |
| `text-fluid-3xl` | `--text-3xl` | 29.6 → 37.6 px | 30 px | 32.8 → 41.6 px |
| `text-fluid-4xl` | `--text-4xl` | 34.4 → 50.4 px | 38 px | 38.4 → 54.4 px |

`clamp()`-Werte wachsen mit dem Viewport. `compact` friert die großen Stufen ein (dichte Tabellen sollen nicht springen).

### 3.3 Zeilenhöhen

| Token | Wert | Einsatz |
| --- | --- | --- |
| `--lh-tight` | 1.12 | Display-Titel (`h1`/`h2`), große Zahlen |
| `--lh-snug` | 1.32 | kurze Überschriften, Karten-Titel |
| `--lh-normal` | 1.58 | Body (Default auf `body`) |

### 3.4 Gewichte, Laufweite, Ausrichtung

- **Gewichte:** 500 (`font-medium`) UI-Aktionen, 600 (`font-semibold`) Labels/Namen/Eyebrows, 700 (`font-bold`) Display-Titel und Kennzahlen. Kein 800/900.
- **`display-title`:** `letter-spacing: -0.028em` + `text-wrap: balance` — Pflicht für Überschriften.
- **Eyebrow:** `text-fluid-2xs font-semibold uppercase tracking-[0.12em] text-accent`, max. 3–4 Wörter, nie Fließtext.
- **Mikro-Labels:** `text-fluid-2xs font-medium uppercase tracking-wider`.
- **Zahlen:** `tabular-nums` (statisch), in engen Panels kompakte Notation (`3,3 Mio.`, D-048).
- **Links:** `font-medium text-accent underline decoration-accent/40 underline-offset-2` für Inline-Links; Buttons über `buttonClass`.

### 3.5 Regeln

- **F1 — Nur `text-fluid-*`.** Keine Default-Tailwind-Größen, kein `text-[Npx]`.
  Mit D-074 gibt es die `3xs`-Stufe (10 px, Mikro-Badges/Zähler); die früheren Ausnahmen (`text-[10px]`, `text-[11px]`, `text-[0.625rem]`) sind ersetzt.
- **F2 — Eine Karte, max. drei Textebenen:** Titel (`sm`/`lg` semibold), Meta (`2xs` muted), optional eine `xs`-Zeile. Kein Größen-Feuerwerk.
- **F3 — Fließtext:** `text-fluid-sm` in Karten, `text-fluid-base` für längere Prosa, immer `max-w-prose`.
- **F4 — Meta nie unter 11 px**, Farbe `ink-muted`, nur ergänzende Information.
- **F5 — Mono nur für Technisches** (IDs, Tokens, Code, Zeitstempel-Formate), nicht für Namen.
- **F6 — Kein Kursiv-Fließtext** außer Zitaten (`blockquote`); keine dekorativen Schriften.
- **F7 — Uppercase nur Eyebrow/Label** (≤ 40 Zeichen), nie für Sätze.
- **F8 — Skala folgt der Dichte.** Komponenten setzen keine festen px-Größen, damit `compact`/`comfortable` greifen.

### 3.6 Bilder und importierte Beschreibungen (D-054/D-056)

- **Bilder sind lokal.** Logos, Galerie-Vorschauen und Bilder aus Community-Beschreibungen laufen über `/media/[key]` (Datei-Cache in `.cache/media`). Kein direktes Laden vom Fremd-CDN im Browser, kein `unoptimized` mehr.
- **Kein Weichzeichner als Layout-Notlösung.** Logos sitzen scharf (`object-contain`) auf einer Token-Fläche (`bg-gradient-to-br from-surface-raised via-surface to-surface-raised`); der frühere `blur-2xl`-Backdrop ist entfallen.
- **Keine neuen Tabs für Bilder.** Die Bildansicht ist eine In-Page-Lightbox (`src/ui/media-lightbox.tsx`, Esc/Pfeiltasten, Fokus-Rückgabe). Ein Bild öffnet nie einen neuen Browser-Tab.
- **Community-HTML wird neu gestylt, nicht übernommen.** `sanitizeDescriptionHtml` entfernt Skripte, Styles, Klassen, IDs und fremde Attribute; `.mod-description` in `globals.css` gibt jedem erlaubten Element Mineral-Typografie. Alle dort gesetzten Abstände sind Vielfache von 2 px; Schriftgrößen nutzen `--text-*`.
- **Normalisierung (D-061):** Bedeutungslose `span`-Wrapper entfallen (mit Trenner, wo Quellzeilen ohne Leerzeichen aneinanderstossen), leere `&nbsp;`-/`<br>`-Blöcke werden entfernt, `<center>` wird nicht übernommen (Text bleibt linksbündig), fehlende Leerzeichen nach fetten Zwischentiteln werden ergänzt. Tracking-Pixel (≤ 2 px) und kaputte Bilder entfernt der Client beim Laden.
- **Beschreibung (D-062):** Lesespalte `--reading-measure` = **1000 px**, horizontal zentriert, Text ausdrücklich linksbündig; 16 px (`--text-base`), Zeilenhöhe 1.65. Sehr lange Beschreibungen werden ab `--desc-clamp` (96 px, PT-BMD-008) eingeklappt und über „Vollständige Beschreibung anzeigen“ vollständig geöffnet. Bilder schweben rechts (max. 50 % / 30 rem breit, 20 rem hoch), der Text umfließt sie; unter 640 px volle Breite zentriert (D-064). Vollbild über die Lightbox.
- **Panel-Titel (D-062):** Lesefläche 16 px, Metadaten-Panels 14 px, Mikrolabels 11 px uppercase. Padding: Lesefläche 24 px, Metadaten-Panels 16 px.
- **Beschreibungsbilder:** Block-Bilder schweben rechts (max. 50 % / 30 rem breit, max. 20 rem hoch, D-064), `object-fit: contain`, 1-px-Rahmen; in `figure` stehen sie zentriert ohne Float. Jedes Block-Bild trägt unten rechts einen Zoom-Hinweis (Lupe-Plus, D-067) und öffnet die Lightbox; Icons (`data-icon="true"`, ≤ 96 px) bleiben inline und ohne Rahmen.

### 3.7 Raw-Content-Standard (D-066)

Verbindliche Zuordnung für jedes erlaubte Element aus `ALLOWED_TAGS` (`src/services/html-description.ts`). Beispiel-Referenz ist die Content-Fläche von „Alegacy SteamWorks 2.0" (Mod 13423).

| Gruppe | Elemente | Regel |
|---|---|---|
| Container | `.mod-description` | Lesemaß, linksbündig, 16 px / 1.65 |
| Blöcke | `p`, `ul`, `ol`, `dl`, `blockquote`, `figure`, `details`, `pre` | 12 px oben/unten; erstes/letztes Kind 0 |
| Überschriften | `h1`–`h6` | 24 px oben, 8 px unten; h1 24 px, h2 18 px, h3–h6 16 px |
| Wrapper | `div`, `section`, `article`, `header`, `footer` | layout-transparent (0 Margin); leere Wrapper `display:none`; reiner Text in kindlosen `div`s erhält 12 px |
| Listen | `ul`, `ol`, `li` | Einzug 24 px, verschachtelt 16 px, Einträge 4 px |
| Zitate | `blockquote` | 16 px links, 2-px-Akzentkante, gedämpfte Kursivschrift |
| Code | `code`, `pre`, `kbd`, `samp`, `var` | Mono; `pre` scrollt horizontal; `kbd` als 2/6-px-Chip |
| Inline | `a`, `strong`/`b`, `em`/`i`, `u`/`ins`, `s`/`strike`/`del`, `mark`, `small`, `sub`, `sup`, `q`, `abbr`, `time` | erben Typografie; nur Bedeutung wird sichtbar (Unterstrich, Durchstreichen, Akzentmarkierung, hoch/tief ohne Zeilenversatz) |
| Medien | `img`, `figure`, `figcaption` | Bild rechts im Textfluss, `figure`-Bilder zentriert, Bildunterschrift 11 px gedämpft; Block-Bilder tragen einen Zoom-Hinweis (Lupe-Plus) und öffnen die Lightbox |
| Tabellen | `table`, `caption`, `thead`/`tbody`/`tfoot`, `tr`, `th`, `td` | Scrollrahmen 16 px, Zellen 8 px, Kopf fett auf `surface-raised`, `caption` linksbündig 11 px |
| Struktur | `hr`, `br`, `wbr`, `details`, `summary` | `hr` 24 px; `details` als 12/16-px-Feld mit Cursor auf `summary` |
| Bilder-Interaktion | `MediaLightbox` | Klick auf echtes Bild öffnet die In-Page-Ansicht; Icons und Textlinks nicht |

Grundsatz: Das Roh-HTML liefert nur Struktur und Inhalt. Jede fremde Gestaltung ist vorher entfernt, jeder Abstand kommt aus dieser Tabelle und ist ein Vielfaches von 2 px.

---

## 4. Offene Punkte (dokumentierte Abweichungen)

| # | Befund | Ort | Vorschlag |
| --- | --- | --- | --- |
| 1 | `ore` auf `ore-soft` erreicht im Light-Theme nur **3.65:1** (AA verlangt 4.5). | `tokens.css` `--ore: #ad6522` | `--ore: #96551a` → 4.72 auf `ore-soft`, 5.15 auf `bg`; Kontrast bleibt Kupfer. Entscheidung im Decision Log. |
| 2 | Ein harter Hex-Wert außerhalb `tokens.css`. | `primitives.tsx:151` (`text-[#f6f3ec]`, Hero-Glas) | In Token überführen (`--hero-ink`), sobald der Hero wieder angefasst wird. Der frühere No-Logo-Verlauf in `live-mod-card.tsx` nutzt jetzt `from-surface-raised via-surface to-surface-raised` (D-054). |
| 3 | Zwei Textgrößen unterhalb der Skala (`10px`, `11px`). | `shells.tsx:87`, `project-card.tsx:98` | Entweder `3xs`-Token einführen oder auf `2xs` heben. |
| 4 | `compact` friert `2xl` bei 24 px ein, während balanced/comfortable fluid sind. | `tokens.css` | Bewusst (dichte Tabellen), nur ändern wenn Dichte-Tests angepasst werden. |

---

## 5. Prüfung (Definition of Done für Style-Änderungen)

1. `pnpm typecheck` und `pnpm test` grün (aktuell 116/116).
2. Keine neuen harten Farben: `grep -R "#[0-9a-fA-F]\{6\}" src --include=*.tsx` liefert nur die eine Stelle aus §4.
3. Keine ungeraden Spacing-Werte: die `--row-*`/`--pad-*`/`--gap-*`-Tokens sind gerade px-Werte; neue Klassen nutzen `0.5`-Schritte (2 px) oder exakt die kanonische Skala (§1.3a) statt `[Npx]`.
4. Keine neuen Spacing-/Typo-Arbitrary-Werte in `.tsx`.
5. Kontraste der berührten Paare ≥ 4.5:1 (Formel: relative Luminanz nach WCAG 2.x; Werte in §2.4).
6. `node tools/qualify-screenshots.mjs http://localhost:3111` → 0 Findings; `qualify-routes`, `qualify-interactions` und `qualify-keyboard` PASS.
7. Bei Token-Änderungen: Dichte `compact` **und** `comfortable` sowie Light **und** Dark visuell prüfen.
8. Bei Layout-Änderungen am Mod-Detail: gemessene Werte gegen §1.3a prüfen (Seitenrand, Panel-Padding, Gap Content ↔ Sidebar, Sidebar-Stack, Beschreibungs-Typografie).

---

## 6. Referenzen

- `src/ui/tokens.css` — Werte, Themes, Dichte, Areale, Motion, Spacing-Skala.
- `tailwind.config.ts` — Mapping der Tokens auf Utilities.
- `src/ui/primitives.tsx` — Buttons, Badges, Cards, `SectionHeading`.
- `src/app/globals.css` — Layout-Muster (`layout-stack`, `layout-body`, `stack-panels`, `panel-pad`, `page-gutter`), `.mod-description`, Motion.
- `docs/DECISION_LOG.md` — D-014 (Areale), D-015 (Motion), D-016 (Glas-Fallbacks), D-044 (Filter-Panel), D-048 (Panels), D-051 (Texte entfernt), D-052 (2-px-Raster), D-053 (Show-Panel), D-054 (Bild-Cache/Lightbox), D-055 (Bereichsfilter), D-056 (Beschreibungs-Restyle), D-057 (Mod-Detail-Blueprint), D-058 (Spacing-Normalisierung PT-BMD-005).
- `src/services/media-url.ts`, `src/services/media-cache.ts`, `src/ui/media-lightbox.tsx`, `src/services/html-description.ts` — Medien-Proxy und Beschreibungs-Sanitizer.
