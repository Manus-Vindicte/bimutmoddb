/**
 * Privater Release-Entwurf-Vertrag für Launcher & Web (strikt getrennt von
 * Modpack-Manifesten). Keine ZIP-Speicherung, kein Publish durch Sync.
 */
import { z } from "zod";

export const ReleaseDraftStateSchema = z.enum(["draft", "submitted_pending", "published_verified"]);
export type ReleaseDraftState = z.infer<typeof ReleaseDraftStateSchema>;

const Sha256Schema = z.string().regex(/^[a-f0-9]{64}$/i, "SHA-256 muss 64 Hex-Zeichen haben.");

export const CreateReleaseDraftSchema = z.object({
  title: z.string().trim().min(2).max(120),
  version: z.string().trim().min(1).max(64),
  changelog: z.string().max(12_000).optional().default(""),
  gameVersions: z.array(z.string().trim().min(1).max(40)).max(50).optional().default([]),
  packageSha256: Sha256Schema.nullable().optional().default(null),
  /** Externe Mod-ID nur zulässig bei bereits verifizierter Zuordnung. */
  externalModId: z.number().int().positive().nullable().optional().default(null),
  externalMappingVerified: z.boolean().optional().default(false),
}).strict();

/** Sync darf ausschließlich Entwurfs-Metadaten aktualisieren — niemals publizieren. */
export const SyncReleaseDraftSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  version: z.string().trim().min(1).max(64).optional(),
  changelog: z.string().max(12_000).optional(),
  gameVersions: z.array(z.string().trim().min(1).max(40)).max(50).optional(),
  packageSha256: Sha256Schema.nullable().optional(),
}).strict();

export interface ReleaseDraftRecord {
  draftId: string;
  ownerAccountId: string;
  visibility: "private";
  state: ReleaseDraftState;
  title: string;
  version: string;
  changelog: string;
  gameVersions: string[];
  packageSha256: string | null;
  externalModId: number | null;
  externalReleaseId: number | null;
  externalMappingVerified: boolean;
  publicMirrorEligible: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Öffentliche Spiegelung ist erst bei offiziell bestätigtem Release zulässig. */
export function isPublicMirrorEligible(draft: Pick<
  ReleaseDraftRecord,
  "state" | "externalModId" | "externalReleaseId" | "externalMappingVerified"
>): boolean {
  return (
    draft.state === "published_verified"
    && draft.externalModId !== null
    && draft.externalReleaseId !== null
    && draft.externalMappingVerified === true
  );
}
