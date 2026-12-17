/**
 * Wiederholbarer Zwei-Eigentümer-Runner für bestehende lokale PostgreSQL-Umgebungen.
 * Provisioniert NICHTS: ohne gesetzte DATABASE_URL endet er sauber mit Hinweis.
 */
import { execFileSync } from "node:child_process";

if (!process.env.DATABASE_URL) {
  console.log(JSON.stringify({
    mode: "isolated-only",
    pgRoundtrip: "skipped_no_database_url",
    note: "Kein laufendes lokales PostgreSQL (DATABASE_URL ungesetzt); isolierter Zwei-Eigentümer-Test läuft über Vitest.",
  }));
  process.exit(0);
}

execFileSync(process.execPath, ["tools/qualify-pg-manifests.mjs"], { stdio: "inherit" });
