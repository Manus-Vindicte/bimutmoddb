/** Persönlicher Workspace: Library, Collections, Modpack Builder, Notifs. */
import type { ReleaseChannel } from "./project";

export interface LibraryEntry {
  projectId: string;
  addedAt: string;
  pinned?: boolean;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  description: string;
  kind: "user" | "curated";
  curatorId?: string;
  ownerHandle: string;
  projectIds: string[];
  visibility: "public" | "private";
  createdAt: string;
  updatedAt: string;
  coverHue: number;
}

export interface ModpackDraft {
  id: string;
  name: string;
  slug: string;
  projectIds: string[]; // Builder-Reihenfolge = Reihenfolge
  notes: string;
  locks: Record<string, { versionId?: string; pinned: boolean }>;
  updatedAt: string;
  createdAt: string;
  state: "draft" | "validated_with_warnings" | "ready" | "handoff_simulated";
}

export type ConflictKind =
  | "duplicate_module"
  | "incompatibility"
  | "missing_dependency";

export interface ConflictFlag {
  a: string; // Projektname A
  b: string; // Projektname B / fehlende Abhängigkeit
  kind: ConflictKind;
  note: string;
  severity: "error" | "warning";
}

export interface LauncherHandoff {
  id: string;
  modpackDraftId: string;
  at: string;
  state: "simulated" | "unavailable";
  detail: string;
}

export type NotificationKind =
  | "reply"
  | "follow"
  | "release"
  | "moderation"
  | "system";

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  actorId?: string;
  href?: string;
}
