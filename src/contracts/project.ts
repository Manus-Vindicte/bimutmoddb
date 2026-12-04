/** Projekt-Domain (Mods, Modpacks, Collections). PROVISIONAL (D-001). */
import type { Capability, CapabilityState, Revision } from "./common";
import type { Review, CommunityNote } from "./review";

export type { Capability, CapabilityState } from "./common";

export const PROJECT_KINDS = ["mod", "modpack", "collection"] as const;
export type ProjectKind = (typeof PROJECT_KINDS)[number];

export type ProjectStatus =
  | "published"
  | "draft"
  | "awaiting_validation"
  | "unpublished"
  | "quarantined";

export type ReleaseChannel = "stable" | "beta" | "alpha";

export interface ProjectSummary {
  id: string;
  slug: string;
  kind: ProjectKind;
  name: string;
  summary: string;
  ownerId: string;
  teamId?: string;
  categories: string[]; // Taxonomy-IDs
  tags: string[]; // Taxonomy-IDs
  loaders: string[];
  gameVersions: string[];
  downloads: number;
  reviewCount: number;
  /** Anteil positiver Reviews 0..1; null = Cold Start (zu wenige Reviews). */
  positiveRate: number | null;
  popularity: number; // 0..100 Read-Model, siehe services/ranking.ts
  popularityNote: string; // transparente Herleitung
  createdAt: string;
  updatedAt: string;
  coverHue: number;
  status: ProjectStatus;
  license: string;
}

export interface ProjectVersion extends Revision {
  id: string;
  projectId: string;
  version: string;
  channel: ReleaseChannel;
  changelog: string;
  loader?: string;
  gameVersions: string[];
  downloadSize: string;
  createdAt: string;
}

export type DependencyKind = "required" | "optional" | "embedded" | "conflicting";

export interface DependencyRef {
  name: string;
  kind: DependencyKind;
  projectId?: string;
  versionRange?: string;
  note?: string;
}

export interface GalleryItem {
  id: string;
  caption: string;
  /** true = Missing-Media-Zustand (dargestellt, nicht erfunden). */
  missing?: boolean;
}

export type SourceKind = "github" | "website" | "forum" | "other";

export interface SourceLink {
  id: string;
  label: string;
  kind: SourceKind;
  url: string;
  verified: boolean;
}

export interface IntelligenceSummary {
  /** Analyseplan-Ebene L0–L5; 0 = not assessed. */
  level: 0 | 1 | 2 | 3 | 4 | 5;
  state: "not_assessed" | "done" | "partial" | "budget_blocked" | "pending";
  assessedAt?: string;
  notes: string[];
  illustrative: true;
}

export interface ExternalLink {
  label: string;
  kind: "download" | "homepage" | "issues" | "wiki";
  state: "available" | "missing" | "simulated";
}

export interface ProjectDetail extends ProjectSummary, Revision {
  description: string[]; // Absätze
  versions: ProjectVersion[];
  dependencies: DependencyRef[];
  gallery: GalleryItem[];
  sources: SourceLink[];
  capabilities: Capability[];
  intelligence: IntelligenceSummary;
  externalLinks: ExternalLink[];
  reviewThread: Review[];
  notes: CommunityNote[];
  readmeState: "available" | "missing";
}

export interface CatalogFilters {
  kinds?: ProjectKind[];
  categories?: string[];
  tags?: string[];
  loaders?: string[];
  gameVersions?: string[];
  include?: string[];
  exclude?: string[];
  sort?: SortKey;
  query?: string;
  page?: number;
  pageSize?: number;
}

export type SortKey =
  | "popularity"
  | "downloads"
  | "reviews"
  | "recent"
  | "updated"
  | "alphabetical";

export interface Facets {
  kinds: { value: ProjectKind; count: number }[];
  categories: { value: string; count: number }[];
  loaders: { value: string; count: number }[];
  gameVersions: { value: string; count: number }[];
  tags: { value: string; count: number }[];
}
