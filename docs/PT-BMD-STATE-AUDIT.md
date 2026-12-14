# Zustands- und Sichtprüfung Katalog · Detail · Creator (PT-BMD-021)

**Datum:** 2026-12-14 · **Basis:** `main` nach `a956d07` · **Methode:** Playwright gegen den laufenden Produktions-Build auf echten Routen und echten VS-Daten, `reducedMotion: reduce`, 1920×1080 und 390×844.

## Fokus

Tastatur-Durchlauf mit je 14 Tab-Stops auf `/vintage-mods`, `/vintage-mods/13423` und `/studio/ingest`:

- **0 Elemente ohne sichtbaren Fokusindikator** (Outline oder Box-Shadow vorhanden).

## Leer- und Fehlerzustände

| Fall | Route | Befund |
|---|---|---|
| Suche ohne Treffer | `/vintage-mods?q=zzzzzzzzzzzz` | ehrlicher Leerzustand „Keine Live-Treffer" |
| Unbekannte Mod-ID | `/vintage-mods/999999` | ehrlicher Fehler-/Nicht-gefunden-Zustand, kein Mock-Datenersatz |
| Ungültiges ZIP | `/studio/ingest` | „Struktur mit Fehlern" + konkreter Grund (fflate-Prüfung) |
| Gültiges ZIP | `/studio/ingest` | „Struktur bestanden" + modinfo; Entfernen räumt den Bericht ab |
| Reduced Motion | alle drei Routen | `animate-pulse` → `none` |

Hinweis: die unbekannte Mod-ID bietet in der geprüften Ansicht keinen erneuten Versuch-Link; der Fehler ist aber klar benannt.

## Visuelle Regression

`node tools/qualify-visual.mjs http://localhost:3111 pt-bmd-021`:

- **6/6 Aufnahmen bestanden** (Startseite, Katalog, Detail × Desktop 1920×1080 / Mobile 390×844).
- **Horizontaler Overflow: 0 px** in allen Fällen.
- **Reduced Motion aktiv** (`pulseAnimation: none`).
- Aufnahmen lagen zur Prüfung in `evidence/visual/pt-bmd-021/` (nicht committet; frühere Vorher/Nachher-Sätze sind unter `evidence/visual/pt-bmd-014-*` und `pt-bmd-015-after` committet).

## Grenzen

- Ladezustände sind flüchtig und wurden nicht als Screenshot eingefangen.
- Katalog/Detail-Pixelvergleiche bleiben durch Live-Daten und Bildlade-Zeitpunkte verrauscht; bewertet werden Strukturmetriken, nicht Pixelgleichheit.
- Auth, Kommentare und offizieller Upload bleiben gated (kein Provider/DB in diesem Checkout).

## Deterministischer Ladezustands-Nachweis (PT-BMD-022)

Eine temporäre Vorschau-Route (nach der Aufnahme wieder entfernt) rendert die echten `loading.tsx`-Komponenten von Katalog und Detail isoliert.

- **Desktop 1920×1080 und Mobile 390×844:**
  - `aria-busy`-Labels: `["Live-Katalog wird geladen","Mod-Details werden geladen"]`
  - 42 Skeleton-Blöcke
  - `pulseAnimation: none` unter Reduced Motion
  - horizontaler Overflow: 0 px
- Aufnahmen: `evidence/visual/loading-desktop.png`, `evidence/visual/loading-mobile.png` (nicht committet).
- Ein echter Navigationsübergang ließ sich im laufenden Build nicht deterministisch einfrieren (Prefetch/Hydration); die isolierte Darstellung der produktiven Lade-Komponenten ist der belastbare Nachweis.

## Nachtrag nach e132877 (PT-BMD-025)

- Routen-Qualifier erneut ausgeführt: **50/50 passed** (der vorherige Timeout war transient).
- `/mods` liefert echte VS-Daten; der Fixture-Demo-Modus und der tote Community-Demo-Link sind entfernt.

## Studio-Listen nach der Fixture-Entkopplung (PT-BMD-026)

- `/studio/drafts` und `/studio/releases` enthalten keine Fixture-Detail-Links mehr (0) und zeigen einen Leerzustand.
- Echte lokale Entwürfe erscheinen erst nach dem Intake im Browser; ohne Session gibt es keine Demo-Liste.
