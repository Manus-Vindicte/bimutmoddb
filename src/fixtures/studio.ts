/** Studio-Fixtures: Drafts, Releases, Receipts, Integrationen, Teams. */
import type {
  AnalyticsReadModel, Draft, IntegrationState, ReleaseRecord, StudioTeam,
} from "@/contracts/studio";

/** Creator-Perspektive der Demo: Adelheid Steinmetzin (u1). */
export const DEMO_CREATOR_ID = "u1";

export const FIXTURE_DRAFTS: Draft[] = [
  {
    id: "d1", name: "Grubenlampe Plus 1.7 (WIP)", slug: "grubenlampe-plus-1-7-wip",
    kind: "mod", importKind: "native",
    sections: [
      { key: "basics", done: true, missing: [] },
      { key: "description", done: true, missing: [] },
      { key: "media", done: false, missing: ["Galeriebild 3 (Lichtmodi)"] },
      { key: "releases", done: true, missing: [] },
      { key: "legal", done: false, missing: ["Lizenzbestätigung für neue Sound-Assets"] },
    ],
    completion: 78, state: "draft", updatedAt: "2026-11-29", createdAt: "2026-11-10",
    description: "Entwurf für 1.7: neue Hackerl-Varianten und Ruß-Partikel.",
    summary: "Wiederaufladbare Grubenlampen — Version 1.7 Entwurf.",
  },
  {
    id: "d2", name: "Steinschrift Import (Kuratordatei)", slug: "steinschrift-import",
    kind: "mod", importKind: "normalized_import",
    sections: [
      { key: "basics", done: true, missing: [] },
      { key: "description", done: false, missing: ["Absätze fehlen"] },
      { key: "media", done: false, missing: ["Kein Bildmaterial in Import"] },
      { key: "releases", done: false, missing: ["Version aus Importdatei übernehmen"] },
      { key: "legal", done: true, missing: [] },
    ],
    completion: 42, state: "draft", updatedAt: "2026-11-18", createdAt: "2026-11-05",
    description: "Normalisierter Import aus Fremdformat — getrennt von nativer Quelle (PT 3.3).",
    summary: "Import-Normalisierung: Steinschrift aus Archivdatei.",
  },
  {
    id: "d3", name: "Winterpack Licht & Wärme", slug: "winterpack-licht-waerme",
    kind: "modpack", importKind: "native",
    sections: [
      { key: "basics", done: true, missing: [] },
      { key: "description", done: false, missing: ["Kuratiertext"] },
      { key: "media", done: true, missing: [] },
      { key: "releases", done: false, missing: ["Manifest-Abnahme"] },
      { key: "legal", done: true, missing: [] },
    ],
    completion: 64, state: "in_review", updatedAt: "2026-11-27", createdAt: "2026-11-15",
    description: "Modpack-Entwurf mit Licht- und Wärmemods.",
    summary: "Modpack: Licht & Wärme für Wintergruppen.",
  },
];

export const FIXTURE_RELEASES: ReleaseRecord[] = [
  {
    id: "r1", draftId: "d1", version: "1.6.0", channel: "stable", state: "published",
    validation: { issues: [], partsOk: ["basics", "description", "media", "releases", "legal"], partsFailed: [], unknown: [] },
    receipts: [
      { target: "bismut-moddb", state: "ok", detail: "Release 1.6.0 registriert (Demo-Quittung).", at: "2026-11-19T10:00:00Z", illustrative: true },
      { target: "github", state: "ok", detail: "Tag v1.6.0 angelegt (Demo-Quittung).", at: "2026-11-19T10:02:00Z", illustrative: true },
    ],
    htmlExportAvailable: true, createdAt: "2026-11-18", updatedAt: "2026-11-19",
  },
  {
    id: "r2", draftId: "d1", version: "1.5.2", channel: "stable", state: "published",
    validation: { issues: [], partsOk: ["basics", "description", "releases", "legal"], partsFailed: [], unknown: ["media-Scan"] },
    receipts: [{ target: "bismut-moddb", state: "ok", detail: "Release 1.5.2 registriert (Demo-Quittung).", at: "2026-09-30T09:00:00Z", illustrative: true }],
    htmlExportAvailable: true, createdAt: "2026-09-29", updatedAt: "2026-09-30",
  },
  {
    id: "r3", draftId: "d2", version: "1.3.1", channel: "beta", state: "issues",
    validation: {
      issues: [
        { code: "MEDIA_MISSING", severity: "error", message: "Kein Bildmaterial im Import-Paket.", part: "media" },
        { code: "DESC_EMPTY", severity: "warning", message: "Beschreibung hat nur einen Absatz.", part: "description" },
        { code: "SCAN_UNKNOWN", severity: "info", message: "Teilergebnis unbekannt: Signaturprüfung stand aus.", part: "releases" },
      ],
      partsOk: ["basics", "legal"], partsFailed: ["media"], unknown: ["releases/scan"],
    },
    receipts: [{ target: "modrinth", state: "error", detail: "Publishing abgelehnt: Validierung unbestanden (Demo-Quittung).", at: "2026-11-20T14:30:00Z", illustrative: true }],
    htmlExportAvailable: false, createdAt: "2026-11-19", updatedAt: "2026-11-20",
  },
  {
    id: "r4", draftId: "d3", version: "1.0.0-rc1", channel: "beta", state: "blocked",
    validation: {
      issues: [{ code: "BUDGET_BLOCKED", severity: "warning", message: "L3-Analyse überspringt — Budget blockiert (Demo).", part: "releases" }],
      partsOk: ["basics", "media"], partsFailed: ["releases"], unknown: [],
    },
    receipts: [],
    htmlExportAvailable: false, createdAt: "2026-11-26", updatedAt: "2026-11-27",
  },
];

export const FIXTURE_INTEGRATIONS: IntegrationState[] = [
  { kind: "github", label: "GitHub", state: "connected", detail: "Repo verknüpft: Releases-Tags aktiv (Demo)." },
  { kind: "patronite", label: "Patronite", state: "not_connected", detail: "Keine Verknüpfung eingerichtet." },
  { kind: "crowdin", label: "Crowdin", state: "error", detail: "Letzter Sync fehlgeschlagen: 429 (Demo-Verhalten)." },
];

export const FIXTURE_STUDIO_TEAM: StudioTeam = {
  id: "st1", name: "Grubenlicht Kollektiv", slug: "grubenlicht-kollektiv",
  members: [
    { userId: "u1", role: "owner" }, { userId: "u3", role: "maintainer" },
    { userId: "u10", role: "contributor" }, { userId: "u6", role: "invited" },
  ],
  grants: [
    { projectId: "m1", role: "owner" }, { projectId: "m9", role: "maintainer" },
    { projectId: "m4", role: "contributor" },
  ],
};

export const FIXTURE_ANALYTICS: AnalyticsReadModel[] = [
  {
    projectId: "m1", window: "30d",
    downloadsSeries: [420, 512, 488, 610, 590, 655, 700, 688, 720, 801],
    reviewsSeries: [2, 0, 1, 3, 1, 2, 4, 1, 2, 3],
    topSources: [{ label: "Direkt/Bismut Launcher", share: 0.52 }, { label: "Suche", share: 0.28 }, { label: "Kollektionen", share: 0.2 }],
    note: "Privat, illustrativ — keine realen Zahlen (PT 3.3).",
  },
  {
    projectId: "m9", window: "30d",
    downloadsSeries: [180, 210, 240, 205, 260, 300, 288, 310, 340, 355],
    reviewsSeries: [1, 1, 0, 2, 1, 0, 1, 2, 0, 1],
    topSources: [{ label: "Suche", share: 0.44 }, { label: "Geschichten-Spielkiste", share: 0.36 }, { label: "Direkt", share: 0.2 }],
    note: "Privat, illustrativ.",
  },
];
