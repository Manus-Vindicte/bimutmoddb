/**
 * Upstream-Bestätigung eines Releases (PT-BMD-011).
 *
 * Drei sauber getrennte Zustände: lokaler Entwurf, eingereicht mit
 * ausstehender Bestätigung und offiziell bestätigt. "Offiziell bestätigt"
 * gibt es nur bei spiegelgleichem Mod-ID/Versions-Paar aus dem offiziellen
 * ModDB-Readback – nie aus einer lokalen Behauptung.
 */

export const RELEASE_CONFIRMATION_STATES = ["draft", "submitted_pending", "published_verified"] as const;
export type ReleaseConfirmationState = (typeof RELEASE_CONFIRMATION_STATES)[number];

export const RELEASE_CONFIRMATION_LABELS: Record<ReleaseConfirmationState, string> = {
  draft: "Entwurf – nicht eingereicht",
  submitted_pending: "Eingereicht – Bestätigung ausstehend",
  published_verified: "Offiziell bestätigt",
};

export interface UpstreamReleaseCheck {
  modId: number;
  version: string;
  state: ReleaseConfirmationState;
  /** Offizielle Release-ID – nur bei bestätigtem Spiegel-Match gesetzt. */
  releaseId: number | null;
  /** Offizielle ModDB-Seite als Nachweisquelle. */
  sourceUrl: string;
  checkedAt: string;
  /** Kurze, belegbare Begründung des Zustands. */
  detail: string;
}
