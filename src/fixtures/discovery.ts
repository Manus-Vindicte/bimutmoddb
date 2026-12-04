import type { CommunityRanking, PlayerAspect, PlayerExperience, PlayerRecommendation } from "@/contracts/discovery";

/** Alle Signale sind fiktive, ausschließlich konzeptuelle UI-Fixtures. */
export const PLAYER_ASPECTS: PlayerAspect[] = [
  { key: "reliability", label: "Zuverlässigkeit", positive: 86, total: 100 },
  { key: "performance", label: "Performance", positive: 78, total: 92 },
  { key: "support", label: "Support", positive: 91, total: 100 },
  { key: "fit", label: "Passt zum Spielstil", positive: 83, total: 88 },
];

export const PLAYER_EXPERIENCES: PlayerExperience[] = [
  { id: "exp-01", projectId: "m1", sentiment: "positive", aspect: "reliability", summary: "Läuft im Mehrspieler stabil, auch mit längeren Spielständen.", count: 34 },
  { id: "exp-02", projectId: "m1", sentiment: "positive", aspect: "support", summary: "Fragen zu Rezepten und Lichtmodi wurden schnell beantwortet.", count: 26 },
  { id: "exp-03", projectId: "m1", sentiment: "tradeoff", aspect: "fit", summary: "Die hellste Stufe wirkt für manche Höhlen zu stark.", count: 7 },
  { id: "exp-04", projectId: "m4", sentiment: "positive", aspect: "fit", summary: "Belohnt Erkundung und passt gut zu langen Welten.", count: 21 },
  { id: "exp-05", projectId: "m4", sentiment: "tradeoff", aspect: "performance", summary: "Weltgenerierung braucht in großen Höhlen etwas länger.", count: 4 },
  { id: "exp-06", projectId: "m2", sentiment: "positive", aspect: "support", summary: "Die Anleitung macht saisonale Abläufe gut verständlich.", count: 15 },
];

export const PLAYER_RECOMMENDATION_FIXTURES: Omit<PlayerRecommendation, "items">[] = [
  { id: "rec-starter", title: "Für den Einstieg", rationale: "Gut verständliche Erweiterungen mit hilfreichen Hinweisen aus der Community.", perspective: "editorial" },
  { id: "rec-coop", title: "Für gemeinsame Welten", rationale: "Spieler:innen heben den zuverlässigen Mehrspielerbetrieb und Support hervor.", perspective: "community" },
  { id: "rec-explore", title: "Für Entdecker:innen", rationale: "Empfehlungen für Welten, in denen sich Erkundung und Vorbereitung auszahlen.", perspective: "community" },
];

export const COMMUNITY_RANKING_FIXTURES: Omit<CommunityRanking, "items">[] = [
  { id: "favorite", title: "Community Favorites", description: "Viele geteilte Erfahrungen mit hoher Zustimmung.", order: 1, signal: "favorite", perspective: "community" },
  { id: "hidden-gems", title: "Hidden Gems", description: "Weniger Reichweite, aber starke Rückmeldungen.", order: 2, signal: "hidden_gem", perspective: "community" },
  { id: "rising-stars", title: "Rising Stars", description: "Projekte, die zuletzt mehr Aufmerksamkeit bekommen.", order: 3, signal: "rising", perspective: "community" },
];
