import type { ProjectSummary } from "./project";

export type DiscoveryPerspective = "community" | "editorial";
export type ExperienceSentiment = "positive" | "tradeoff";

export interface PlayerAspect {
  key: "reliability" | "performance" | "support" | "fit";
  label: string;
  positive: number;
  total: number;
}

export interface PlayerExperience {
  id: string;
  projectId: string;
  sentiment: ExperienceSentiment;
  aspect: PlayerAspect["key"];
  summary: string;
  count: number;
}

export interface PlayerRecommendation {
  id: string;
  title: string;
  rationale: string;
  perspective: DiscoveryPerspective;
  items: ProjectSummary[];
}

export interface CommunityRanking {
  id: string;
  title: string;
  description: string;
  order: number;
  signal: "favorite" | "hidden_gem" | "rising";
  perspective: "community";
  items: ProjectSummary[];
}
