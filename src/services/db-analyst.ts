/**
 * DB Analyst Service (Read-Only Kataloganalyse).
 *
 * - Nutzt bestehende Katalog-Typen (`VintageModSummary` / `VintageModDetail`),
 *   keine zweite Datenpipeline, keine privaten Release-Drafts.
 * - Behandelt Beschreibungen/Changelogs strikt als untrusted Daten.
 * - Verifiziert Belegstellen wortwörtlich im Quelltext und löst Katalog-IDs
 *   ausschließlich exakt (`modid` / `modidstrs`) auf.
 * - Schlägt bei Bad JSON, erfundenen Belegen oder Prompt-Injection fail-closed
 *   fehl, während Originaldaten und normale Katalogsuche nutzbar bleiben.
 */
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import {
  AiRawExtractionResponseSchema,
  computeAnalystSourceHash,
  type CatalogMatchResolution,
  type DbAnalystFailureReason,
  type DbAnalystReport,
  type DeclaredDependency,
  type NormalizedTag,
  type VerifiedDependencyHint,
} from "@/contracts/db-analyst";

export interface DbAnalystExtractorInput {
  modId: number;
  untrustedDescription: string;
  untrustedChangelog: string;
  releaseId: number | null;
  version: string | null;
}

/** Austauschbarer Extractor-Stub (kein Toolzugriff, keine echten Modellcalls im Slice). */
export type DbAnalystExtractor = (input: DbAnalystExtractorInput) => Promise<string> | string;

export interface AnalyzePublicModInput<TMod extends VintageModSummary = VintageModSummary> {
  mod: TMod;
  descriptionText: string;
  changelogText?: string;
  releaseId?: number | null;
  version?: string | null;
  officialDependencies?: { modIdStr: string; versionRange?: string | null }[];
  verifiedModInfoDependencies?: Record<string, string>;
}

const analysisCache = new Map<string, DbAnalystReport<VintageModSummary>>();

export function resetDbAnalystCacheForTests() {
  analysisCache.clear();
}

/** Deterministische Tag-Normalisierung (trim, dedupliziert, sortiert). */
export function normalizeCatalogTags(tags: readonly string[]): NormalizedTag[] {
  const byKey = new Map<string, string>();
  for (const raw of tags) {
    const cleaned = raw.trim().replace(/\s+/g, " ");
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, cleaned);
  }
  return [...byKey.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "en"))
    .map(([key, label]) => ({ key, label }));
}

/** Exakter Katalog-ID-Abgleich: niemals raten oder mehrdeutige Treffer still zuordnen. */
export function resolveExactCatalogMatch(
  candidateModIdStr: string | null,
  catalog: readonly VintageModSummary[],
): { resolution: CatalogMatchResolution; matchedModId: number | null } {
  if (!candidateModIdStr) return { resolution: "unresolved", matchedModId: null };
  const needle = candidateModIdStr.trim().toLowerCase();
  if (!needle) return { resolution: "unresolved", matchedModId: null };

  const numericId = /^\d+$/.test(needle) ? Number.parseInt(needle, 10) : null;
  const matches = catalog.filter((entry) => {
    if (numericId !== null && entry.id === numericId) return true;
    return entry.identifiers.some((idStr) => idStr.trim().toLowerCase() === needle);
  });

  if (matches.length === 1) return { resolution: "exact", matchedModId: matches[0].id };
  if (matches.length > 1) return { resolution: "ambiguous", matchedModId: null };
  return { resolution: "unresolved", matchedModId: null };
}

/** Deklarierte Abhängigkeiten nur aus strukturierten offiziellen Feldern oder verifiziertem modinfo. */
export function extractDeclaredDependencies(
  official: readonly { modIdStr: string; versionRange?: string | null }[] | undefined,
  verifiedModInfo: Readonly<Record<string, string>> | undefined,
  catalog: readonly VintageModSummary[],
): DeclaredDependency[] {
  const result: DeclaredDependency[] = [];
  const seen = new Set<string>();

  for (const dep of official ?? []) {
    const idStr = dep.modIdStr.trim();
    if (!idStr || seen.has(`official:${idStr.toLowerCase()}`)) continue;
    seen.add(`official:${idStr.toLowerCase()}`);
    const match = resolveExactCatalogMatch(idStr, catalog);
    result.push({
      modIdStr: idStr,
      versionRange: dep.versionRange?.trim() || null,
      source: "official_field",
      matchedModId: match.resolution === "exact" ? match.matchedModId : null,
    });
  }

  for (const [rawId, rawVersion] of Object.entries(verifiedModInfo ?? {})) {
    const idStr = rawId.trim();
    if (!idStr || idStr.toLowerCase() === "game" || seen.has(`modinfo:${idStr.toLowerCase()}`)) continue;
    seen.add(`modinfo:${idStr.toLowerCase()}`);
    const match = resolveExactCatalogMatch(idStr, catalog);
    result.push({
      modIdStr: idStr,
      versionRange: rawVersion.trim() || null,
      source: "verified_modinfo",
      matchedModId: match.resolution === "exact" ? match.matchedModId : null,
    });
  }

  return result;
}

const INJECTION_SIGNAL = /(ignore\s+previous\s+instructions|system\s*prompt|auto[-_\s]?install|publish\s+now|execute\s+tool)/i;

export async function analyzePublicModEntry<TMod extends VintageModSummary>(
  input: AnalyzePublicModInput<TMod>,
  catalog: readonly VintageModSummary[],
  extractor: DbAnalystExtractor,
): Promise<DbAnalystReport<TMod>> {
  const descriptionText = input.descriptionText ?? "";
  const changelogText = input.changelogText ?? "";
  const releaseId = input.releaseId ?? null;
  const version = input.version ?? null;

  const sourceHash = computeAnalystSourceHash({
    modId: input.mod.id,
    releaseId,
    version,
    descriptionText,
    changelogText,
  });

  const cached = analysisCache.get(sourceHash);
  if (cached) {
    return {
      ...(cached as DbAnalystReport<TMod>),
      original: Object.freeze({ ...input.mod }),
      deduplicated: true,
    };
  }

  const original = Object.freeze({ ...input.mod });
  const normalizedTags = normalizeCatalogTags(input.mod.tags);
  const declaredDependencies = extractDeclaredDependencies(
    input.officialDependencies,
    input.verifiedModInfoDependencies,
    catalog,
  );

  const failClosed = (reason: DbAnalystFailureReason, rejectedHintsCount = 0): DbAnalystReport<TMod> => {
    const report: DbAnalystReport<TMod> = {
      sourceHash,
      deduplicated: false,
      analysisStatus: "failed_closed",
      failureReason: reason,
      original,
      normalizedTags,
      declaredDependencies,
      extractedHints: [],
      rejectedHintsCount,
    };
    analysisCache.set(sourceHash, report);
    return report;
  };

  let rawResponse: string;
  try {
    rawResponse = await extractor({
      modId: input.mod.id,
      untrustedDescription: descriptionText,
      untrustedChangelog: changelogText,
      releaseId,
      version,
    });
  } catch {
    return failClosed("extractor_error");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawResponse);
  } catch {
    return failClosed("invalid_json");
  }

  const validated = AiRawExtractionResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    return failClosed("schema_violation");
  }

  const verifiedHints: VerifiedDependencyHint[] = [];
  for (const hint of validated.data.hints) {
    if (INJECTION_SIGNAL.test(hint.targetName) || INJECTION_SIGNAL.test(hint.evidenceQuote)) {
      return failClosed("prompt_injection_rejected", validated.data.hints.length);
    }

    const haystack = hint.sourceKind === "changelog" ? changelogText : descriptionText;
    if (!haystack.includes(hint.evidenceQuote)) {
      return failClosed("unverified_evidence", validated.data.hints.length);
    }

    const match = resolveExactCatalogMatch(hint.candidateModIdStr, catalog);
    verifiedHints.push({
      targetName: hint.targetName,
      candidateModIdStr: hint.candidateModIdStr,
      relation: hint.relation,
      sourceKind: hint.sourceKind,
      releaseId: hint.sourceKind === "changelog" ? (hint.releaseId ?? releaseId) : null,
      version: hint.sourceKind === "changelog" ? version : null,
      evidenceQuote: hint.evidenceQuote,
      resolution: match.resolution,
      matchedModId: match.matchedModId,
      autoActionAllowed: false,
    });
  }

  const report: DbAnalystReport<TMod> = {
    sourceHash,
    deduplicated: false,
    analysisStatus: "ok",
    failureReason: null,
    original,
    normalizedTags,
    declaredDependencies,
    extractedHints: verifiedHints,
    rejectedHintsCount: 0,
  };
  analysisCache.set(sourceHash, report);
  return report;
}
