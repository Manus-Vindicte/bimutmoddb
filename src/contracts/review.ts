/** Community: Reviews, +1, Notes, Meldungen. PROVISIONAL (D-001). */

/** Verpflichtende, anklickbar passende Gründe einer Review (PT Wave 3.2). */
export const REVIEW_REASONS = [
  "works",
  "quality",
  "performance",
  "docs",
  "support",
  "fair_terms",
] as const;
export type ReviewReason = (typeof REVIEW_REASONS)[number];

export type ReviewRating = 1 | 2 | 3 | 4 | 5;

export interface Review {
  id: string;
  projectId: string;
  authorId: string;
  createdAt: string;
  rating: ReviewRating;
  /** Mindestens ein Grund ist Pflicht — Validation im Service (Wave 3.2). */
  reasons: ReviewReason[];
  body?: string;
  revision: number;
  edits: number;
  creatorReply?: { body: string; createdAt: string };
  plusOnes: number;
}

export type NoteKind = "correction" | "compatibility" | "heads_up";
export type NoteStatus = "visible" | "flagged" | "withdrawn";

export interface CommunityNote {
  id: string;
  projectId: string;
  authorId: string;
  createdAt: string;
  kind: NoteKind;
  body: string;
  status: NoteStatus;
  helpful: number;
}

export type ReportKind = "review" | "note" | "project" | "user";
export type ReportReason =
  | "spam"
  | "offensive"
  | "wrong_category"
  | "stolen_work"
  | "security"
  | "other";

export interface ReportItem {
  id: string;
  kind: ReportKind;
  subjectId: string;
  subjectLabel: string;
  reason: ReportReason;
  detail?: string;
  createdAt: string;
  state: "open" | "resolved" | "escalated";
  queue: "low" | "normal" | "high";
}
