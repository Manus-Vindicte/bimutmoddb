/**
 * Privater Release-Entwurf-Vertrag für Launcher & Web (strikt getrennt von
 * Modpack-Manifesten). Keine ZIP-Speicherung, kein Publish durch Sync.
 */
import { createHash } from "node:crypto";
import { z } from "zod";

export const ReleaseDraftStateSchema = z.enum(["draft", "submitted_pending", "published_verified"]);
export type ReleaseDraftState = z.infer<typeof ReleaseDraftStateSchema>;

const Sha256Schema = z.string().regex(/^[a-f0-9]{64}$/i, "SHA-256 muss 64 Hex-Zeichen haben.");

export const CreateReleaseDraftSchema = z.object({
  title: z.string().trim().min(2).max(120),
  version: z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9][A-Za-z0-9._+-]*$/, "Ungültiges Versionsformat."),
  changelog: z.string().max(12_000).optional().default(""),
  gameVersions: z.array(z.string().trim().min(1).max(40)).max(50).optional().default([]),
  packageSha256: Sha256Schema.nullable().optional().default(null),
  /** Optionaler Idempotenz-/Einreichungsschlüssel zur Duplikaterkennung. */
  clientRequestId: z.string().trim().min(4).max(128).optional().nullable().default(null),
  /** Externe Mod-ID nur zulässig bei bereits verifizierter Zuordnung. */
  externalModId: z.number().int().positive().nullable().optional().default(null),
  externalMappingVerified: z.boolean().optional().default(false),
}).strict();

/** Sync darf ausschließlich Entwurfs-Metadaten aktualisieren — niemals publizieren. */
export const SyncReleaseDraftSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  version: z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9][A-Za-z0-9._+-]*$/, "Ungültiges Versionsformat.").optional(),
  changelog: z.string().max(12_000).optional(),
  gameVersions: z.array(z.string().trim().min(1).max(40)).max(50).optional(),
  packageSha256: Sha256Schema.nullable().optional(),
  /** Optimistische Nebenläufigkeitsprüfung: verhindert stilles Überschreiben (409). */
  expectedRevisionHash: Sha256Schema.optional(),
}).strict().refine(
  (data) =>
    data.title !== undefined
    || data.version !== undefined
    || data.changelog !== undefined
    || data.gameVersions !== undefined
    || data.packageSha256 !== undefined,
  { message: "Sync-Patch darf nicht leer sein." },
);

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
  /** Deterministischer SHA-256-Versionshash über die Entwurfs-Metadaten. */
  revisionHash: string;
  createdAt: string;
  updatedAt: string;
}

/** Deterministischer SHA-256-Hash über die kanonischen Entwurfsfelder. */
export function computeReleaseDraftHash(draft: Pick<
  ReleaseDraftRecord,
  "title" | "version" | "changelog" | "gameVersions" | "packageSha256"
>): string {
  const canonical = {
    title: draft.title.trim(),
    version: draft.version.trim(),
    changelog: draft.changelog,
    gameVersions: [...draft.gameVersions].map((v) => v.trim()).filter(Boolean).sort(),
    packageSha256: draft.packageSha256 ? draft.packageSha256.toLowerCase() : null,
  };
  return createHash("sha256").update(JSON.stringify(canonical), "utf8").digest("hex");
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
