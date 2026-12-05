/**
 * Vintage-ModDB-Qualitätsanalyse (GOAL: Global-Analyse, D-027/D-028).
 *
 * Reine, erklärbare Heuristiken über den öffentlichen Listen-/Detaildaten
 * der offiziellen ModDB. KEINE Ranking-Geschäftslogik, KEINE Strafe:
 * - effortRisk: Indikator für fehlende Pflege-/Beschreibungsartefakte.
 * - KI-Erstellung wird NICHT automatisch bewertet (Owner-Entscheidung D-028):
 *   Die Kennzeichnung erfolgt über die Community-Tags des ModDB. Die
 *   offizielle Taxonomie kennt keinen "KI-generiert"-Tag; "Entity Logic(AI)"
 *   bedeutet Kreaturen-/NPC-Logik.
 *
 * Empirie (Live-Abruf 2026-12-05, 9.946 Listen-Einträge):
 * docs/VINTAGE_MODDB_GLOBAL_ANALYSIS.md
 */

export type SideScope = "all" | "player" | "server-only" | "server-installable";

export interface VintageModForAnalysis {
  name: string;
  summary: string;
  author: string;
  side: string;
  kind: string;
  logoUrl: string | null;
  downloads: number;
  follows: number;
  commentCount: number;
  tags: string[];
  lastReleased: string | null;
  /** Nur auf der Detailseite verfügbar (Textauszug der Originalbeschreibung). */
  descriptionText?: string;
  /** Nur auf der Detailseite verfügbar. */
  releaseCount?: number;
  /** Nur auf der Detailseite verfügbar (Labels genügen). */
  linkLabels?: string[];
}

export interface ModAnalysisContext {
  /** Wie viele Mods derselbe Autor hat (Burst-Signal, optional). */
  authorModCount?: number;
  /** Wie oft dieselbe Summary-Präfix im Datensatz vorkommt (optional). */
  duplicateSummaryCount?: number;
  /** Referenz-Zeitpunkt für Alters-Grace (Tests). */
  now?: Date;
}

export interface ModAnalysisFlag {
  code: string;
  label: string;
  weight: number;
}

export type EffortBand = "unauffaellig" | "auffallend" | "low-effort-verdacht" | "unknown";

export interface ModQualityAnalysis {
  /** 0–100: höher = mehr fehlende Pflegeartefakte. */
  effortRisk: number;
  effortBand: EffortBand;
  flags: ModAnalysisFlag[];
  side: {
    declared: string;
    isServerOnly: boolean;
    isClientOnly: boolean;
    playerVisible: boolean;
    serverInstallable: boolean;
    serverSpecificTag: boolean;
    /** false, wenn Tag und side-Feld auseinanderlaufen (Tag ist nur Sekundärsignal). */
    tagConsistent: boolean;
  };
  /** true, wenn Detaildaten (Text/Releases/Links) eingeflossen sind. */
  detailComplete: boolean;
}

const SERVER_TAG = "server-specific";

export function matchesSideScope(side: string, scope: SideScope): boolean {
  const s = side.trim().toLowerCase();
  switch (scope) {
    case "all": return true;
    case "player": return s !== "server";
    case "server-only": return s === "server";
    case "server-installable": return s === "server" || s === "both" || s === "universal";
  }
}

function ageDays(lastReleased: string | null, now: Date): number | null {
  if (!lastReleased) return null;
  const t = Date.parse(lastReleased.includes("T") ? lastReleased : `${lastReleased.replace(" ", "T")}Z`);
  if (Number.isNaN(t)) return null;
  return Math.max(0, (now.getTime() - t) / 86_400_000);
}

export function analyzeVintageMod(
  mod: VintageModForAnalysis,
  context: ModAnalysisContext = {},
): ModQualityAnalysis {
  const now = context.now ?? new Date();
  const age = ageDays(mod.lastReleased, now);
  const recent = age !== null && age < 14; // Grace: frische Mods nicht für fehlende Reichweite bestrafen
  const flags: ModAnalysisFlag[] = [];
  const add = (code: string, label: string, weight: number) => flags.push({ code, label, weight });

  const summary = mod.summary.trim();
  const hasDetail = mod.descriptionText !== undefined;
  const text = (mod.descriptionText ?? "").trim();

  /* ---- Low-Effort-Indikatoren (Artefakt-Ebene, keine Qualitätsnote) ---- */
  if (!mod.logoUrl) add("no-logo", "Kein Logo/Cover hinterlegt", 6);
  if (summary.length === 0) add("empty-summary", "Keine Kurzbeschreibung", 18);
  else if (summary.length < 40) add("short-summary", "Kurzbeschreibung unter 40 Zeichen", 10);
  if (mod.tags.length === 0) add("no-tags", "Keine Tags", 8);
  else if (mod.tags.length === 1) add("single-tag", "Nur ein Tag", 3);
  if (/\b(test|temp|temporary|copy|clone)\b/i.test(mod.name)) {
    add("test-name", "Name wirkt wie Test-/Arbeitsname", 12);
  }
  if (context.duplicateSummaryCount !== undefined && context.duplicateSummaryCount >= 3) {
    add("duplicate-summary", "Gleiche Kurzbeschreibung in mehreren Einträgen", 12);
  }
  if (!recent) {
    if (mod.downloads < 10) add("barely-downloaded", "Kaum Downloads", 6);
    else if (mod.downloads < 100) add("few-downloads", "Wenige Downloads (< 100)", 3);
    if (mod.follows === 0) add("no-follows", "Keine Follower", 5);
    if (mod.commentCount === 0) add("no-comments", "Keine Kommentare", 3);
  }
  if (hasDetail) {
    if (text.length === 0) add("empty-description", "Keine Beschreibung", 20);
    else if (text.length < 200) add("short-description", "Beschreibung unter 200 Zeichen", 16);
    else if (text.length < 500) add("brief-description", "Beschreibung unter 500 Zeichen", 8);
    if ((mod.releaseCount ?? 0) <= 1) add("single-release", "Nur ein Release", 6);
    const labels = new Set((mod.linkLabels ?? []).map((l) => l.toLowerCase()));
    if (!labels.has("quellcode")) add("no-source-link", "Kein Quellcode-Link", 7);
    if (!labels.has("wiki") && !labels.has("projektseite") && !labels.has("homepage")) {
      add("no-project-links", "Keine Projekt-/Wiki-Links", 4);
    }
  }

  const effortRisk = Math.min(100, flags.reduce((sum, f) => sum + f.weight, 0));
  const effortBand: EffortBand = !recent && age === null && !hasDetail && effortRisk < 10
    ? "unknown"
    : effortRisk >= 45 ? "low-effort-verdacht"
    : effortRisk >= 25 ? "auffallend"
    : "unauffaellig";

  /* ---- Seite / Server-Filterung ---- */
  const declared = mod.side.trim().toLowerCase() || "unknown";
  const isServerOnly = declared === "server";
  const isClientOnly = declared === "client";
  const serverSpecificTag = mod.tags.some((t) => t.trim().toLowerCase() === SERVER_TAG);

  return {
    effortRisk,
    effortBand,
    flags,
    side: {
      declared,
      isServerOnly,
      isClientOnly,
      playerVisible: matchesSideScope(declared, "player"),
      serverInstallable: matchesSideScope(declared, "server-installable"),
      serverSpecificTag,
      tagConsistent: serverSpecificTag ? isServerOnly || declared === "both" : true,
    },
    detailComplete: hasDetail,
  };
}

