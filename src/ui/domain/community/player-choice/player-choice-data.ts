import type { BadgeTone } from "@/ui/primitives";
import type { ProjectSummary } from "@/contracts/project";
import type {
  CommunityRanking,
  PlayerAspect,
  PlayerExperience,
  PlayerRecommendation,
} from "@/contracts/discovery";
import {
  AlertTriangle,
  Gauge,
  Gem,
  LifeBuoy,
  ShieldCheck,
  Target,
  ThumbsUp,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from "lucide-react";

/** View model supplied by the typed catalog service to the Player Choice UI. */
export interface PlayerChoiceData {
  aspects: PlayerAspect[];
  experiences: PlayerExperience[];
  recommendations: PlayerRecommendation[];
  rankings: CommunityRanking[];
  editorial: PlayerRecommendation[];
  community: PlayerRecommendation[];
}

export type ExperienceSentimentFilter = "all" | PlayerExperience["sentiment"];

export const ASPECT_ICONS: Record<PlayerAspect["key"], LucideIcon> = {
  reliability: ShieldCheck,
  performance: Gauge,
  support: LifeBuoy,
  fit: Target,
};

export const ASPECT_HINTS: Record<PlayerAspect["key"], string> = {
  reliability: "Stabilität im Alltag und auf Servern",
  performance: "Auswirkungen auf Bildrate und Ladezeiten",
  support: "Hilfe bei Fragen und Problemen",
  fit: "Wie gut das Projekt zum Spielstil passt",
};

export const SENTIMENT_META: Record<
  PlayerExperience["sentiment"],
  { label: string; shortLabel: string; tone: BadgeTone; icon: LucideIcon }
> = {
  positive: {
    label: "Positive Erfahrung",
    shortLabel: "Positiv",
    tone: "success",
    icon: ThumbsUp,
  },
  tradeoff: {
    label: "Trade-off",
    shortLabel: "Trade-off",
    tone: "warning",
    icon: AlertTriangle,
  },
};

export const RANKING_META: Record<
  CommunityRanking["signal"],
  { label: string; icon: LucideIcon; tone: BadgeTone }
> = {
  favorite: { label: "Community Favorites", icon: Trophy, tone: "ore" },
  hidden_gem: { label: "Hidden Gems", icon: Gem, tone: "trust" },
  rising: { label: "Rising Stars", icon: TrendingUp, tone: "accent" },
};

/** Erklärt, welches Community-Signal eine Liste sortiert - ohne UI-Ranking-Logik. */
export const RANKING_SIGNAL_HINT: Record<CommunityRanking["signal"], string> = {
  favorite: "Zustimmung steht vorn; die Zahl geteilter Bewertungen ergänzt das Bild.",
  hidden_gem: "Wenig Downloads, dafür durchgehend starke Rückmeldungen aus der Community.",
  rising: "Neuere Veröffentlichungen zuerst; Reichweite ist hier nicht ausschlaggebend.",
};

export const PERSPECTIVE_META: Record<
  PlayerRecommendation["perspective"],
  { label: string; tone: BadgeTone }
> = {
  editorial: { label: "Redaktionell kuratiert", tone: "neutral" },
  community: { label: "Aus Community-Erfahrungen", tone: "accent" },
};

export function projectHref(project: ProjectSummary): string {
  const base =
    project.kind === "mod" ? "mods" : project.kind === "modpack" ? "modpacks" : "collections";
  return `/${base}/${project.slug}`;
}

export function percent(positive: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((positive / total) * 100)));
}

/** Presentation filter only; ordering and ranking stay in the typed service layer. */
export function filterExperiences(
  experiences: PlayerExperience[],
  aspect: PlayerAspect["key"] | null,
  sentiment: ExperienceSentimentFilter,
): PlayerExperience[] {
  return experiences.filter(
    (experience) =>
      (!aspect || experience.aspect === aspect) &&
      (sentiment === "all" || experience.sentiment === sentiment),
  );
}

/** Counts for the sentiment tabs, scoped to the currently selected aspect. */
export function experienceSentimentCounts(
  experiences: PlayerExperience[],
  aspect: PlayerAspect["key"] | null,
): Record<ExperienceSentimentFilter, number> {
  const relevant = aspect ? experiences.filter((experience) => experience.aspect === aspect) : experiences;
  return {
    all: relevant.length,
    positive: relevant.filter((experience) => experience.sentiment === "positive").length,
    tradeoff: relevant.filter((experience) => experience.sentiment === "tradeoff").length,
  };
}

export function recommendationAspectKeys(
  recommendation: PlayerRecommendation,
  experiences: PlayerExperience[],
): PlayerAspect["key"][] {
  const projectIds = new Set(recommendation.items.map((project) => project.id));
  const keys: PlayerAspect["key"][] = [];
  for (const experience of experiences) {
    if (projectIds.has(experience.projectId) && !keys.includes(experience.aspect)) {
      keys.push(experience.aspect);
    }
  }
  return keys;
}

/** Häufigster Erfahrungsaspekt eines Projekts - für die Ranking-Zeile. */
export function topExperienceAspect(
  projectId: string,
  experiences: PlayerExperience[],
): PlayerAspect["key"] | null {
  let best: PlayerExperience | null = null;
  for (const experience of experiences) {
    if (experience.projectId !== projectId) continue;
    if (!best || experience.count > best.count) best = experience;
  }
  return best?.aspect ?? null;
}

export function recommendationExperienceCount(
  recommendation: PlayerRecommendation,
  experiences: PlayerExperience[],
): number {
  const projectIds = new Set(recommendation.items.map((project) => project.id));
  return experiences
    .filter((experience) => projectIds.has(experience.projectId))
    .reduce((sum, experience) => sum + experience.count, 0);
}
