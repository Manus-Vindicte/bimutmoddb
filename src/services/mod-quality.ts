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
  /** Ergebnis des Git-Preflights fuer den Quellcode-Link (nur Detailseite). */
  git?: GitActivitySignal | null;
}

export interface ModAnalysisFlag {
  code: string;
  /** Geprueftes Artefakt, z. B. "Logo/Cover". */
  label: string;
  /** Warum Punkte anfallen, z. B. "Kein Logo/Cover hinterlegt". */
  detail: string;
  weight: number;
}

export type EffortBand = "unauffaellig" | "auffallend" | "low-effort-verdacht" | "unknown";

/** Minimales Git-Signal (siehe services/git-preflight.ts), rein strukturell. */
export interface GitActivitySignal {
  host: string;
  repo: string;
  state: "active" | "quiet" | "inactive" | "archived" | "unreachable";
  lastActivity: string | null;
  stars: number | null;
  archived: boolean;
}

export type ReliabilityBand = "hoch" | "mittel" | "niedrig" | "unknown";

/** Zuverlaessigkeit (D-038): eigene Kennzahl, getrennt vom Pflege-Risiko. */
export interface ModReliability {
  /** 0-100 (hoeher = verlaesslicher); null ohne Detaildaten. */
  score: number | null;
  band: ReliabilityBand;
  hasSourceLink: boolean;
  git: GitActivitySignal | null;
  /** Menschenlesbare Begruendungen. */
  factors: string[];
}

export interface ModQualityAnalysis {
  /** 0–100: höher = mehr fehlende Pflegeartefakte. */
  effortRisk: number;
  effortBand: EffortBand;
  flags: ModAnalysisFlag[];
  side: {
    declared: string;
    inferred: InferredSide;
    evidence: string[];
    effective: string;
    adjusted: boolean;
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
  /** Eigene Zuverlaessigkeits-Kennzahl (Quellcode-Link + Git-Aktivitaet). */
  reliability: ModReliability;
}

const SERVER_TAG = "server-specific";

export type InferredSide = "server" | "client" | "both" | null;

export interface SideInference {
  side: InferredSide;
  /** "strong" = eindeutige Formulierung; "weak" = bloße Erwähnung der Seite. */
  strength: "strong" | "weak" | "none";
  /** Belegstellen aus dem Text (gekürzt), damit die Ableitung prüfbar bleibt. */
  evidence: string[];
}

/**
 * Leitet die Seite aus Subtext/Beschreibung ab (Owner-Anforderung D-032).
 * Die ModDB hat kein verlässliches Feld dafür: Autoren schreiben es oft in die
 * Kurzbeschreibung oder den Beschreibungstext. Starke Formulierungen zählen,
 * bloße Erwähnung von "Server" (z. B. "Server-Admin-Panel") nicht.
 */
const SERVER_STRONG_PATTERNS: RegExp[] = [
  /server[-\s]?only/i,
  /only\s+(on\s+|for\s+|needs?\s+)?(the\s+|a\s+|your\s+)?server/i,
  /nur\s+(auf\s+)?(dem\s+)?server/i,
  /serverseitig/i,
  /install(ed|s|ing)?\s+(it\s+|this\s+|the\s+mod\s+)?(on|to)\s+(the\s+|your\s+|a\s+)?(dedicated\s+)?server/i,
  /(requires?|needs?)\s+(a\s+)?(dedicated\s+)?server/i,
  /dedicated\s+server\s+(only|required|installation)/i,
  /must\s+be\s+installed\s+on\s+(the\s+)?server/i,
  /server\s+must\s+have/i,
];
const SERVER_WEAK_PATTERNS: RegExp[] = [
  /server[-\s]?side(d)?/i,
];
const CLIENT_STRONG_PATTERNS: RegExp[] = [
  /client[-\s]?only/i,
  /only\s+(on\s+|for\s+)?(the\s+)?client/i,
  /nur\s+(auf\s+)?(dem\s+)?client/i,
  /clientseitig/i,
  /no\s+server[-\s]?side/i,
  /(without|no)\s+(a\s+)?server\s+(needed|required|installation|install)/i,
  /server\s+(is\s+)?not\s+(needed|required)/i,
];
const CLIENT_WEAK_PATTERNS: RegExp[] = [
  /client[-\s]?side(d)?/i,
];
const BOTH_PATTERNS: RegExp[] = [
  /client\s*(and|&|\+|und)\s*server/i,
  /both\s+(server\s+and\s+client|client\s+and\s+server|sides?)/i,
  /server\s*(and|&|\+|und)\s*client/i,
  /auf\s+server\s+und\s+client/i,
];

/**
 * Unterdrückt Treffer, die das Gegenteil bedeuten: "no server-side install",
 * "ohne Server" oder eine bloße Klammer-Erwähnung "(Server-side) mod".
 */
function isSuppressed(text: string, index: number, matchLength: number): boolean {
  const before = text.slice(Math.max(0, index - 24), index).toLowerCase();
  if (/\b(no|not|without|never|kein[e]?|ohne)\s*$/.test(before)) return true;
  return text[index - 1] === "(" && text[index + matchLength] === ")";
}

function firstEvidence(text: string, patterns: RegExp[], skipSuppressed = false): string[] {
  const found: string[] = [];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const index = match.index ?? 0;
    if (skipSuppressed && isSuppressed(text, index, match[0].length)) continue;
    const start = Math.max(0, index - 40);
    const snippet = text.slice(start, Math.min(text.length, index + match[0].length + 60)).replace(/\s+/g, " ").trim();
    found.push(snippet);
  }
  return [...new Set(found)];
}

export function inferSideFromText(text: string): SideInference {
  if (!text.trim()) return { side: null, strength: "none", evidence: [] };
  const both = firstEvidence(text, BOTH_PATTERNS);
  if (both.length) return { side: "both", strength: "strong", evidence: both.slice(0, 2) };
  const serverStrong = firstEvidence(text, SERVER_STRONG_PATTERNS, true);
  const clientStrong = firstEvidence(text, CLIENT_STRONG_PATTERNS);
  // "client-side UI für Server-Mods" ist häufig; eine starke Server-Anforderung
  // oder eine starke Client-Only-Aussage gewinnt gegen bloße Erwähnungen.
  if (serverStrong.length && clientStrong.length) {
    return { side: "both", strength: "strong", evidence: [...serverStrong, ...clientStrong].slice(0, 2) };
  }
  if (serverStrong.length) return { side: "server", strength: "strong", evidence: serverStrong.slice(0, 2) };
  if (clientStrong.length) return { side: "client", strength: "strong", evidence: clientStrong.slice(0, 2) };
  const serverWeak = firstEvidence(text, SERVER_WEAK_PATTERNS, true);
  if (serverWeak.length) return { side: "server", strength: "weak", evidence: serverWeak.slice(0, 2) };
  const clientWeak = firstEvidence(text, CLIENT_WEAK_PATTERNS);
  if (clientWeak.length) return { side: "client", strength: "weak", evidence: clientWeak.slice(0, 2) };
  return { side: null, strength: "none", evidence: [] };
}

export interface EffectiveSide {
  declared: string;
  inferred: InferredSide;
  evidence: string[];
  effective: string;
  /** true, wenn der Text das deklarierte Feld korrigiert oder ergänzt. */
  adjusted: boolean;
}

/**
 * Effektive Seite für Filter und Anzeige: das deklarierte Feld gilt, solange
 * der Text nicht klar widerspricht (bzw. es ergänzt).
 * - declared "client" + Text "server"      -> server (auch schwacher Beleg)
 * - declared "both"   + Text "server only" -> server (starker Beleg)
 * - declared "server" + Text "client only" -> client (nur starker Beleg;
 *   "client-side UI" allein lässt Server-Mods unangetastet)
 */
export function effectiveSide(declaredRaw: string, summary: string, description?: string): EffectiveSide {
  const declared = declaredRaw.trim().toLowerCase() || "unknown";
  const inference = inferSideFromText(`${summary}\n${description ?? ""}`);
  const { side: inferred, strength } = inference;
  let effective = declared;
  if (inferred === "server") {
    if (declared !== "server" && (strength === "strong" || declared === "client" || declared === "unknown")) {
      effective = "server";
    }
  } else if (inferred === "client") {
    if (strength === "strong" && (declared === "server" || declared === "both")) effective = "client";
  } else if (inferred === "both" && (declared === "client" || declared === "server")) {
    effective = "both";
  }
  return {
    declared,
    inferred,
    evidence: effective !== declared ? inference.evidence : [],
    effective,
    adjusted: effective !== declared,
  };
}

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
  const add = (code: string, label: string, detail: string, weight: number) => flags.push({ code, label, detail, weight });

  const summary = mod.summary.trim();
  const hasDetail = mod.descriptionText !== undefined;
  const text = (mod.descriptionText ?? "").trim();

  /* ---- Pflege-Risiko (Artefakt-Ebene, keine inhaltliche Qualitätsnote) ---- */
  if (!mod.logoUrl) add("no-logo", "Logo/Cover", "Kein Logo/Cover hinterlegt", 6);
  if (summary.length === 0) add("empty-summary", "Kurzbeschreibung", "Keine Kurzbeschreibung", 18);
  else if (summary.length < 40) add("short-summary", "Kurzbeschreibung", "Kurzbeschreibung unter 40 Zeichen", 10);
  if (mod.tags.length === 0) add("no-tags", "Tags", "Keine Tags", 8);
  else if (mod.tags.length === 1) add("single-tag", "Tags", "Nur ein Tag", 3);
  if (/\b(test|temp|temporary|copy|clone)\b/i.test(mod.name)) {
    add("test-name", "Mod-Name", "Name wirkt wie Test-/Arbeitsname", 12);
  }
  if (context.duplicateSummaryCount !== undefined && context.duplicateSummaryCount >= 3) {
    add("duplicate-summary", "Kurzbeschreibung", "Gleiche Kurzbeschreibung in mehreren Einträgen", 12);
  }
  if (!recent) {
    if (mod.downloads < 10) add("barely-downloaded", "Downloads", "Kaum Downloads", 6);
    else if (mod.downloads < 100) add("few-downloads", "Downloads", "Wenige Downloads (< 100)", 3);
    if (mod.follows === 0) add("no-follows", "Follower", "Keine Follower", 5);
    if (mod.commentCount === 0) add("no-comments", "Kommentare", "Keine Kommentare", 3);
  }
  if (hasDetail) {
    if (text.length === 0) add("empty-description", "Beschreibung", "Keine Beschreibung", 20);
    else if (text.length < 200) add("short-description", "Beschreibung", "Beschreibung unter 200 Zeichen", 16);
    else if (text.length < 500) add("brief-description", "Beschreibung", "Beschreibung unter 500 Zeichen", 8);
    if ((mod.releaseCount ?? 0) <= 1) add("single-release", "Releases", "Nur ein Release", 6);
    const labels = new Set((mod.linkLabels ?? []).map((l) => l.toLowerCase()));
    // Der Quellcode-Link zählt nicht mehr ins Pflege-Risiko, sondern in die
    // Zuverlässigkeit (D-038) - dort zusammen mit dem Git-Preflight.
    if (!labels.has("wiki") && !labels.has("projektseite") && !labels.has("homepage")) {
      add("no-project-links", "Projekt-/Wiki-Links", "Keine Projekt-/Wiki-Links", 4);
    }
  }

  const effortRisk = Math.min(100, flags.reduce((sum, f) => sum + f.weight, 0));
  const effortBand: EffortBand = !recent && age === null && !hasDetail && effortRisk < 10
    ? "unknown"
    : effortRisk >= 45 ? "low-effort-verdacht"
    : effortRisk >= 25 ? "auffallend"
    : "unauffaellig";

  /* ---- Zuverlässigkeit (D-038): Quellcode-Link + Git-Aktivität ---- */
  const hasSourceLink = hasDetail && (mod.linkLabels ?? []).some((l) => l.toLowerCase() === "quellcode");
  const git = context.git ?? null;
  let reliability: ModReliability;
  if (!hasDetail) {
    reliability = { score: null, band: "unknown", hasSourceLink: false, git: null, factors: [] };
  } else {
    const factors: string[] = [];
    let score: number;
    if (!hasSourceLink) {
      score = 35;
      factors.push("Kein Quellcode-Link hinterlegt");
    } else {
      factors.push("Quellcode-Link hinterlegt");
      const day = git?.lastActivity?.slice(0, 10) ?? "unbekannt";
      switch (git?.state) {
        case "active": score = 95; factors.push(`Git-Repo aktiv (letzte Änderung ${day})`); break;
        case "quiet": score = 80; factors.push(`Git-Repo ruhig (letzte Änderung ${day})`); break;
        case "inactive": score = 55; factors.push(`Git-Repo inaktiv (letzte Änderung ${day})`); break;
        case "archived": score = 40; factors.push("Git-Repo archiviert"); break;
        case "unreachable": score = 60; factors.push("Git-Repo nicht erreichbar"); break;
        default: score = 70; factors.push("Git-Aktivität nicht geprüft");
      }
    }
    const band: ReliabilityBand = score >= 80 ? "hoch" : score >= 55 ? "mittel" : "niedrig";
    reliability = { score, band, hasSourceLink, git, factors };
  }

  /* ---- Seite / Server-Filterung ---- */
  const sideInfo = effectiveSide(mod.side, summary, hasDetail ? text : undefined);
  const declared = sideInfo.declared;
  const isServerOnly = sideInfo.effective === "server";
  const isClientOnly = sideInfo.effective === "client";
  const serverSpecificTag = mod.tags.some((t) => t.trim().toLowerCase() === SERVER_TAG);

  return {
    effortRisk,
    effortBand,
    flags,
    side: {
      declared,
      inferred: sideInfo.inferred,
      evidence: sideInfo.evidence,
      effective: sideInfo.effective,
      adjusted: sideInfo.adjusted,
      isServerOnly,
      isClientOnly,
      playerVisible: matchesSideScope(sideInfo.effective, "player"),
      serverInstallable: matchesSideScope(sideInfo.effective, "server-installable"),
      serverSpecificTag,
      tagConsistent: serverSpecificTag ? isServerOnly || declared === "both" : true,
    },
    detailComplete: hasDetail,
    reliability,
  };
}

