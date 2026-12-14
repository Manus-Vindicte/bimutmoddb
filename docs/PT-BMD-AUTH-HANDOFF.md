# PT-BMD-AUTH-HANDOFF — echte Anmeldung und Kommentare

**Datum:** 2026-12-14
**Status:** `BLOCKED` — kein echter Login-Vertrag für die Website und kein PostgreSQL-Zugang lokal belegt; der Cloud-Pilot-Diff liegt nicht lokal vor.
**Projekt:** `C:\Project Development\projects\bismut-moddb-web`

## 1. Ergebnis in einem Satz

Die Website hat heute nur eine simulierte Identität im `localStorage`. Der belastbare Identity-Vertrag existiert im **Bismut Launcher** (ModDB-Cookie-Session in einer Electron-Partition), nicht als serverseitige Web-Session. Ohne echten ModDB-Login, PostgreSQL-Zugang und den Cloud-Pilot-Diff kann die Zieldefinition (zwei Testkonten im Browser, Gast-Lesen, Schreiben/Owner-Delete, Persistenz) nicht ehrlich erreicht werden. Schreiben bleibt fail-closed.

## 2. Geprüfte Fakten

### 2.1 Launcher-Identity-Vertrag (lokal vorhanden)

Quelle: `C:\Project Development\_tmp\bismut-ref-Bismut-Launcher-Dev` (Branch `feat/publish-suite`; Worktree leer, Vertrag im Git-HEAD).

- `electron/moddb/moddbAuthContracts.cjs`
  - `AUTH_PARTITION = "persist:bismut-moddb-auth"` — die Identität ist eine **Chromium-Cookie-Session in einer Electron-Partition**, keine eigene Datenbank.
  - `AUTH_LOGIN_URL = "https://mods.vintagestory.at/login"`, `AUTH_PROBE_URL = "https://mods.vintagestory.at/api/v2/notifications"`.
  - `ALLOWED_AUTH_HOSTS`: `mods.vintagestory.at`, `account.vintagestory.at`, `auth.vintagestory.at`.
  - Statusmodell: `SIGNED_OUT`, `AUTHENTICATING`, `VERIFYING`, `AUTHENTICATED`, `SESSION_EXPIRED`, `AUTH_ERROR`.
- `electron/moddb/moddbAuthSession.cjs` — Capabilities `authenticatedApi`, `actionToken`, `publish` (publish bleibt `false`).
- `electron/moddb/moddbAuthBroker.cjs` — eingebetteter Login in `https://mods.vintagestory.at/login`, Redirect-Allowlist, Polling des Probe-Endpunkts, danach Action-Token-Ernte; Logout löscht Cookies/LocalStorage der Partition.
- `electron/moddb/moddbAuthenticatedClient.cjs` — Probe nutzt den Cookie-Header gegen `/api/v2/notifications`; das Action-Token wird aus der authentifizierten ModDB-Seite gelesen.

**Konsequenz:** Der Vertrag ist an eine Electron-Partition und einen echten ModDB-Login gebunden. Er ist nicht ohne Weiteres in eine Next.js-Serverseite übertragbar; dazu müsste die Cookie-Session serverseitig gehalten und geproxyt werden.

### 2.2 Kanonische Vintage-Story-Mod-ID

Quelle: `src/contracts/vintage-moddb.ts`, `src/services/vintage-moddb.ts`.

- ModDB liefert `modid` (numerisch) und `assetid`. Die Website mappt `modid → id` (Zeile 69) und `assetid → assetId` (Zeile 70).
- `modidstrs` sind die kanonischen Vintage-Story-Mod-Identifier (z. B. `dreadmob.alegacy...`) und werden als `identifiers` geführt (Zeile 75).
- Detailabruf: `GET https://mods.vintagestory.at/api/mod/{modid}` (Adapter `getVintageMod`), lokal read-only über `/api/vintage-mod/[id]`.

**Konsequenz:** Die numerische `modid` ist der stabile ModDB-Schlüssel, `modidstrs` die kanonische VS-Mod-ID. Beide sind vorhanden und müssen in jedem Auth-/Kommentar-Datenmodell referenziert werden.

### 2.3 Identity-Stand der Website

- `src/contracts/account.ts`: `IdentityState` mit Bismut-Identität, VS-Lizenz, ModDB-Author-ID, Grants, Eligibility.
- `src/services/account.ts`: `login("password" | "vintage_story_ticket" | "creator_demo")` setzt **Demo-Personas**; `logout()` setzt `signedIn: false`.
- `src/services/store.ts`: Zustand in `localStorage` (`bismut-moddb-demo/v1`), Start als Demo-Nutzerin „Sammlerin Mara".
- Keine serverseitige Session, kein Auth-Paket, keine Datenbank: `package.json` enthält nur `next`, `react`, `react-dom`, `zod`, `clsx`, `lucide-react`.
- Einziger API-Endpunkt: `src/app/api/vintage-mod/[id]/route.ts` (read-only Proxy zur ModDB).

### 2.4 Cloud-Pilot

In der lokalen Umgebung wurde kein ModDB-Cloud-Pilot mit HTTP/SQLite gefunden (Suche in `_tmp`, `_worktrees`, `IssuesFixes`, `projects` und den Referenz-Checkouts). Gefundene SQLite/PostgreSQL-Treffer stammen aus unabhängigen Referenzprojekten (`paperclip`), nicht aus dem ModDB-Pilot. Es wurde deshalb **kein paralleler Pilot** gebaut.

## 3. Blocker

| ID | Blocker | Nur durch |
|---|---|---|
| B1 | Keine echte ModDB-Session für die Website; der Launcher-Vertrag ist Electron-/Cookie-gebunden | Owner: Login oder autorisierte Cookie-Session bereitstellen, oder Gast-only freigeben und Schreiben zurückstellen |
| B2 | Kein PostgreSQL-Zugang (Instanz, `DATABASE_URL`, Credentials) | Owner: autorisierte PostgreSQL-Ressource bereitstellen |
| B3 | Cloud-Pilot-Diff liegt nicht lokal vor (HTTP/SQLite-Nachweis) | Owner: Diff (Pfad, Branch oder Patch) liefern oder bestätigen, dass er nicht wiederverwendet wird |

## 4. Präzise Übergabebedingung

Weiterarbeiten ist möglich, sobald **alle** Punkte erfüllt sind:

1. **Pilot-Diff** liegt lokal als anwendbarer Patch oder Branch vor (oder die ausdrückliche Entscheidung „nicht wiederverwenden").
2. **PostgreSQL** ist als autorisierte Instanz erreichbar, inklusive `DATABASE_URL` und Zugang ohne neue Ausgaben.
3. **Testkonten:** Zwei Konten sind verfügbar, die sich im Browser gegen die echte ModDB-Session anmelden können (oder eine freigegebene, autorisierte Test-Session), damit Gast-Lesen, Schreiben und Owner-Delete belegbar sind.

Danach: serverseitige Session-Tabelle in PostgreSQL, Cookie-Session, Gast-Lesen, Schreiben nur mit Sitzung, Delete nur für den Autor, Persistenz über Neustart, Browser-E2E mit zwei Konten.

## 5. Fail-closed-Stand

- Community-Schreibaktionen (`submitReview`, `postNote`) verlangen jetzt eine angemeldete Identität und eine nicht `ineligible` Community-Eligibility (`src/services/community.ts`, Test in `tests/services-mutations.test.ts`).
- Die Demo bleibt als Simulation gekennzeichnet; es werden keine echten Kommentare oder Bewertungen behauptet.
- Keine Änderung an API, Backend oder Rankingformel. Kein Push, Deploy oder Provisioning. Offizielles VS-Publishing bleibt unberührt.

## 6. Verifikation dieses Stands

- `pnpm typecheck` grün.
- `pnpm test`: 11 Testdateien, **122/122 Tests** (1 neuer Fail-closed-Test).

## 7. PT-BMD-010: Profil-Onboarding (2026-12-14)

- **Gebaut:** Nutzer-/Creator-Auswahl (`src/ui/domain/profile-type-choice.tsx`), PostgreSQL-Migration (`db/migrations/0001_account_profile.sql`), sessiongeschützter Endpunkt `GET/PUT /api/account/profile` (`src/services/profile-api.ts`).
- **Trennung:** Profiltyp ist kein Auth-Rollenmerkmal; keine Grants, keine Moderations- oder Publishing-Rechte. Account-ID ausschliesslich aus der verifizierten Session (`src/services/web-session.ts`), nie aus dem Body.
- **Ohne Provider/DB:** Der Endpunkt antwortet fail-closed mit 401 (keine Session) bzw. 503 (kein Profil-Speicher). Zwei Profiltypen, ungültiger Typ und Rechte-Isolation sind über einen isolierten Session-Resolver im Test belegt (`tests/profile-onboarding.test.ts`).
- **Offen:** echter Bismut-Web-Login (Provider konfigurieren) und Live-Persistenz gegen PostgreSQL; danach Browser-E2E mit zwei Konten.
