import type { ProjectSummary } from "@/contracts/project";

export type DiscoveryPreset = "community-first" | "balanced" | "popular-first";

export interface DiscoveryWeights {
  community: number;
  reach: number;
}

export const DISCOVERY_PRESETS: Record<DiscoveryPreset, DiscoveryWeights> = {
  "community-first": { community: 80, reach: 20 },
  balanced: { community: 50, reach: 50 },
  "popular-first": { community: 20, reach: 80 },
};

function normalizedReach(project: ProjectSummary, maxDownloads: number): number {
  return Math.log10(Math.max(1, project.downloads)) / Math.log10(Math.max(10, maxDownloads));
}

/**
 * Personal discovery ordering. Unobserved ratings receive a neutral midpoint
 * so a missing community rating cannot become a negative signal.
 */
export function rankForDiscovery(
  projects: ProjectSummary[],
  weights: DiscoveryWeights,
): ProjectSummary[] {
  const maxDownloads = Math.max(10, ...projects.map((project) => project.downloads));
  const total = Math.max(1, weights.community + weights.reach);

  return [...projects].sort((a, b) => {
    const score = (project: ProjectSummary) => {
      const communitySignal = project.positiveRate === null || project.reviewCount === 0
        ? 0.5
        : 0.5 + (project.positiveRate - 0.5) * Math.min(1, project.reviewCount / 8);
      return (communitySignal * weights.community + normalizedReach(project, maxDownloads) * weights.reach) / total;
    };
    return score(b) - score(a) || b.downloads - a.downloads || a.name.localeCompare(b.name, "de");
  });
}
