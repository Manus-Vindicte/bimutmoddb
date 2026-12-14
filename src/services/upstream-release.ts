/**
 * Upstream-Readback für Releases (PT-BMD-011).
 *
 * Es gibt keinen unterstützten Schreibzugang zur ModDB: Veröffentlicht wird
 * ausschließlich manuell über das offizielle ModDB-Formular (Opt-in des
 * Owners). Diese Datei liest nur den öffentlichen Upstream und leitet daraus
 * den Bestätigungszustand ab. Eine lokale Behauptung macht nie "published".
 */
import { err, ok, type Result } from "@/contracts/common";
import type { VintageModRelease } from "@/contracts/vintage-moddb";
import {
  RELEASE_CONFIRMATION_LABELS,
  type ReleaseConfirmationState,
  type UpstreamReleaseCheck,
} from "@/contracts/upstream-release";
import { getVintageMod } from "@/services/vintage-moddb";

/** Exakter Spiegel-Match: ModDB-Version muss zeichengleich sein. */
export function matchUpstreamRelease(
  releases: Pick<VintageModRelease, "id" | "version">[],
  version: string,
): Pick<VintageModRelease, "id" | "version"> | null {
  const wanted = version.trim();
  if (!wanted) return null;
  return releases.find((release) => release.version.trim() === wanted) ?? null;
}

/** Ohne Upstream-Match bleibt es Entwurf oder "eingereicht, ausstehend". */
export function confirmationState(hasMirrorMatch: boolean, submitted: boolean): ReleaseConfirmationState {
  if (hasMirrorMatch) return "published_verified";
  return submitted ? "submitted_pending" : "draft";
}

export async function checkUpstreamRelease(input: {
  modId: number;
  version: string;
  submitted?: boolean;
}): Promise<Result<UpstreamReleaseCheck>> {
  const mod = await getVintageMod(input.modId);
  if (!mod.ok) return err(mod.error.code, mod.error.message);

  const version = input.version.trim();
  const match = matchUpstreamRelease(mod.data.releases, version);
  const state = confirmationState(Boolean(match), Boolean(input.submitted));
  const sourceUrl = mod.data.originalUrl ?? `https://mods.vintagestory.at/mod/${mod.data.id}`;

  return ok({
    modId: mod.data.id,
    version,
    state,
    releaseId: match?.id ?? null,
    sourceUrl,
    checkedAt: new Date().toISOString(),
    detail: match
      ? `${RELEASE_CONFIRMATION_LABELS[state]}: Version ${match.version} mit Release-ID ${match.id} im offiziellen Upstream gelesen.`
      : `${RELEASE_CONFIRMATION_LABELS[state]}: Version ${version} nicht im offiziellen Upstream gelesen.`,
  });
}
