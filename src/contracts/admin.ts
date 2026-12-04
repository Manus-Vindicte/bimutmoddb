/** Admin / Intelligence / Moderation. PROVISIONAL (D-001). */

export type AppealState = "open" | "accepted" | "rejected";

export interface Appeal {
  id: string;
  subjectLabel: string;
  subjectKind: "review" | "note" | "project" | "user";
  statement: string;
  createdAt: string;
  state: AppealState;
  decidedAt?: string;
}

export type SecuritySeverity = "low" | "medium" | "high" | "critical";
export type SecurityState = "triage" | "investigating" | "mitigated" | "closed";

export interface SecurityCase {
  id: string;
  title: string;
  severity: SecuritySeverity;
  state: SecurityState;
  evidenceIds: string[];
  createdAt: string;
  note: string;
}

export type JobLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type JobState =
  | "queued"
  | "running"
  | "done"
  | "failed"
  | "budget_blocked"
  | "not_assessed"
  | "cache_hit";

export interface IntelligenceJob {
  id: string;
  target: string; // Projektname
  projectId?: string;
  level: JobLevel;
  state: JobState;
  resultSummary?: string;
  cacheHit?: boolean;
  costNote?: string;
  createdAt: string;
}

export interface SourceRecord {
  id: string;
  label: string;
  kind: "github" | "website" | "forum" | "mirror";
  url: string;
  trust: "verified" | "unverified" | "quarantined";
  lastCheckedAt: string;
}

export interface TaxonomyEntry {
  id: string;
  kind: "category" | "tag";
  label: string;
  slug: string;
  usageCount: number;
  state: "active" | "deprecated";
}

export interface AnalysisPlan {
  level: JobLevel;
  label: string;
  description: string;
  typicalCost: string; // illustrativ
  state: "available" | "blocked" | "not_assessed";
}
