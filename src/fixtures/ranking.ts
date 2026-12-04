/**
 * Popularität als konsistentes Mock-Read-Model (PT Wave 2.4, D-008):
 * 50 % normierte Reichweite + 50 % normierte Community-Zustimmung,
 * Confidence aus Review-Anzahl; Cold Start (wenige Reviews) gekennzeichnet.
 * Anzeige-Wert ohne Ranking-Autorität — Komponenten zeigen die Herleitung.
 */

export interface PopularityInput {
  downloads: number;
  reviewCount: number;
  positiveRate: number | null;
  minReviews: number;
  maxDownloads: number;
}

export interface PopularityResult {
  popularity: number; // 0..100
  note: string;
  coldStart: boolean;
  confidence: number; // 0..1
}

export function computePopularity(input: PopularityInput): PopularityResult {
  const dlScore = Math.min(1, Math.log10(Math.max(1, input.downloads)) / Math.log10(Math.max(10, input.maxDownloads)));
  const conf = Math.min(1, input.reviewCount / input.minReviews);
  // Missing community feedback is neutral. Confidence only moves an observed
  // rating toward neutral; it never pushes an unrated project below neutral.
  const ratingScore = input.positiveRate === null
    ? 0.5
    : 0.5 + (input.positiveRate - 0.5) * conf;
  const coldStart = input.positiveRate === null || input.reviewCount < input.minReviews;
  const pop = 100 * (0.5 * dlScore + 0.5 * ratingScore);
  return {
    popularity: Math.round(pop * 10) / 10,
    coldStart,
    confidence: Math.round(conf * 100) / 100,
    note: coldStart
      ? "50 % Community + 50 % Reichweite; wenige Bewertungen, neutral eingeordnet"
      : "50 % Community + 50 % Reichweite",
  };
}
