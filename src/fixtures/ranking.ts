/**
 * Popularität als konsistentes Mock-Read-Model (PT Wave 2.4, D-008):
 * 50 % normierte Downloads + 50 % normierte Bewertungsquote,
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
  const ratingScore = input.positiveRate ?? 0.5;
  const coldStart = input.positiveRate === null || input.reviewCount < input.minReviews;
  const pop = 100 * (0.5 * dlScore + 0.5 * ratingScore * (coldStart ? 0.6 + 0.4 * conf : 1));
  return {
    popularity: Math.round(pop * 10) / 10,
    coldStart,
    confidence: Math.round(conf * 100) / 100,
    note: coldStart
      ? "Cold-Start: 50 % Downloads + 50 % Bewertungen mit reduzierter Konfidenz"
      : "50 % Downloads + 50 % Bewertungen",
  };
}
