/** Evidence-Fixtures (illustrativ) + Feature-Flags/Varianten für ungeklärte Policies. */
import type { EvidenceRecord } from "@/contracts/user";

export const FIXTURE_EVIDENCE: EvidenceRecord[] = [
  {
    id: "ev1", kind: "authorship", title: "Autorenschaft-Nachweis (illustrativ)",
    summary: "Vergleich von Commit-Historie und Signatur zeigen Übereinstimmung (Demo).",
    payload: { commits: 214, signedCommits: 214, match: true }, createdAt: "2026-11-18",
    projectId: "m16", creatorId: "u9", illustrative: true,
  },
  {
    id: "ev2", kind: "analysis_summary", title: "L2-Analyse: Erzvielfalt",
    summary: "Strukturprüfung abgeschlossen; Abhängigkeitsgraph konsistent.",
    payload: { level: 2, modules: 38, findings: 0 }, createdAt: "2026-11-22",
    projectId: "m4", illustrative: true,
  },
  {
    id: "ev3", kind: "analysis_summary", title: "L3-Analyse: Grubenlampe Plus",
    summary: "Verhaltenspfade: keine Netzwerkanfragen, Datei-Zugriffe nur Spielverzeichnis.",
    payload: { level: 3, networkCalls: 0, fsPaths: 6 }, createdAt: "2026-11-20",
    projectId: "m1", illustrative: true,
  },
  {
    id: "ev4", kind: "scan_report", title: "Scan-Report: unklarer Ruf (Demo-Fall)",
    summary: "Ein Scan meldete verdächtige Muster; Ergebnis ist UNKLAR, nicht bestätigt.",
    payload: { confidence: "unknown", status: "unclear" }, createdAt: "2026-11-29",
    projectId: "m7", illustrative: true,
  },
  {
    id: "ev5", kind: "authorship", title: "ModDB-Autor-ID-Ownership (illustrativ)",
    summary: "Einmalkennung bestätigt Verbindung zwischen Legacy-Autor-ID und Bismut-Konto.",
    payload: { moddbAuthorId: "AD-1180", state: "verified" }, createdAt: "2026-10-12",
    creatorId: "u1", illustrative: true,
  },
];

/** Alternative Fixtures für ungeklärte Community-Eligibility (PT Wave 3.1). */
export const COMMUNITY_ELIGIBILITY_VARIANTS = [
  { key: "eligible", label: "Eligibility: bestätigt", note: "VS-Lizenz verifiziert, ModDB-Autor-ID verifiziert." },
  { key: "undetermined", label: "Eligibility: ungeklärt", note: "Keine der beiden Identitäten verifiziert — Policy offen." },
  { key: "ineligible", label: "Eligibility: nicht gegeben", note: "Verifizierung fehlgeschlagen; Policy offen." },
] as const;
