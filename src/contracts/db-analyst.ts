/**
 * Read-Only Vertrag für den DB Analyst (Zusatzanalyse auf öffentlichem Katalog).
 * Originaldaten bleiben unverändert; KI-Funde sind strikt getrennt von
 * deklarierten Abhängigkeiten und erlauben niemals automatisches Installieren/Publizieren.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import type { VintageModSummary } from "@/contracts/vintage-moddb";

export const DependencyHintRelationSchema = z.enum(["required", "optional", "mentioned", "unclear"]);
export type DependencyHintRelation = z.infer<typeof DependencyHintRelationSchema>;

export const DependencyHintSourceSchema = z.enum(["description", "changelog"]);
export type DependencyHintSource = z.infer<typeof DependencyHintSourceSchema>;

export interface NormalizedTag {
  key: string;
  label: string;
}

export interface DeclaredDependency {
  modIdStr: string;
  versionRange: string | null;
  source: "official_field" | "verified_modinfo";
  matchedModId: number | null;
}

/** Striktes Schema für untrusted KI-Stub-Antworten (kein Toolzugriff, keine Zusatzfelder). */
export const AiRawDependencyHintSchema = z.object({
  targetName: z.string().trim().min(1).max(120),
  candidateModIdStr: z.string().trim().min(1).max(120).nullable().optional().default(null),
  relation: DependencyHintRelationSchema,
  sourceKind: DependencyHintSourceSchema,
  releaseId: z.number().int().positive().nullable().optional().default(null),
  evidenceQuote: z.string().trim().min(4).max(400),
}).strict();

export const AiRawExtractionResponseSchema = z.object({
  hints: z.array(AiRawDependencyHintSchema).max(50),
}).strict();

export type CatalogMatchResolution = "exact" | "ambiguous" | "unresolved";

export interface VerifiedDependencyHint {
  targetName: string;
  candidateModIdStr: string | null;
  relation: DependencyHintRelation;
  sourceKind: DependencyHintSource;
  releaseId: number | null;
  version: string | null;
  evidenceQuote: string;
  resolution: CatalogMatchResolution;
  matchedModId: number | null;
  autoActionAllowed: false;
}

export type DbAnalystFailureReason =
  | "invalid_json"
  | "schema_violation"
  | "unverified_evidence"
  | "prompt_injection_rejected"
  | "extractor_error";

export interface DbAnalystReport<TMod extends VintageModSummary = VintageModSummary> {
  sourceHash: string;
  deduplicated: boolean;
  analysisStatus: "ok" | "failed_closed";
  failureReason: DbAnalystFailureReason | null;
  original: Readonly<TMod>;
  normalizedTags: NormalizedTag[];
  declaredDependencies: DeclaredDependency[];
  extractedHints: VerifiedDependencyHint[];
  rejectedHintsCount: number;
}

export interface AnalystSourceInput {
  modId: number;
  releaseId: number | null;
  version: string | null;
  descriptionText: string;
  changelogText: string;
}

/** Deterministischer SHA-256-Hash zur Deduplizierung pro Quellversion. */
export function computeAnalystSourceHash(input: AnalystSourceInput): string {
  const canonical = {
    modId: input.modId,
    releaseId: input.releaseId,
    version: input.version ?? "",
    descriptionText: input.descriptionText.trim(),
    changelogText: input.changelogText.trim(),
  };
  return createHash("sha256").update(JSON.stringify(canonical), "utf8").digest("hex");
}
