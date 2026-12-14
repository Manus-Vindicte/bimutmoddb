# PT-BMD-RELEASE-HANDOFF — Release/Veröffentlichung in der Web-ModDB

**Datum:** 2026-12-14
**Status:** `PARTIAL` — Upstream-Readback und Statusmodell umgesetzt und live gelesen; echter Upload/Publish nicht möglich (kein unterstützter Schreibzugang, kein Live-Test-Release ohne Owner-Freigabe).
**Projekt:** `C:\Project Development\projects\bismut-moddb-web` (Commit `d220c7f` als Basis)

## 1. Abgleich mit der lokalen Launcher-Implementierung

Quelle: `C:\Project Development\.worktrees\moddb-companion-correction` (lokaler Stand, nicht GitHub) und `docs/architecture/update-and-publishing.md`.

| Funktion | Launcher (lokal) | Web-ModDB (hier) |
|---|---|---|
| ZIP/Paket prüfen | CreatorMod-Engine validiert Paket/Manifest | ZIP-Struktur (lesbar, sichere Pfade, `modinfo.json`, Pflichtfelder) + Endung/Größe/SHA-256 (`src/services/package-validation.ts`); **keine Signatur-/Manifest-Tiefe** |
| Entwurf lokal | CreatorMod-Draft | Studio-Draft im Demo-Store |
| Entwurf synchronisieren | Optionaler Draft-Sync in das offizielle ModDB-Formular über authentifizierte WebContentsView (Owner-gated) | **Nicht möglich** – keine ModDB-Session in der Web-App |
| Release-Version erhöhen | Release-Management im Launcher | +patch/+minor/+major im Draft-Editor (`src/services/version.ts`); Vorab-Suffixe entfallen |
| Texte bearbeiten | Ja | Ja (Draft-Editor) |
| Veröffentlichen | Nur manuell durch den Owner im offiziellen Formular (`https://mods.vintagestory.at/edit/mod/?assetid=<id>`); `actionToken publish: false` | **Kein Schreibzugang**; nur offizieller Handoff-Link + Readback |
| Bindung/Readback | `confirmLink` über die öffentliche API **erst nach** Publish; Drafts bleiben UNBOUND | Readback implementiert; Binding nur bei spiegelgleichem Mod-ID/Versions-Paar |

Der Launcher belegt: Das ModDB-Transport hat keinen verifizierten Upload-, Publish- oder Rollback-Endpunkt. Deshalb wird hier keine Write-API erfunden, kein Electron-Cookie übernommen und keine Auth umgangen.

## 2. Umgesetzter Readback-Flow

- **Vertrag:** `src/contracts/upstream-release.ts`
  - `draft` = Entwurf, nicht eingereicht
  - `submitted_pending` = eingereicht, Bestätigung ausstehend
  - `published_verified` = offiziell bestätigt
- **Service:** `src/services/upstream-release.ts`
  - Liest die öffentliche ModDB über den bestehenden Adapter (`getVintageMod`).
  - Exakter, „spiegelgleicher" Vergleich von Version und Mod-ID; `releaseId` nur bei Match.
  - Ohne Match bleibt der Zustand Entwurf oder ausstehend – nie „veröffentlicht".
- **Endpunkt:** `GET /api/studio/release-status?modId=…&version=…[&submitted=1]`
  - 400 bei ungültiger Mod-ID/Version, 404 bei unbekannter Mod, 502 bei Upstream-Fehler.
- **UI:** Karte „Offizieller Upstream-Status" im Release-Detail (`src/ui/domain/studio/upstream-release-check.tsx`) mit Handoff-Link zur offiziellen ModDB-Seite.

## 3. Live-Nachweis (echte öffentliche API, 2026-12-14)

| Anfrage | Ergebnis |
|---|---|
| Mod 13423, Version `2.1.0` | `published_verified`, Release-ID **69977**, Quelle `https://mods.vintagestory.at/alegacysteamworks` |
| Mod 13423, Version `0.0.0-nicht-vorhanden` | `draft`, Release-ID `–` |
| dieselbe Version mit `submitted=1` | `submitted_pending`, Release-ID `–` |
| `modId=abc` / fehlende Version | HTTP 400 |
| `modId=999999` | HTTP 404 |

## 4. Was fehlt (nicht verifizierbar)

- **Echter Upload/Publish:** nur manuell durch den Owner im offiziellen ModDB-Formular; dafür ist eine ModDB-Session und eine Owner-Freigabe nötig. Es wurde kein öffentlicher Test-Release angelegt.
- **Draft-Sync:** benötigt die authentifizierte ModDB-Session; ohne Provider in der Web-App nicht umsetzbar.
- **ZIP-Strukturvalidierung:** die Web-App prüft jetzt Archiv-Lesbarkeit, unsichere Pfade, `modinfo.json` und Pflichtfelder; der Launcher prüft zusätzlich Manifest/Signatur-Tiefe. Offener Parity-Punkt bleibt die Signaturprüfung.
- **Binding nach Publish:** erst mit einem echt veröffentlichten Release prüfbar.

## 5. Exakt benötigte Owner-Aktion

1. Freigabe, ob ein Test-Release öffentlich veröffentlicht werden darf (sonst bleibt der Live-Publish unbelegt).
2. ModDB-Konto/Session für den manuellen Upload; die Web-App erhält keine Cookies.
3. Optional: Freigabe für ZIP-Strukturvalidierung, falls die Web-App den Launcher hier erreichen soll.

## 6. Tests

- `pnpm test`: Upstream-Tests in `tests/upstream-release.test.ts` (Spiegel-Match, drei Zustände, Endpunkt-Vertrag).
- Kein Push, kein Deploy, keine Produktionsänderung.
