# BMD-CE-001 · Content Engine

## ADR D-087 · Semantische Darstellung von ModDB-Inhalten

Stand 15.12.2026. Gilt für die Darstellung öffentlicher Beschreibungen und Release-Hinweise. D-054, D-056, D-061, D-062, D-067 und die Katalogaufteilung D-085 bleiben die Grundlage.

**Entscheidung.** Der Server erzeugt aus Original-HTML eine bereinigte Dokumentstruktur, Klartext und einen geordneten Index der erkannten Inhaltsblöcke. Der Browser erhält für die Darstellung nur das aufbereitete HTML. Die Anordnung der Autoren bleibt erhalten. Der Renderer verwendet vorhandene Mineral-Tokens und native HTML-Elemente. Eine erkannte Überschrift verschiebt keinen Text in die Seitenleiste. Die Erkennung verändert weder die Installationsseite noch den Katalog oder das Ranking.

**Warum ein HTML-Parser?** In den Originalen enthalten etwa CSS-Selektoren und Aufzählungsstile ein Größerzeichen. Beim früheren Zerlegen am ersten Größerzeichen erschien nachfolgender Attributtext im Fließtext. parse5 trennt die Struktur vor der bestehenden Positivliste. Nach der Bereinigung setzt der Renderer ausschließlich eigene Attribute. Skripte und aktive Fremdmedien bleiben gesperrt. Die ursprüngliche Größenbegrenzung des Sanitizers gilt weiter. Das Analysefeld ist separat auf 12.000 Zeichen begrenzt.

## Registry und Wiederverwendung

Einstieg über `compileContent(raw, source)` in `src/services/content-engine.ts`. Die Quelle lautet üblicherweise `mod:<id>` oder `release:<id>`. Die Rückgabe enthält `html`, `text` und `blocks`. Jeder Eintrag enthält Quelle, fortlaufende Position in der bereinigten Baumreihenfolge, Tag, Typ, Familie, optionalen Kontext und Erkennungsgrund. Die Position ist kein persistenter Schlüssel. Die Typen sind keine Aussagen über technische Kompatibilität.

| Familie | Typen | Darstellung |
|---|---|---|
| Editorial | heading, text, features, list, quote, table, disclosure | Originalhierarchie, lesbare Tabellen mit fokussierbarem Scrollbereich, native Klappbereiche |
| Technical | installation, dependencies, configuration, commands, compatibility, code, warning, issues | Abschnittsmarkierung, Codefläche, Warnfarbe bei eindeutigem Hinweis |
| Media | screenshot, gallery, banner, linkedImage, icon, video | Zoom für eigenständige Bilder, Linkvorrang bei Bannern, Inline-Icons, externe Medienreferenz |
| Community | server, discord, support, credits, license, source | Autorentext und echte Links, kein automatisches Umgruppieren |
| Release | changelog | Vollständige verfügbare Versionsliste mit einzeln aufklappbaren Hinweisen |

- `structure` folgt dem Elementtyp. `explicit` setzt ein bekanntes Label, eine passende Ziel-Domain oder eine eng definierte Serverformulierung voraus. `fallback` belässt gewöhnliche Absätze im Lesefluss. Bei unbekannten Überschriften endet der vorherige Themenkontext.
- Die Zuordnung prüft strukturelle Überschriften, Aufklapptitel und betonte Kurzabsätze. Einleitende Emoji und abschließende Doppelpunkte ändern die Erkennung nicht. Die Originalzeichen bleiben sichtbar.
- Verlinkte Bilder behalten das Ziel. Kleine Bilder können nach dem Laden anhand ihrer natürlichen Größe als Icons erkannt werden. Das Bild einer defekten Bildverknüpfung wird durch einen Textlink ersetzt.
- Zum Erweitern Typ in `palette`, strukturelle Regel oder enges Sprachmuster und einen positiven sowie negativen Test ergänzen. `ModDescription` akzeptiert ausschließlich bereits bereinigte Ausgabe. Für andere Produkte die serverseitige Grenze beibehalten. Es wurden keine Launcher-Dateien verändert.

## Lokale Reproduktion

Im Checkout mit Node 24 und pnpm arbeiten. Erfassung und Qualifikation benötigen keinen produktiven Schreibzugriff.

```powershell
node tools/moddb-analysis.mjs --details --raw
node tools/audit-content.mjs
pnpm typecheck
pnpm test
pnpm build
pnpm exec next start -p 20020 -H 127.0.0.1
```

In einer zweiten Konsole `node tools/qualify-content.mjs after 20020` starten. Für den Vergleich die Variante `before` gegen den vorherigen Produktionsbuild verwenden. Der Browserlauf ersetzt nur die lokale Messreihe der gewählten Phase. Rohdaten, Logs, JSON-Berichte und Screenshots unter `.cache/moddb-analysis/` verbleiben außerhalb von Git.

Das Inventar wird bei Bedarf angelegt. `--refresh` erneuert es ausdrücklich. Eine vorhandene aktuelle Rohdatei vermeidet einen erneuten Abruf. Die Versionsauswahl gilt für die Aufnahme eines Mods. Für aufgenommene Mods werden die vom Detailendpunkt angebotenen Release-Hinweise einschließlich der Historie geprüft. Kein Modarchiv wird abgerufen.

Der Offline-Audit vergleicht Text in Dokumentreihenfolge ohne Leerraum und den eingefügten Medienlinktext. Ausführbare oder bewusst blockierte Unterbäume werden vor dem Vergleich ausgeschlossen und gesondert gezählt. Er kontrolliert die Mehrfachheit zulässiger Bild- und Linkziele. Der Vergleich prüft weder die Erreichbarkeit aller fremden Hosts noch die fachliche Korrektheit jeder Zuordnung. Sprachindikatoren beruhen auf häufigen Wörtern oder Schriftsystemen und überschneiden sich. Sie liefern keine verbindliche Sprachzuordnung.
