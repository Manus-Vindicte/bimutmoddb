# Route Registry — Bismut ModDB (PROVISIONAL, D-003)

Der kanonische Q20-Route-Registry war nicht verfügbar (D-001). Diese Registry
ist eine vorläufige Ableitung aus PT-BMD-001 (Waves 2–3) und der
Read-only-Referenz. Spätere Owner-Entscheidungen haben Vorrang.

Status: ✅ implementiert · `/` und `/mods` zeigen echte Vintage-ModDB-Einträge read-only; Bismut-Community-Funktionen und Modpack-/Kollektionsbeispiele sind Demo-Daten.

## Public Website (Wave 2)

| Route | Layout-Familie | Zweck | Interaktionen |
|---|---|---|---|
| `/` | PublicShell | Content-first Startseite (PT-BMD-004-A1): Player-Choice-Vorschau zuerst, darunter Live-ModDB-Katalog mit echten Vintage Story Mods; kein Hero, Ranking-Erklärung im How-it-works-Dialog, persönliche Gewichtung im Popover | Live-Suche, Trend/Downloads/Release-Sortierung, Pagination, echte Detail- und Original-Links, How-it-works-Dialog, Gewichtungspopover |
| `/how-it-works` | PublicShell | Getrennte Produkterklärung mit Player Choice und Weighted Discovery | Empfehlungen öffnen, Presets und persönliche Gewichtung einstellen |
| `/mods` | PublicShell | Echte Mods direkt aus der offiziellen Vintage Story ModDB; `?source=community` öffnet die beschriftete Bismut-Beispielansicht | Live-Suche und Sortierung; Community-Demo-Filter sind URL-teilbar |
| `/mods/[slug]` | PublicShell | Mod-Detail: Overview/Versions/Gallery/Reviews/Deps/Intelligence/Sources | Library-Toggle, Download-Sim, Review (+1, Gründe-Pflicht, Antwort), Notes, Meldung |
| `/modpacks` | PublicShell | Bismut-eigener Pack-Katalog mit Manifest-/Lockfile-Konzept; Datensätze sind als Konzeptbeispiele markiert | Suchen/Filtern/Sortieren, zum Bismut-Builder wechseln |
| `/modpacks/[slug]` | PublicShell | Bismut-Modpack-Detail mit Mitgliedern, Versionierung und Review-Konzept | wie Mod-Detail |
| `/collections` | PublicShell | Bismut-eigene redaktionelle Kollektionen aus Mods und Modpacks; Konzeptdaten klar gekennzeichnet | Suchen/Filtern/Sortieren, Kollektion im Workspace anlegen |
| `/collections/[slug]` | PublicShell | Bismut-Kollektions-Detail mit Kuratierung und Auswahl | wie Mod-Detail |
| `/player-choice` | PublicShell | Community-Discovery mit strukturierten Spielerfahrungen, Trade-offs, getrennten redaktionellen Empfehlungen und Community-Rankings | Perspektive/Ranking wählen, Gewichtungen setzen, Projekte öffnen |
| `/search` | PublicShell | Globale Suche (Projekte/Personen/Teams) | Header-Suche mit Vorschlägen |
| `/u/[handle]` | PublicShell | Öffentliches Nutzerprofil | Follow |
| `/creators/[handle]` | PublicShell | Creator-Profil: Stats, Trust, verknüpfte Dienste, öffentliche Evidence | Follow, Evidence-Deep-Links |
| `/vintage-mods` | PublicShell | Offizieller Vintage-ModDB-Live-Katalog mit Trendliste und Suche; Bereichsfilter ausschließlich über das deklarierte `side`-Feld (D-055) | GET-Live-Liste, Suche, Sortierung, Bereichsfilter mit echten Zahlen, vollständige Pagination, Moddetails öffnen |
| `/vintage-mods/[id]` | PublicShell | **Mod-Detail**: normalisierte Live-Details eines offiziellen Vintage-ModDB-Projekts; Kopfbereich = **Show-Panel** mit Kennzahlen-Karten; Beschreibung = bereinigtes Roh-HTML im eigenen Restyle (D-056); Tabs nach Layout-Blueprint V2 (D-057/D-059) | Download, simuliertes „Install in Bismut“ (Konzept-Demo-Dialog), Tabs Beschreibung/Versionen/Galerie/Player Choice/Intelligenz/Abhängigkeiten, Bildansicht in der Seite (D-054) |
| `/media/[key]` | Route Handler (`nodejs`) | Lokaler Bild-Cache für Logos, Galerie und Beschreibungsbilder; Key = base64url der Original-URL, Ablage in `.cache/media` (D-054) | GET only, Cache-Header, SSRF-Schutz |
| `/vintage-modpacks` | PublicShell | Read-only-Referenz der Vintage-ModDB-Projekte mit offiziellem „Modpack“-Tag; getrennt von Bismut-Pack-Manifesten | Tag-Filter, Suche, Sortierung, Original-Projekt und Live-Details öffnen |
| `/teams/[slug]` | PublicShell | Öffentliches Teamprofil (Mitglieder, Projekte) | Navigation |
| `/evidence/[id]` | PublicShell | Öffentliche Evidence-Detailseite (illustrativ) | Navigation |
| `/about`, `/terms`, `/demo` | PublicShell | Statische Demo-/Infoseiten | Reset-Demo |
| `not-found`, `error` | PublicShell | Fehlerzustände | Retry/Reset |

## Identität & Einstellungen (Wave 3)

| Route | Zweck | Interaktionen |
|---|---|---|
| `/login` | Demo-Persona-Anmeldung (Spielerin/Creatorin/VS-Ticket) | Rolle wechseln |
| `/account` | Bismut-Identität, VS-Lizenz-Verifikation, ModDB-Autor-ID (claim→verify), Grants, Community-Eligibility (alternative Fixtures) | Alle Zustände simuliert |
| `/settings` | Dark/Light/System, Dichte (Compact/Balanced/Comfortable), DE/EN | persistiert lokal |

## Persönlicher Workspace (Wave 3)

| Route | Zweck | Interaktionen |
|---|---|---|
| `/workspace` | Bibliothek (anpinnen, entfernen) | Store-Aktionen |
| `/workspace/collections` | Eigene Kollektionen (anlegen) | CRUD (Demo) |
| `/workspace/collections/[slug]` | Kollektions-Mitglieder | Projekte hinzufügen/entfernen |
| `/workspace/following` | Gefolgte Personen | Entfolgen |
| `/workspace/notifications` | Benachrichtigungen | Lesen, alle lesen |
| `/workspace/modpacks` | Modpack Builder (Entwürfe) | Neu anlegen |
| `/workspace/modpacks/[slug]` | Builder-Detail: Reihenfolge, Pins, Konflikte, Manifest/Lockfile, Launcher-Handoff | Alle Builder-Aktionen, Handoff-Simulation |

## Creator Hub (Wave 3)

| Route | Zweck | Interaktionen |
|---|---|---|
| `/studio` | Dashboard (Drafts, Releases, Integrationen, Team) | Navigation |
| `/studio/ingest` | Modpaket lokal einlesen (ZIP/DLL), typisieren und Prüfsumme erstellen | Datei auswählen/ablegen, lokalen Mod-Entwurf anlegen |
| `/studio/drafts` | Entwurfsliste (Nativ vs. Import getrennt) | Anlegen |
| `/studio/drafts/[id]` | Editor: 5 Abschnitte, Fehlende Punkte, Text | Abschnitte togglen, Validieren → Release |
| `/studio/media` | Medien-Übersicht (SVG-Demo, Fehlende-Medien-Zustand) | Darstellung |
| `/studio/releases` | Release-Liste mit Zuständen | Navigation |
| `/studio/releases/[id]` | Validierungsreport (Teile ok/failed/unknown), Publishing-Quittungen je Ziel (ok/partial/error/unknown), HTML-Export-Preview | Publish (Demo), Export |
| `/studio/analytics` | Private, illustrative Analytics (Balkenreihen, Quellen) | Fensteransicht |
| `/studio/feedback` | Reviews auf eigene Projekte, Creator-Antwort | Antwort mit Grant-Prüfung |
| `/studio/teams` | Team & Grants | Rollen-Darstellung |
| `/studio/integrations` | GitHub/Patronite/Crowdin-Zustände | Verbinden/Lösen/Sync |

## Intelligence & Moderation (Wave 3)

| Route | Zweck | Interaktionen |
|---|---|---|
| `/admin` | Übersicht, Budget, Rollen-Hinweis | Navigation |
| `/admin/reports` | Meldungen (Queue low/normal/high) | Abschließen/Eskalieren |
| `/admin/moderation` | Moderations-Queue | Aktionen mit Rollenprüfung |
| `/admin/notes` | Community-Notes-Moderation | Flag/Withdraw/Restore |
| `/admin/appeals` | Appeals | Stattgeben/Ablehnen |
| `/admin/security` | Security Cases (Schweregrade, Evidence-Links) | Zustandswechsel |
| `/admin/intelligence` | Analyseplan L0–L5, Jobs, Budget, Cache, blocked/not-assessed | Jobs einreihen/abschließen |
| `/admin/sources` | Quellen-Verwaltung (verified/unverified/quarantined) | Trust-Wechsel |
| `/admin/taxonomy` | Kategorien/Tags (aktiv/deprecated) | Anlegen/Denvention |

## Offene Policies (als Fixtures, nicht erfunden)

- Community-Eligibility: 3 alternative Fixtures (`/account`)
- Trust: illustrative Faktoren ohne Schwellenwerte (D-009)
- Publishing an Modrinth: Ergebnis „unbekannt" statt erfundener Quittung
- Analyse L4: „blocked" (Budget/Sandbox im Konzept simuliert)
