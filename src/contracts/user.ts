/** Personen, Identitäten, Teams, Trust, Evidence. PROVISIONAL (D-001). */

export type PersonKind = "player" | "creator" | "team_member" | "moderator";

export interface UserProfile {
  id: string;
  handle: string; // eindeutig, lowercase
  displayName: string;
  kind: PersonKind;
  joinedAt: string;
  bio?: string;
  avatarHue: number;
}

/** Trust ist illustrativ (D-009): keine Schwellenwerte, keine Automatik. */
export interface TrustFactor {
  label: string;
  value: string;
  illustrative: true;
}

export interface TrustSignals {
  level: "established" | "emerging" | "new" | "unassessed";
  factors: TrustFactor[];
  note: string;
}

export type LinkedServiceKind =
  | "github"
  | "vintagestory"
  | "patronite"
  | "crowdin"
  | "moddb_author";

export interface LinkedService {
  kind: LinkedServiceKind;
  label: string;
  state: "linked" | "unverified" | "missing" | "pending" | "verified";
  note?: string;
}

export interface CreatorProfile extends UserProfile {
  projects: string[]; // Projekt-IDs
  projectsTotalDownloads: number;
  stats: {
    mods: number;
    modpacks: number;
    collections: number;
    avgRating: number | null;
    responseRate: number | null;
  };
  trust: TrustSignals;
  linkedServices: LinkedService[];
  publicEvidence: string[]; // Evidence-IDs
}

export interface TeamMember {
  userId: string;
  role: "owner" | "maintainer" | "contributor";
}

export interface TeamProfile {
  id: string;
  slug: string;
  name: string;
  bio: string;
  foundedAt: string;
  members: TeamMember[];
  projects: string[];
  avatarHue: number;
}

export type EvidenceKind =
  | "authorship"
  | "scan_report"
  | "security_case"
  | "analysis_summary";

export interface EvidenceRecord {
  id: string;
  kind: EvidenceKind;
  title: string;
  summary: string;
  payload: Record<string, string | number | boolean>;
  createdAt: string;
  projectId?: string;
  creatorId?: string;
  /** Jeder Beweis ist illustrativ — Demo. */
  illustrative: true;
}

export interface PublicEvidenceRef {
  evidenceId: string;
  label: string;
}
