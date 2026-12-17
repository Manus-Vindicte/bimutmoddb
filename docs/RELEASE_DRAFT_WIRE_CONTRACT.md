# Kanonischer Privater Release-Draft-Wire-Vertrag (Übergabe an Launcher)

**Kanonischer Basis-Endpunkt:** `/api/studio/release-drafts` (keine zweite API)  
**Golden Fixture:** `tests/fixtures/release-draft-golden.json`  
**Auth & Isolation:** Eigentümer-ID stammt ausschließlich aus verifizierter Bismut-Web-Session (`401` ohne Session, `503` ohne PostgreSQL-Pool). Kein öffentlicher Lese-/Suchzugriff, keine ZIP-Uploads, kein Publish durch Sync.

## Routen & Wire-Shapes
1. **`POST /api/studio/release-drafts`** (Anlage)
   - Request (strict): `{ title, version, changelog?, gameVersions?, packageSha256?, clientRequestId?, externalModId?, externalMappingVerified? }`
   - Antwort `201`: `{ draft: { draftId, ownerAccountId, visibility: "private", state: "draft", title, version, changelog, gameVersions, packageSha256, externalModId, externalReleaseId: null, externalMappingVerified, publicMirrorEligible: false, revisionHash, createdAt, updatedAt } }`
   - Fehler: `400` (unbekannte/privilegierte Felder, unverifizierte `externalModId`, ungültiges Versionsformat), `401`, `409` (Duplikat `(ownerAccountId, title, version)`), `503`.
2. **`GET /api/studio/release-drafts`** & **`GET /api/studio/release-drafts/[id]`** (Lesen, nur Eigentümer)
   - Antwort `200`: `{ drafts }` bzw. `{ draft }`; Fremd-Owner erhält **`404`**.
3. **`PATCH /api/studio/release-drafts/[id]`** (Metadaten-Sync mit optimistischer Nebenläufigkeit)
   - Request (strict, mind. 1 Metadatenfeld): `{ title?, version?, changelog?, gameVersions?, packageSha256?, expectedRevisionHash? }`
   - Antwort `200`: `{ draft }` mit neuem `revisionHash` (`state` bleibt unverändert, kein Publish).
   - **Konkurrierende Änderung:** Weicht `expectedRevisionHash` vom gespeicherten `revisionHash` ab, antwortet der Handler mit **`409`** (`{ error, code: "revision_conflict", currentRevisionHash }`) — kein stilles Überschreiben.

## Offen benannte reale Lücken (bewusst nicht erfunden)
1. **`clientRequestId` noch nicht in SQL persistiert:** Das Feld wird im `POST`-Schema validiert, aber `0003_release_draft.sql` hat noch keine `client_request_id`-Spalte/Unique-Constraint (Duplikaterkennung läuft aktuell über `(ownerAccountId, title, version)`).
2. **`expectedRevisionHash` derzeit optional:** Clients ohne `expectedRevisionHash` überschreiben noch ohne Guard; für strikten Multi-Client-Betrieb sollte der Launcher `expectedRevisionHash` bei jedem `PATCH` mitsenden.
3. **Auth & DB:** `resolveVerifiedAccountId` bleibt produktiv fail-closed (`401`), bis Bismut-Web-Auth und PostgreSQL konfiguriert sind.
