# Vintage-ModDB Globalanalyse (2026-12-05)

Read-only-Abruf der offiziellen öffentlichen API
(`https://mods.vintagestory.at/api/mods`, `/api/tags`, `/api/mod/{id}`).
Keine Anmeldung, keine Schreibzugriffe, keine Kosten. Alle Angaben sind
Momentaufnahmen dieses Abrufs und ändern sich mit jedem Upload.

## 1. Datengrundlage

| Größe | Wert |
|---|---|
| Einträge im List-Endpunkt | 9.946 |
| Autoren | 3.581 |
| Tags in der offiziellen Taxonomie | 211 |
| `side`: both / client / server | 8.087 / 971 / 888 |
| `type`: mod / other / externaltool | 9.759 / 107 / 80 |
| Downloads: Median / p90 / p99 | 924 / 13.256 / 179.890 |
| Einträge ohne Logo | 3.223 (32 %) |
| Einträge ohne Follower / ohne Kommentare | 1.041 / 2.220 |
| Kurzbeschreibung < 40 Zeichen | 1.772 (18 %) |
| Letztes Release > 2 Jahre / > 5 Jahre alt | 1.201 / 136 |
| Größte Autoren (Einträge) | 182, 114, 71, 67, 64 … |

Detail-Stichproben (80 bzw. 120 Mods, Neueste + Downloads < 100):
niedrig geladene Einträge haben im Median nur ~306 Zeichen Beschreibungstext
(neueste ~3.577), in 29/40 Fällen kein Logo und in 36/40 genau ein Release.

## 2. Server-Mods aus der globalen Liste filtern

### Autoritative Quelle: das `side`-Feld

Jeder Mod deklariert in seiner `modinfo.json`, wo er läuft
(`Universal`/`Client`/`Server`, API: `both`/`client`/`server`). Die
PHP-Referenz (`modinfo.php`) bestätigt diese Semantik; unser Adapter
(`src/services/vintage-moddb.ts`, `filterBySideScope`) nutzt genau dieses Feld:

| Scope | Regel | Wann |
|---|---|---|
| `player` (Hauptkatalog) | `side != server` | Spieler ohne Server-Only-Ballast |
| `server-only` | `side == server` | Reine Server-Mods suchen |
| `server-installable` | `side ∈ {server, both}` | **Server betreiben:** alles, was installiert werden muss und funktioniert |

Wichtig: `both` gehört in beide Welten. „Nur Server-Mods“ (888) ist eine
Teilmenge dessen, was ein Server installieren muss (8.975). Wer einen Server
aufsetzt, braucht den `installable`-Scope, nicht nur `server-only`.

### Warum der Tag „Server-Specific“ nicht taugt

Der Tag ist ein freiwilliges Sekundärsignal und stark unvollständig:

- Nur 147 Einträge tragen ihn; 854 der 888 Server-Only-Mods sind **nicht** getaggt.
- 113 getaggte Einträge sind `both` oder sogar `client` (z. B. Client-Mods
  mit Server-Features) — der Tag allein würde sie falsch einsortieren.

**Folge:** Filterung ausschließlich über `side`; der Tag wird in der
Qualitätsanalyse nur als Inkonsistenz-Hinweis (`tagConsistent`) angezeigt,
nie als Filterkriterium.

## 3. Low-Effort-Mods erkennen

Es gibt kein Feld „Low Effort“. Erkennbar ist ein **Muster fehlender
Pflegeartefakte** — in `src/services/mod-quality.ts` als erklärbarer
Risiko-Score (0–100) mit benannten Einzelgründen umgesetzt:

| Signal | Gewicht | Empirie |
|---|---|---|
| Keine Beschreibung / < 200 Zeichen (Detail) | 20 / 16 | Low-Downloads-Median 306 Zeichen |
| Leere / < 40 Zeichen Kurzbeschreibung | 18 / 10 | 18 % der Liste |
| Test-/Arbeitsname (`test`, `temp`, `copy`) | 12 | u. a. 138 Namen mit „temp“ |
| Identische Summary-Vorlage in ≥ 3 Einträgen | 12 | z. B. „1.22 fork“ ×16 |
| Kein Logo | 6 | 32 % der Liste |
| Nur ein Release | 6 | 36/40 der Niedrig-Sample |
| Kein Quellcode-/Projekt-Link (Detail) | 7 + 4 | 90/120 neueste ohne Source-Link |
| Kaum Reichweite (< 100 DL, 0 Follower/Kommentare) | 3–6 je | nur außerhalb der 14-Tage-Grace für neue Mods |

Schwellen: ≥ 45 „Low-Effort-Verdacht“, ≥ 25 „auffallend“, sonst unauffällig.
In der UI heißt das Badge bewusst neutral **„Wenig Pflegeinfos“** mit Tooltip
der Einzelgründe — es beschreibt fehlende Artefakte, nicht die Qualität der
Mod-Idee. Kurze, fokussierte Tweaks bleiben legitime Mods; der Score darf
deshalb nie automatisch ausblenden oder abwerten, nur erklären und in einer
Review-Queue sortieren.

### Was die API nicht hergibt (Grenzen)

Dateigröße, Asset-Anzahl, Codezeilen, Screenshot-Anzahl und tatsächliche
Bug-Reports sind im Listen-Endpunkt nicht enthalten. Für eine tiefere
Prüfung wäre der Upload-Inspektionspfad der ModDB nötig (vgl. Intelligence
L2/L3 im Konzept) — im Read-only-Rahmen bewusst nicht nachgebaut.

## 4. KI-Mods kennzeichnen

> **Owner-Entscheidung D-028 (2026-12-05):** Die automatische KI-Erkennung
> wird **nicht** ausgeliefert. Kennzeichnung erfolgt ausschließlich über die
> Community-Tags der ModDB. Die folgende Analyse bleibt als Begründung und
> Forschungsstand dokumentiert.

### Es gibt KEINEN „AI-generated“-Tag

Die offizielle Taxonomie (211 Tags) enthält keinen Tag für KI-Erstellung.
Achtung, klassische Verwechslung: **„Entity Logic (AI)“** (195 Einträge)
bezeichnet Kreaturen-/NPC-Verhaltenslogik — **keine** KI-Erstellung und wird
in unserer Analyse ausdrücklich nicht gewertet.

### Was wir tun: dreistufig und ehrlich

1. **Offengelegt (starkes Signal):** Der Beschreibungstext nennt die Nutzung
   selbst — Muster wie „Made with Claude“, „vibe-coded with …“,
   „AI disclaimer“, „I can't code, Claude AI made this“ u. ä.
   Badge: „KI-gestützt (offengelegt)“. Das ist eine Selbstaussage des Autors,
   kein Vorwurf — im Gegenteil, sie ist Transparenz, die wir sichtbar machen.
2. **Heuristik-Verdacht (schwach):** Generische LLM-Marketing-Floskeln
   (seamless/robust/elevate/…), Template-Formel („This mod adds …“),
   langer Text ohne Zahlen/Versionen/Credits, Autoren-Burst (≥ 30 Einträge),
   identische Summary-Vorlagen. Wird nur auf der Detailseite als
   „KI-Verdacht (Heuristik, ungeprüft)“ mit Gründen gezeigt — **nie** als
   Listen-Badge und nie als Faktum.
3. **Kein Hinweis:** weder Offenlegung noch Muster. Heißt nicht „sicher menschlich“.

### Empirie zur Offenlegung

In der Stichprobe der 120 neuesten Mods legen **16 (13 %)** die KI-Nutzung
im Text offen (z. B. „Made with Claude“, „vibe-coded with Claude Opus“, oder
ein „AI disclaimer“ am Ende). Die Bandbreite reicht vom transparenten
Disclaimer bis zum ehrlichen „I CAN'T CODE, CLAUDE AI MADE THIS MOD!!“.
Offenlegung ist also verbreitet und oft selbstironisch-stolz — ein System,
das sie bestraft, würde genau die Ehrlichen treffen.

### Können wir AI-Mods ohne Tag erkennen?

**Teilweise — aber nur als Verdacht, nie als Beweis.** Reine Stil-Heuristik
trifft in der Stichprobe auf 0 Fälle mit ≥ 3 generischen Floskeln ohne
konkrete Details (lange Texte enthalten fast immer Versionen/Zahlen/Credits).
Wer KI-Texte menschlich nachbearbeitet, ist stilistisch nicht unterscheidbar.
Wer Code automatisch generiert, hinterlässt eher Mengen-Muster (Autor-Bursts,
viele ähnliche Einträge am selben Tag, identische Summary-Vorlagen) — auch
das sind keine Beweise, sondern Review-Anlässe.

**Empfehlung statt Detektor:** Autoren-Selbsterklärung beim Upload
(Checkbox „KI-gestützt erstellt“), Sichtbarmachen der Erklärung, optionale
redaktionelle Prüfung bei Auffälligkeiten. Automatische Beschriftung als
„AI-Mod“ ohne Offenlegung erzeugt falsche Vorwürfe gegen echte Autoren und
ist deshalb in dieser Analyse bewusst nur als erklärter Verdacht auf der
Detailseite umgesetzt.

## 5. Umgesetzte Artefakte

- `src/services/mod-quality.ts` — reine Heuristik-Funktionen
  (`analyzeVintageMod`, `matchesSideScope`), keine UI-Logik darin.
- Katalog-Badges: „Wenig Pflegeinfos“ mit Tooltip;
  Scope-Chips: Alle / Client & Universal / Nur Server / Für Server — jeweils mit
  der echten Zahl aus dem gecachten Pool (D-055).
- Detailseite (`/vintage-mods/[id]`): Analyse-Karte mit Risiko-Balken,
  Einzelgründen und Server-Einordnung. Die Text-Heuristik bleibt dort ein
  sichtbarer **Hinweis** (`deklariert` vs. `effektiv`), sie filtert nie.
- Keine KI-Bewertung in der UI (D-028); Community-Tags bleiben sichtbar.
- Tests: `tests/mod-quality.test.ts` (9 Fälle, inkl. Garantie, dass kein
  KI-Verdikt-Feld erzeugt wird, und „Entity Logic (AI)“ ungedeutet bleibt).

### 5.1 Warum Textdeutung aus dem Filter entfernt wurde (D-055)

Ein Abgleich über den ganzen Pool (10.002 Einträge) zeigte nur vier Kippfälle
der alten Text-Heuristik, davon drei falsch positiv: „Niltrias's Sinister
Cookery“, „Flawless Server Mod Downloader“ und „red clay to blue clay“ tragen
`side = both`, werden im Text aber als serverspezifisch beschrieben; „ModCheck“
trägt `side = client`. Der Nutzen war also minimal, der Schaden sichtbar: Die
Karte zeigte „Universal“, der Filter zählte den Eintrag als Server-Mod. Seit
D-055 filtert ausschließlich das offizielle Feld; die Chips zeigen die
tatsächlichen Zahlen (8.130 Universal + 977 Client = 9.107 im Spielerkatalog,
895 server-only, 9.025 für Server installierbar) und der Katalog paginiert
über alle Treffer statt über eine „Top 40“-Stichprobe.

## 6. Grenzen dieser Analyse

- Momentaufnahme (2026-12-05); Rankings, Tags und Beschreibungen ändern sich.
- Listen-Signale sind dünn; Detail-Signale erfordern einen Request je Mod.
- Heuristiken sind kalibrierte Annahmen, keine Ground Truth. Schwellen
  gehören zur Produktpolitik und dürfen nur mit Owner-Freigabe verschärft werden.

