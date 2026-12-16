# Deterministischer Entwicklungsplan — DB Analyst (Read-Only Kataloganalyse)

**Worktree / Basis:** `C:\Project Development\_worktrees\bismut-moddb-web-db-analyst` (`feat/db-analyst-read-only`, Basis `af1202a`)  
**Abgrenzung:**
- Nur **lesende Kataloganalyse** auf Basis des bestehenden Anego-Katalog-Fetch/Cache (`src/services/vintage-moddb.ts`, keine zweite Datenpipeline).
- Strikt getrennt von privaten Release-Entwürfen (`feat/pg-modpack-manifests`), Modpack-Manifesten und dem Editorial-Redesign im Haupt-Checkout.
- Launcher-T3-Run 366 owns den deterministischen Publish-/KI-Adapter-Vertrag; hier wird nur die lesende Katalog-Zusatzanalyse mit austauschbarem Stub-Vertrag umgesetzt.

---

## Schritt 1 — Lokaler Read-Only Slice mit öffentlichen Fixtures & KI-Stub
- **Ausgangsversion / Testdaten:** Commit `af1202a`; kleine öffentliche Fixture-Einträge (`Alegacy SteamWorks`, `ArcanumLib`, mehrdeutiger Kandidat, Prompt-Injection-Beschreibung).
- **Vertrag & Invarianten (`src/contracts/db-analyst.ts`, `src/services/db-analyst.ts`):**
  1. Originaldaten (`original`) bleiben vollständig unverändert.
  2. Tag-Normalisierung (`normalizedTags`) sortiert und dedupliziert deterministisch.
  3. Deklarierte Abhängigkeiten (`declaredDependencies`) stammen ausschließlich aus strukturierten offiziellen Feldern oder verifiziertem `modinfo`.
  4. KI-Funde (`extractedHints`) liegen strikt getrennt mit genauer Belegstelle (`evidenceQuote`, wortwörtlich im Quelltext verifiziert), Quelle/Releasereferenz (`description` | `changelog`, `releaseId`, `version`) und Typ (`required` | `optional` | `mentioned` | `unclear`).
  5. Abgleich nur über exakte Katalog-ID (`modid` oder exakter `modidstr`-Treffer); unbekannte/mehrdeutige IDs bleiben `unresolved` bzw. `ambiguous` und werden nie erfunden oder still zugeordnet. `autoActionAllowed` ist immer `false`.
  6. Quelltext gilt als untrusted; kein Toolzugriff; striktes Zod-Schema. Bad JSON, erfundene/fehlende Belege und Prompt-Injection-Fixtures schlagen **fail closed** fehl (`analysisStatus: "failed_closed"`, `extractedHints: []`), während Originaldaten, normalisierte Tags und normale Katalogsuche nutzbar bleiben.
  7. Deduplizierung pro Quellversion/SHA-256-Hash (`sourceHash`).
- **Ausführbarer Test:** `pnpm typecheck && pnpm exec vitest run tests/db-analyst.test.ts --maxWorkers=4 && pnpm build`.
- **Binäres Abnahmekriterium:** `tsc --noEmit` = 0 Fehler, alle Tests in `tests/db-analyst.test.ts` grün, `next build` fehlerfrei, 0 reale Modellcalls, 0 Massenläufe.
- **Evidence:** Vitest-, Typecheck- und Build-Ausgabe + lokaler Commit-SHA im Worktree.
- **Stop-Bedingung:** Fehler in Schema, Fail-Closed-Tests oder Build → vor Commit beheben; kein Push, Merge, Deploy oder Kosten.

## Schritt 2 — Anbindung an gemeinsamen KI-Adapter-Vertrag (nach Launcher-T3-Run 366)
- **Ausgangsversion:** Nach Schritt 1 + freigegebenem Adapter-Vertrag aus Launcher-T3-Run 366.
- **Ziel:** `DbAnalystExtractor`-Interface an den gemeinsamen Adapter-Vertrag koppeln (weiterhin ohne Massenlauf, ohne private Daten/ZIPs, ohne automatische Aktionen).
- **Stop-Bedingung:** Abhängig vom Abschluss von Launcher-T3-Run 366.
