# Stilprüfung der Unterseiten

Geprüft nach [Bismut Style](BismutStyle.md) und [Style Contract](../Contract/style-bmdb.md). Der Durchlauf erfasst jede Unterseiten-Route aus `src/app` und benutzt für dynamische Routen je einen Beispieldatensatz. Geprüft werden 390, 1143 und 1920 px, Hauptbereich, horizontaler Überlauf, Seitennavigation und Fehler im Browser. Screenshots dokumentieren ausgewählte Layouts.

## Änderungen

- Workspace, Studio und Admin nutzen gemeinsam einen flachen Bereichskopf mit Titel und Symbol. Der doppelte Dichtestatus und die Navigationsbeschreibung sind entfallen.
- Die Bereichsnavigation ist auf schmalen Geräten horizontal scrollbar, darf ab 640 px auf weitere Zeilen umbrechen und wechselt ab 1536 px in die vertikale Seitenleiste.
- Buttons nutzen Inhaltsbreite und den dichteabhängigen Rhythmus. Lange Labels können umbrechen. Einstellungen verwenden dieselben Größen und zeigen den aktiven Zustand mit `aria-pressed`.
- Eigenständige Seitenüberschriften in Einstellungen, Konto, Login, Suche, Über und AGB nutzen die vorhandene Darstellung als H1. Im Release-Detail folgt das Code-Label der fluiden Typografie.

## Nachweis

```powershell
node tools/qualify-subpage-style.mjs http://127.0.0.1:20019
node tools/qualify-subpage-style.mjs http://127.0.0.1:20019 production --dark
node tools/qualify-subpage-style.mjs http://127.0.0.1:20019 dev
```

Die ersten beiden Aufrufe benötigen `pnpm start:local`. Der dritte benötigt `pnpm dev` und prüft Admin, Demo und Workspace. Admin und Demo liefern im Produktionsbuild absichtlich 404. Der Workspace zeigt dort den Gastzustand. Die Berichte und Screenshots liegen lokal in `.cache/subpage-style/`. Die Prüfung deckt repräsentative Detailseiten ab. Sie ersetzt keine vollständige Prüfung aller Mod-Inhalte, Tabs oder Kontrastwerte.

## Ergebnis

Im Produktionsbuild wurden 52 Routen bei drei Breiten in Hell und Dunkel aufgerufen. 42 Routen antworteten mit 200. Die weiteren zehn liefern die vorgesehenen Sperrantworten für Admin und Demo. Der separate Entwicklungsdurchlauf über Admin, Demo und Workspace ergab 17 erreichbare Routen ohne horizontalen Seitenüberlauf.

Den abschließenden Zeilenumbruch der Navigation habe ich im Produktionsbuild auf der Studio-Übersicht gezielt geprüft. Bei 390 px scrollt nur das Menü. Bei 950 und 1143 px verteilt es seine Links auf zwei Zeilen. Der Wechsel zur Seitenleiste erfolgt zwischen 1535 und 1536 px. In den Einstellungen wurden Theme per Tastatur, Informationsdichte und die über einen Reload erhaltene Sprachwahl geprüft.
