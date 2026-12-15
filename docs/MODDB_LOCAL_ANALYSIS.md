# Lokale Prüfung der Vintage Story ModDB

Die [Globalanalyse](VINTAGE_MODDB_GLOBAL_ANALYSIS.md) beruht bei Detailtexten auf Stichproben. Diese Ergänzung erfasst alle IDs im gewählten Versionsfenster. Sie verändert weder die öffentliche Platzierung noch die Installationsseite.

## Ablauf im Web-Checkout

```powershell
node tools/moddb-analysis.mjs --details
node tools/moddb-analysis.mjs --report
```

Der erste Befehl legt bei Bedarf den Bestand an und setzt unterbrochene Detailabrufe fort. Der zweite arbeitet rein offline, auch auf einem Teilbestand. Für eine neue Momentaufnahme zuerst `node tools/moddb-analysis.mjs --refresh` ausführen. Beim nächsten Detailabruf werden ältere Texte neu geladen.

- V1 liefert über `gameversions` die exakten Spielversionen. Je Reihe fragt das Werkzeug `mods?gameversions[]=…` ab. Ein passendes Release genügt. Die Auswahl umfasst 1.21.x und 1.22.x einschließlich Vorabversionen sowie höhere Vorabversionen. Höhere stabile Versionen sind ausgeschlossen.
- Der Bestand vom 15.12.2026 enthält 3.830, 6.248 und 490 Treffer in diesen drei Gruppen. Nach Zusammenführung über die Mod-ID bleiben 7.944 Einträge, 142 davon mit Server-Specific. Die höheren Builds reichen von 1.23.0-pre.1 bis pre.4.
- Nur für diese IDs wird `mod/{id}` gelesen. Gespeichert werden Klartext und passende Spielversionen. Vier parallele Leser starten jeweils höchstens alle 400 ms einen regulären Abruf. Bei HTTP 403 oder 429 stoppen weitere Aufträge. Vor erneutem Start die Ursache prüfen. Keine Moddateien.
- Unter `.cache/moddb-analysis/` liegen inventory.json, details/, failures.json nach Laufende, stats.json und review.html. Das Verzeichnis bleibt lokal. In stats.json bedeutet loaded die Zahl eingelesener Details, empty zählt davon leere Langtexte. Der Abruf ist vollständig, wenn loaded und total übereinstimmen. Änderungen während der Erfassung sind möglich.
- review.html direkt im Browser öffnen. Mit „Ohne Server-Specific“ und „Nur im Langtext“ nach einem Namen suchen. Dieser Filter sucht eine Zeichenfolge, die Statistik dagegen das einzelne Wort server. Links öffnen die Bismut-Detailseite. Die Texte beziehen sich auf das gesamte Projekt, nicht auf einzelne Releases.

## Interpretation

Ein Servername im Kontext einer ausdrücklichen Zweckangabe kann ein Prüfhinweis sein. Gemeinsame Autoren, Discord-Werbung, Installationshinweise und allgemeine Serverfunktionen reichen dafür nicht aus. Auch ein ursprünglich für einen bestimmten Server erstellter Mod kann inzwischen allgemein nutzbar sein. Keine automatische Umklassifizierung.
