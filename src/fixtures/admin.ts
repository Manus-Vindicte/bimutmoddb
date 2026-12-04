/** Admin-/Intelligence-Fixtures: Queue, Appeals, Security, Jobs, Quellen, Taxonomie. */
import type {
  AnalysisPlan, Appeal, IntelligenceJob, SecurityCase, SourceRecord, TaxonomyEntry,
} from "@/contracts/admin";
import type { ReportItem } from "@/contracts/review";

export const FIXTURE_REPORTS: ReportItem[] = [
  { id: "rp1", kind: "note", subjectId: "cn5", subjectLabel: "Note auf Bergbau-Bohrer", reason: "offensive", detail: "Tonfall im Note-Kontext.", createdAt: "2026-11-29", state: "open", queue: "normal" },
  { id: "rp2", kind: "review", subjectId: "rv12", subjectLabel: "Review auf Steinschrift", reason: "security", detail: "Behauptet Quest-Blockade — prüfenswert.", createdAt: "2026-11-28", state: "open", queue: "high" },
  { id: "rp3", kind: "project", subjectId: "m15", subjectLabel: "Glasbläserei", reason: "wrong_category", createdAt: "2026-11-25", state: "open", queue: "low" },
  { id: "rp4", kind: "user", subjectId: "u12", subjectLabel: "Gastforscher Emil", reason: "spam", detail: "Serie kurzer Reviews mit gleichem Wortlaut.", createdAt: "2026-11-24", state: "escalated", queue: "high" },
  { id: "rp5", kind: "note", subjectId: "cn3", subjectLabel: "Note auf Erweiterte Landwirtschaft", reason: "other", createdAt: "2026-11-20", state: "resolved", queue: "low" },
];

export const FIXTURE_APPEALS: Appeal[] = [
  { id: "ap1", subjectLabel: "Review rv12 (Steinschrift)", subjectKind: "review", statement: "Der Fehler ist real, ich habe ihn in Kapitel 3 reproduziert. Bitte re-prüfen.", createdAt: "2026-11-27", state: "open" },
  { id: "ap2", subjectLabel: "Note cn9 (Karawanen)", subjectKind: "note", statement: "Ich habe die Note selbst zurückgezogen, die Meldung ist damit gegenstandslos.", createdAt: "2026-11-26", state: "open" },
  { id: "ap3", subjectLabel: "Projekt Meldung rp3", subjectKind: "project", statement: "Glasbläserei ist korrekt kategorisiert (Bauen & Deko).", createdAt: "2026-11-22", state: "rejected", decidedAt: "2026-11-23" },
];

export const FIXTURE_SECURITY_CASES: SecurityCase[] = [
  { id: "sc1", title: "Verdacht auf exfiltrierende Netzwerkrufe (Demo)", severity: "high", state: "investigating", evidenceIds: ["ev4"], createdAt: "2026-11-29", note: "Nur Demo-Fall: Im Konzept werden Netzwerkpfade als Beweis referenziert." },
  { id: "sc2", title: "Stolen-Work-Meldung: Treppenbaukasten", severity: "medium", state: "mitigated", evidenceIds: ["ev1"], createdAt: "2026-11-18", note: "Vergleichsdateien liegen als illustrative Evidence vor." },
  { id: "sc3", title: "Falsche Freigabe-Angabe in Metadaten", severity: "low", state: "closed", evidenceIds: [], createdAt: "2026-11-05", note: "Korrigiert nach Rückfrage." },
];

export const FIXTURE_JOBS: IntelligenceJob[] = [
  { id: "ij1", target: "Grubenlampe Plus", projectId: "m1", level: 3, state: "done", resultSummary: "L1–L3 bestanden; keine Netzwerkpfade.", cacheHit: true, costNote: "Cache-Treffer — Budget unverändert.", createdAt: "2026-11-20" },
  { id: "ij2", target: "Erzvielfalt: Tiefenadern", projectId: "m4", level: 2, state: "done", resultSummary: "L2 abgeschlossen, L3 offen.", createdAt: "2026-11-22" },
  { id: "ij3", target: "Industrie: Schmelzpunkt", projectId: "p3", level: 4, state: "budget_blocked", resultSummary: "Budget des Quartals aufgebraucht (Demo).", costNote: "L4 verbrauchte 80 % des Budgets.", createdAt: "2026-11-27" },
  { id: "ij4", target: "Sattlerei", projectId: "m10", level: 0, state: "not_assessed", createdAt: "2026-11-01" },
  { id: "ij5", target: "Werkbank-Automatik", projectId: "m14", level: 2, state: "running", createdAt: "2026-12-01" },
  { id: "ij6", target: "Nachtwache", projectId: "m17", level: 1, state: "failed", resultSummary: "Fehler bei Signaturprüfung — wiederholbar (Demo).", createdAt: "2026-11-24" },
];

export const FIXTURE_ANALYSIS_PLAN: AnalysisPlan[] = [
  { level: 0, label: "L0 — nicht bewertet", description: "Noch kein Analyseplan angewendet.", typicalCost: "—", state: "not_assessed" },
  { level: 1, label: "L1 — Metadaten", description: "Beschreibung, Lizenz, Freigaben, Kategorien prüfen.", typicalCost: "gering", state: "available" },
  { level: 2, label: "L2 — Struktur", description: "Datei- und Modulstruktur, Abhängigkeitsgraph.", typicalCost: "moderat", state: "available" },
  { level: 3, label: "L3 — Verhalten", description: "Pfadanalyse: Netzwerk, Dateisystem, Freigaben.", typicalCost: "hoch", state: "available" },
  { level: 4, label: "L4 — Verhaltensprobe", description: "Sandbox-Ausführung mit Beobachtung (im Konzept simuliert).", typicalCost: "hoch", state: "blocked" },
  { level: 5, label: "L5 — Tiefenprüfung", description: "Manuelle Prüfung durch Security-Team.", typicalCost: "sehr hoch", state: "available" },
];

export const FIXTURE_SOURCES: SourceRecord[] = [
  { id: "src1", label: "GitHub — Grubenlampe Plus", kind: "github", url: "https://example.invalid/grubenlampe", trust: "verified", lastCheckedAt: "2026-11-29" },
  { id: "src2", label: "Spiegelserver A", kind: "mirror", url: "https://example.invalid/mirror-a", trust: "unverified", lastCheckedAt: "2026-11-26" },
  { id: "src3", label: "Spiegelserver B", kind: "mirror", url: "https://example.invalid/mirror-b", trust: "quarantined", lastCheckedAt: "2026-11-19" },
  { id: "src4", label: "Projektwebseite Steinschrift", kind: "website", url: "https://example.invalid/steinschrift", trust: "verified", lastCheckedAt: "2026-11-30" },
  { id: "src5", label: "Diskussionsforum", kind: "forum", url: "https://example.invalid/forum", trust: "unverified", lastCheckedAt: "2026-11-27" },
];

export const FIXTURE_TAXONOMY_ADMIN: TaxonomyEntry[] = [
  { id: "cat-lighting", kind: "category", label: "Licht & Stimmung", slug: "licht", usageCount: 4, state: "active" },
  { id: "cat-machinery", kind: "category", label: "Maschinen & Technik", slug: "maschinen", usageCount: 5, state: "active" },
  { id: "cat-old", kind: "category", label: "Altbestand", slug: "altbestand", usageCount: 1, state: "deprecated" },
  { id: "tag-hardcore", kind: "tag", label: "Hardcore", slug: "hardcore", usageCount: 2, state: "active" },
  { id: "tag-story", kind: "tag", label: "Geschichten", slug: "geschichte", usageCount: 3, state: "active" },
];
