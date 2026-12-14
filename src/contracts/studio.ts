/** Creator Studio: Drafts, Releases, Publishing, Analytics, Teams, Integrationen. */

export type DraftSectionKey = "basics" | "description" | "media" | "releases" | "legal";

export interface DraftSection {
  key: DraftSectionKey;
  done: boolean;
  missing: string[];
}

/** Paket-Metadaten für die lokale Konzept-Einspeisung im Browser. */
export interface LocalPackageAsset {
  id: string;
  filename: string;
  size: number;
  mediaType: string;
  sha256: string;
  storage: "browser-local";
  addedAt: string;
}

export interface Draft {
  id: string;
  name: string;
  slug: string;
  kind: "mod" | "modpack";
  importKind: "native" | "normalized_import"; // getrennte Quellen (PT 3.3)
  sections: DraftSection[];
  completion: number; // 0..100
  state: "draft" | "in_review" | "ready";
  updatedAt: string;
  createdAt: string;
  description: string;
  summary: string;
  packageAsset?: LocalPackageAsset;
}

export interface ValidationIssue {
  code: string;
  severity: "error" | "warning" | "info";
  message: string;
  part: string;
}

export interface ValidationReport {
  issues: ValidationIssue[];
  partsOk: string[];
  partsFailed: string[];
  unknown: string[]; // unbekannte Teilergebnisse werden dargestellt (PT 3.3)
}

export type PublishTarget = "bismut-moddb" | "github" | "modrinth";

export interface PublishReceipt {
  target: PublishTarget;
  state: "ok" | "partial" | "error" | "unknown";
  detail: string;
  at: string;
  illustrative: true;
}

export type ReleaseState =
  | "validating"
  | "validated"
  | "issues"
  | "published"
  | "blocked";

export interface ReleaseRecord {
  id: string;
  draftId: string;
  version: string;
  channel: "stable" | "beta" | "alpha";
  state: ReleaseState;
  validation: ValidationReport;
  receipts: PublishReceipt[];
  htmlExportAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationState {
  kind: "github" | "patronite" | "crowdin";
  label: string;
  state: "connected" | "not_connected" | "error";
  detail: string;
}

export interface AnalyticsReadModel {
  projectId: string;
  window: "7d" | "30d" | "90d";
  downloadsSeries: number[];
  reviewsSeries: number[];
  topSources: { label: string; share: number }[];
  note: string; // privat, illustrativ
}

export interface StudioTeamMember {
  userId: string;
  role: "owner" | "maintainer" | "contributor" | "invited";
}

export interface StudioTeam {
  id: string;
  name: string;
  slug: string;
  members: StudioTeamMember[];
  grants: { projectId: string; role: string }[];
}

/** Strukturprüfung eines importierten Modpakets (PT-BMD-012). */
export interface ModInfoSummary {
  modid: string;
  name: string;
  version: string;
  type: string;
}

export interface PackageStructureReport {
  kind: "zip" | "dll";
  fileCount: number;
  uncompressedBytes: number;
  modInfo: ModInfoSummary | null;
  issues: ValidationIssue[];
  /** true, wenn kein Befund der Stufe "error" vorliegt. */
  ok: boolean;
}
