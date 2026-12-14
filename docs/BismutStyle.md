# Bismut Style

**Status:** kanonischer Entwurf (v1, 2026-12-14)
**Ort:** `C:\Project Development\projects\bismut-moddb-web\docs\BismutStyle.md`
**Adoption:** Dies ist der kanonische Entwurf im ModDB-Checkout. Der gemeinsame Bismut-Doku-Ort ist in diesem Arbeitsbereich nicht sicher beschreibbar (fremde Checkouts bleiben unverändert). Der Owner muss diese Datei an den gemeinsamen Bismut-Doku-Ort übernehmen und dort als `BismutStyle.md` führen; danach ist sie für alle Produkte verbindlich. Keine Kopien in mehrere Produkt-Repos verteilen.

## 1. Zweck

Eine gemeinsame Designsprache für alle Bismut-Produkte: ein Markenzeichen, eine Sprache, gemeinsame Tokens und Zustandsmuster – aber bewusst unterschiedliche Dichte und Typografie je Produkt. Die Produkte sollen als Familie erkennbar sein, nicht identisch aussehen.

## 2. Quellen (read-only gelesen)

| Quelle | Pfad | Beitrag |
|---|---|---|
| ModDB Style Contract | `bismut-moddb-web/Contract/style-bmdb.md` | 2-px-Raster, semantische Farben, Kontraste, Typografie |
| ModDB Tokens | `bismut-moddb-web/src/ui/tokens.css` | Farb-/Status-/Motion-Tokens, Density |
| ModDB Motion | `bismut-moddb-web/src/ui/motion.tsx`, `globals.css` | Aurora/Reveal, `prefers-reduced-motion` |
| Launcher Stonewake Tokens | `moddb-companion-correction/frontend/src/styles/tokens.css` | Materialpalette, Abstände, Texturen |
| Launcher Motion | `…/styles/motion.css` | Dauer-/Easing-Skala |
| Launcher Typografie/Surfaces | `…/styles/typography.css`, `surfaces.css` | Serif-Display, Materialflächen |
| Launcher Layout-Contracts | `…/docs/architecture/page-frame-design-contract.md`, `spatial-layout-template-contract.md` | Page Frame, Spatial Slots |

Keine fremde Codebasis wurde verändert; die Launcher-Referenzen dienen nur der Ableitung.

## 3. Prinzipien

1. **Material, nicht Dekoration.** Oberflächen wirken wie Mineral, Stein und Metall: wenige, ruhige Flächen, eine Akzentfarbe, klare Kanten.
2. **Ruhe vor Effekt.** Hierarchie durch Typografie, Abstand und Kontrast – nicht durch Schatten- oder Farbstapel.
3. **Eine Akzentstimme pro Produkt.** Grün (Malachit) im Web/ModDB, warmes Amber/Bronze im Launcher. Statusfarben bleiben semantisch.
4. **Taktile Bewegung.** Kurze Übergänge (80–350 ms), Ease-out; keine Dauer-Animation im Inhalt. Reduced Motion ist Pflicht, nicht Option.
5. **Deutsch als UX-Sprache.** Klare, aktive Sätze, konsistente Begriffe (§8), keine Werbeflosken.
6. **Ehrliche Zustände.** Leer, unbekannt und nicht verfügbar werden benannt, nie durch Demo-Daten verdeckt.

## 4. Farbrollen (semantisch, produktvariant)

Gemeinsame Rollen; konkrete Werte sind Produkt-Tokens und dürfen je Produkt abweichen, solange Rolle und Kontrast erhalten bleiben.

| Rolle | Bedeutung | ModDB (Web) | Launcher (Stonewake) |
|---|---|---|---|
| `--bg` | Seitenhintergrund | `#f3f1ec` / `#121210` | `#0c0a07` |
| `--surface` | Karte/Panel | `#ffffff` / `#1b1a17` | `#171109` |
| `--surface-raised` | erhöhte Fläche | `#faf8f4` / `#24231f` | `#21170d` |
| `--border` / `--border-strong` | Trennungen | 10 % / 20 % Ink | `#3d2d1b` / `#624b2f` |
| `--ink` | Primärtext | `#191814` / `#f1eee8` | `#f0e4cc` |
| `--ink-secondary` | Fließtext | `#4a453c` / `#beb9ad` | `#c8b99d` |
| `--ink-muted` | Metadaten | `#706b5c` / `#8e897d` | `#9b8c73` |
| `--accent` | eine Akzentstimme | Malachit `#186b58` / `#52cca9` | Amber/Bronze (`#dda34b`) |
| `--accent-soft` | Akzentfläche | `#dbf0e8` / `#1d3d35` | Materialtextur |
| `--info/success/warning/danger` | Status | semantisch | semantisch |
| `--ore` | Material-/Fundakzent | Kupfer `#ad6522` / `#df9e57` | Bronze |

Regeln:
- Ein Produkt nutzt **eine** Akzentfamilie; Statusfarben nie als Deko.
- Text immer `--ink*` auf Flächen; keine harten Hex-Werte in Komponenten.
- Glas/Blur nur mit deckendem Ersatz unter `prefers-reduced-transparency` / ohne Blur (`--hero-solid`).

## 5. Typografie

- **ModDB (Web):** `Segoe UI Variable`-Stack, fluide Skala `0.6875 → clamp(…, 3.4rem)` in acht Stufen, Zeilenhöhen 1.12 / 1.32 / 1.58. Dichte passt die Skala an.
- **Launcher (Desktop):** Serif-Display (Georgia-Stack) für Titel, kompakte operationale Metadaten in Sans.
- **Gemeinsam:** Titel groß und ruhig, Metadaten klein/uppercase mit Sperrung, Fließtext 1.5–1.65 Zeilenhöhe.
- **Varianten:** Landing darf größer atmen; Launcher bleibt kompakter; technische Tools (Inspect/Engine) nutzen mehr Mono für IDs/Pfade.

## 6. Abstände, Raster, Radien, Erhebung

- **ModDB:** kanonische Leiter 4, 8, 12, 16, 20, 24, 32, 48 px; alle Abstände auf dem 2-px-Raster. Layout-Gaps: Inline 8, Komponente 12, Layout 24, Sektion 32, Major 48.
- **Launcher:** 6, 10, 14, 18, 24, 32 px – eigene Leiter, gleiche Logik (kleine Schritte, wenige Stufen).
- **Radien:** ModDB 8/12/20/28; Launcher eher eckig-materiell (kleinere Radien).
- **Erhebung:** zwei Stufen (Karte, Overlay). Keine künstlichen Höhen, keine verschachtelten Scrollbereiche.
- Fokus: zweitoniger Ring (`--focus-ring`), immer sichtbar auf hell, dunkel und Glas.

## 7. Komponenten- und Zustandsmuster

Für jede Komponente sind diese Zustände verbindlich: **default, hover, focus-visible, active, disabled, loading, empty, error, unknown**.

- **Buttons:** primär (eine pro Zone), sekundär (Rahmen), ghost, quiet; Größen sm/md/lg.
- **Badges:** neutral + semantische Töne; nie Status durch Farbe allein.
- **Karten/Panels:** Fläche + 1-px-Kante + eine Erhebung; Titel → Inhalt 8–12 px.
- **Tabs:** url-synchron, `aria-selected`, aktive Fläche `accent-soft`.
- **Disclosure/Accordion:** natives `<details>` mit sichtbarem Chevron; Inhalt erst bei Öffnung.
- **Dialoge/Seitenpanel:** Fokusfalle, Esc, Scroll-Lock, Fokus-Rückgabe; Rechts-Panel für Formulare, zentriert für Bestätigungen.
- **Formularfelder:** Label + Hint + Fehlertext, `aria-invalid`, Pflichtfeld markiert.
- **Leer/Fehler/Unbekannt:** ehrlicher Text, Handlungsangebot, Quelle verlinken. Keine Demo-Daten als Ersatz.
- **Laden:** Skeletons nur für die erwartete Struktur; kein Spinner-Dauerfeuer.

## 8. Motion & Reduced Motion

- **Dauern:** ModDB 160/280/520 ms; Launcher 80/120/150/250/350 ms.
- **Kurven:** `ease-spring`/`ease-fluid` (ModDB), `--bx-ease-out`/`--bx-ease-spring` (Launcher).
- **Regeln:** nur Zustandswechsel und Eintritte animieren; keine infiniten Animationen in Inhalten; Hover-Transform maximal 1–2 px.
- **`prefers-reduced-motion: reduce`:** alle Keyframe-Animationen, Transforms und Aurora deaktivieren; Zustände wechseln sofort. Skeletons werden statisch, nicht pulsierend.

## 9. Gemeinsame deutsche UX-Sprache

- Anrede: **„du"** in Community- und Nutzerflächen; neutral/sachlich in Admin- und technischen Berichten.
- Produktnamen: **Bismut**, **Bismut ModDB**, **Bismut Launcher**, **Vintage Story ModDB** (Upstream immer voll ausschreiben).
- Begriffe (verbindlich):
  - Entwurf · **Eingereicht – Bestätigung ausstehend** · **Offiziell bestätigt**
  - Bewertung schreiben · Erfahrung teilen · Trade-off · Positiv
  - Abhängigkeiten · Quellen · Kompatibilität · Profiltyp (Nutzer/Creator)
  - Anmelden · Abmelden · Nicht verfügbar · Keine Daten
- Zahlen immer mit deutschem Format (`1.234`, `4,6`), Datum ISO-kurz (`2026-12-14`).
- Keine Aussage „veröffentlicht", solange der gleiche Mod-ID/Version-Spiegel nicht am offiziellen Upstream gelesen wurde.

## 10. Markenzeichen

Ein Zeichen für alle Produkte: das bestehende **B-Monogramm im runden Feld** (wie in der ModDB-Navigation), Wortmarke „Bismut" plus Produktsuffix. Produkte unterscheiden sich über Suffix und Kontext, nicht über ein neues Logo. Das Zeichen wird nicht neu erfunden; die endgültige Markenform bestätigt der Owner.

## 11. Produktvarianten

| Produkt | Dichte | Typo-Akzent | Motion | Akzent |
|---|---|---|---|---|
| Landing | luftig | große Sans-Titel | ruhig, wenig | Malachit |
| ModDB (Web) | dicht, datenorientiert | Sans, fluide | kurz, taktil | Malachit |
| Launcher (Desktop) | kompakt, materiell | Serif-Display | taktil | Amber/Bronze |
| Inspect | mittel, read-only | Sans + Mono für IDs | minimal | Malachit |
| Engine | intern, technisch | Mono-lastig | minimal | neutral |
| Loader/Forge/Lib | Entwicklerwerkzeug | Sans + Mono | minimal | Malachit |

Gemeinsam bleiben: Farblogik, Fokus, Zustände, Sprache, Motion-Prinzipien. Unterschiedlich bleiben: Dichte, Typo-Akzent, Materialintensität.

## 12. Umsetzungsregeln

- Keine neuen Tokens ohne semantische Rolle; keine harten Farben in Komponenten.
- Bestehende Primitives wiederverwenden, bevor etwas Neues entsteht.
- Designs nur aus echten Referenzen ableiten – keine erfundene Brand.
- Andere Produkt-Repos bleiben unverändert; Änderungen nur im eigenen Checkout.
