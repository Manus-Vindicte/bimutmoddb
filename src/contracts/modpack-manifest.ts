/**
 * Vertrag für teilbare Modpack-Manifeste (nur Metadaten + SHA-256, keine ZIP-Spiegel).
 */
import { createHash } from "node:crypto";
import { z } from "zod";

export const ManifestVisibilitySchema = z.enum(["private", "shared"]);
export type ManifestVisibility = z.infer<typeof ManifestVisibilitySchema>;

export const ModpackManifestEntrySchema = z.object({
  modId: z.number().int().positive(),
  modidstr: z.string().trim().min(1).max(120).optional(),
  version: z.string().trim().min(1).max(64).optional(),
  pinned: z.boolean().default(true),
});
export type ModpackManifestEntry = z.infer<typeof ModpackManifestEntrySchema>;

export const ModpackManifestPayloadSchema = z.object({
  schemaVersion: z.literal(1),
  title: z.string().trim().min(2).max(120),
  gameVersion: z.string().trim().min(1).max(40),
  entries: z.array(ModpackManifestEntrySchema).min(1).max(250),
});
export type ModpackManifestPayload = z.infer<typeof ModpackManifestPayloadSchema>;

export const CreateModpackManifestSchema = z.object({
  visibility: ManifestVisibilitySchema.default("private"),
  payload: ModpackManifestPayloadSchema,
});

export const UpdateManifestVisibilitySchema = z.object({
  visibility: ManifestVisibilitySchema,
});

export interface ModpackManifestRecord {
  id: string;
  ownerAccountId: string;
  visibility: ManifestVisibility;
  shareSlug: string | null;
  manifestHash: string;
  payload: ModpackManifestPayload;
  createdAt: string;
  updatedAt: string;
}

export interface SharedModpackManifestView {
  id: string;
  visibility: "shared";
  shareSlug: string;
  manifestHash: string;
  payload: ModpackManifestPayload;
  updatedAt: string;
}

/** Deterministischer SHA-256-Hash über die kanonische Manifest-Projektion. */
export function computeManifestSha256(payload: ModpackManifestPayload): string {
  const canonical = {
    schemaVersion: payload.schemaVersion,
    title: payload.title.trim(),
    gameVersion: payload.gameVersion.trim(),
    entries: [...payload.entries]
      .map((entry) => ({
        modId: entry.modId,
        modidstr: entry.modidstr?.trim() ?? null,
        version: entry.version?.trim() ?? null,
        pinned: Boolean(entry.pinned),
      }))
      .sort((a, b) => a.modId - b.modId || (a.version ?? "").localeCompare(b.version ?? "")),
  };
  return createHash("sha256").update(JSON.stringify(canonical), "utf8").digest("hex");
}
