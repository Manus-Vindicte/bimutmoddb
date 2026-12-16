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

import type { Locale } from "@/contracts/common";
import { translate } from "@/i18n/dictionary";
import type { StringKey } from "@/i18n/de";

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
  /** Nur auf der Detailseite verfügbar: Anzahl weiterer Medien/Screenshots. */
  screenshotCount?: number;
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
  /** Bewertungen aus unserem eigenen System (nur wo vorhanden, z. B. Bismut-Reviews). */
  communityRating?: { positive: number; negative: number } | null;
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

/** Ein gewichteter Teil-Score; score null = für diesen Mod nicht verfügbar. */
export interface QualityPart {
  key: string;
  label: string;
  weight: number;
  score: number | null;
}

/** Qualität des Veroeffentlichungsbeitrags (D-042): 25% Profilbild, 25% Medien, 50% Inhalt. */
export interface PublicationQuality {
  score: number;
  parts: QualityPart[];
  /**
   * D-048: Ein Eintrag ohne Bild (kein Logo/Cover) ist ein direkter
   * Low-effort-Fall - unabhaengig davon, wie gut die Textteile sind.
   */
  lowEffort: boolean;
  /** Menschenlesbare Begruendung fuer das Low-effort-Badge. */
  lowEffortReasons: string[];
}

/** Community-Qualitaet (D-042): 15% Interaktionen, 15% Follows, 15% Downloads, 55% Bewertungen. */
export interface CommunityQuality {
  score: number;
  parts: QualityPart[];
  /** false, wenn unser System fuer diesen Mod keine Bewertungen hat (Anteil entfaellt). */
  ratingAvailable: boolean;
}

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
  /** Qualitaet des Veroeffentlichungsbeitrags (Profilbild, Medien, Inhalt). */
  publicationQuality: PublicationQuality;
  /** Community-Qualitaet aus Interaktionen, Follows, Downloads und Bewertungen. */
  communityQuality: CommunityQuality;
}

export function hasServerTag(tags: readonly string[]) {
  return tags.some(tag => tag.trim().toLowerCase() === "server-specific");
}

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

/**
 * Explizite Deklaration KI-gestützter Entwicklung (D-095): starke
 * Formulierungen in Kurzbeschreibung/Langtext, Negationen ausgeschlossen.
 * Kein Score-Feld und kein Ranking-Signal (D-028 bleibt) – die Erkennung
 * steuert nur, ob der Neutralitäts-Hinweis (Owner-Zitat) angezeigt wird.
 * Der Tag "Entity Logic(AI)" zählt nicht (Kreaturen-Logik, D-028).
 */
const AI_SUPPORT_PATTERNS: RegExp[] = [
  /\bAI[- ]generated\b/gi,
  /\bAI[- ]assisted\b/gi,
  /\b(created|made|built|developed|written|coded|generated) with (the help of )?(AI|ChatGPT|Claude|GPT(?:[- ]?\d+)?)\b/gi,
  /\bwith the help of (AI|ChatGPT|Claude)\b/gi,
  /\bKI[- ]?(generiert|gestützt(?:e[nrms]?)?|gestuetzt(?:e[nrms]?)?|erstellt|unterstützt|unterstuetzt|assistiert)\b/gi,
  /\bmit KI (erstellt|entwickelt|gebaut|gemacht|erzeugt)\b/gi,
  /\b(durch|mithilfe von|mit Unterstützung von) KI\b/gi,
];
const AI_NEGATION_BEFORE = /(?:^|[\s,;:])((?:not|no|never|without|kein(?:e|en|er|em)?|ohne|nicht)\b[^.!?\n]{0,24})$/i;

export function declaresAiSupportedDevelopment(text: string): boolean {
  for (const pattern of AI_SUPPORT_PATTERNS) {
    for (const match of text.matchAll(pattern)) {
      const before = text.slice(Math.max(0, match.index - 40), match.index);
      if (!AI_NEGATION_BEFORE.test(before)) return true;
    }
  }
  return false;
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

/** Server-Anforderung einer Mod (D-073): ausschliesslich das offizielle `side`-Feld. */
export type ServerRequirementKey = "server-only" | "server-and-client" | "client-only" | "unknown";

export interface ServerRequirementGroup<T> {
  key: ServerRequirementKey;
  label: string;
  hint: string;
  mods: T[];
}

const SERVER_REQUIREMENT_KEYS: Record<ServerRequirementKey, [StringKey, StringKey]> = {
  "server-only": ["group.serverOnly.label", "group.serverOnly.hint"],
  "server-and-client": ["group.serverAndClient.label", "group.serverAndClient.hint"],
  "client-only": ["group.serverClientOnly.label", "group.serverClientOnly.hint"],
  unknown: ["group.unknown.label", "group.unknown.hint"],
};

/**
 * Gruppiert Mods pro Server-Anforderung (Owner 2026-12-15, D-073):
 * zuerst Server-only, dann Universal, Client und Unbekannt.
 * Leere Gruppen entfallen; die Reihenfolge innerhalb einer Gruppe bleibt.
 */
/** Spieler-Anforderung (D-089): Client-only zuerst, dann Universal, dann unbekannt. */
export type PlayerRequirementKey = "client-only" | "universal" | "unknown";

export interface PlayerRequirementGroup<T> {
  key: PlayerRequirementKey;
  label: string;
  hint: string;
  mods: T[];
}

const PLAYER_REQUIREMENT_KEYS: Record<PlayerRequirementKey, [StringKey, StringKey]> = {
  "client-only": ["group.clientOnly.label", "group.clientOnly.hint"],
  universal: ["group.universal.label", "group.universal.hint"],
  unknown: ["group.unknown.label", "group.unknown.hint"],
};

/**
 * Gruppiert den Spielerkatalog in Client-only und Universal (D-089, Owner):
 * nur das offizielle `side`-Feld, gleiche Regeln wie bei den Server-Mods.
 */
export function groupModsByPlayerRequirement<T extends { side: string }>(mods: readonly T[], locale: Locale = "de"): PlayerRequirementGroup<T>[] {
  const buckets = new Map<PlayerRequirementKey, T[]>();
  for (const mod of mods) {
    const s = mod.side.trim().toLowerCase();
    const key: PlayerRequirementKey = s === "client"
      ? "client-only"
      : s === "both" || s === "universal"
        ? "universal"
        : "unknown";
    const bucket = buckets.get(key);
    if (bucket) bucket.push(mod);
    else buckets.set(key, [mod]);
  }
  return (["client-only", "universal", "unknown"] as PlayerRequirementKey[])
    .filter((key) => (buckets.get(key)?.length ?? 0) > 0)
    .map((key) => ({
      key,
      label: translate(locale, PLAYER_REQUIREMENT_KEYS[key][0]),
      hint: translate(locale, PLAYER_REQUIREMENT_KEYS[key][1]),
      mods: buckets.get(key) as T[],
    }));
}

export function groupModsByServerRequirement<T extends { side: string }>(mods: readonly T[], locale: Locale = "de"): ServerRequirementGroup<T>[] {
  const buckets = new Map<ServerRequirementKey, T[]>();
  for (const mod of mods) {
    const s = mod.side.trim().toLowerCase();
    const key: ServerRequirementKey = s === "server"
      ? "server-only"
      : s === "both" || s === "universal"
        ? "server-and-client"
        : s === "client" ? "client-only" : "unknown";
    const bucket = buckets.get(key);
    if (bucket) bucket.push(mod);
    else buckets.set(key, [mod]);
  }
  return (["server-only", "server-and-client", "client-only", "unknown"] as ServerRequirementKey[])
    .filter((key) => (buckets.get(key)?.length ?? 0) > 0)
    .map((key) => ({
      key,
      label: translate(locale, SERVER_REQUIREMENT_KEYS[key][0]),
      hint: translate(locale, SERVER_REQUIREMENT_KEYS[key][1]),
      mods: buckets.get(key) as T[],
    }));
}

function ageDays(lastReleased: string | null, now: Date): number | null {
  if (!lastReleased) return null;
  const t = Date.parse(lastReleased.includes("T") ? lastReleased : `${lastReleased.replace(" ", "T")}Z`);
  if (Number.isNaN(t)) return null;
  return Math.max(0, (now.getTime() - t) / 86_400_000);
}

/* ---- Qualitaets-Kennzahlen (D-042) ---- */

/**
 * Schwellwerte aus dem Live-Bestand der ModDB (2026-12-06, 9.791 Mods):
 * Median (p50), 90. Perzentil (p90) und Maximum je Kennzahl. Die
 * Normalisierung ist stueckweise linear (p50 = 50, p90 = 90, Maximum = 100).
 */
export const COMMUNITY_THRESHOLDS = {
  downloads: { p50: 942, p90: 13_365, max: 1_263_482 },
  follows: { p50: 22, p90: 233, max: 8_720 },
  comments: { p50: 5, p90: 50, max: 2_530 },
} as const;

function normalizeMetric(value: number, t: { p50: number; p90: number; max: number }): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value <= t.p50) return Math.round((50 * value) / t.p50);
  if (value <= t.p90) return Math.round(50 + (40 * (value - t.p50)) / (t.p90 - t.p50));
  return Math.round(90 + (10 * Math.min(1, (value - t.p90) / Math.max(1, t.max - t.p90))));
}

/** Gewichteter Mittelwert; nicht verfuegbare Teile werden renormalisiert. */
function weightedScore(parts: QualityPart[]): number {
  const available = parts.filter((part) => part.score !== null);
  const totalWeight = available.reduce((sum, part) => sum + part.weight, 0);
  if (totalWeight === 0) return 0;
  const sum = available.reduce((acc, part) => acc + part.weight * (part.score ?? 0), 0);
  return Math.round(sum / totalWeight);
}

/** 25% Profilbild + 25% weitere Medien + 50% Inhalt (Beschreibung, Links, Meta). */
export function publicationQuality(mod: VintageModForAnalysis, hasDetail: boolean, text: string, summary: string): PublicationQuality {
  const parts: QualityPart[] = [
    { key: "logo", label: "Profilbild/Logo", weight: 25, score: mod.logoUrl ? 100 : 0 },
  ];
  if (mod.screenshotCount !== undefined) {
    const count = mod.screenshotCount;
    parts.push({ key: "media", label: "Weitere Medien", weight: 25, score: count === 0 ? 0 : count === 1 ? 40 : count === 2 ? 70 : 100 });
  } else {
    parts.push({ key: "media", label: "Weitere Medien", weight: 25, score: null });
  }
  parts.push({
    key: "description", label: "Beschreibung", weight: 20,
    score: hasDetail ? (text.length === 0 ? 0 : text.length < 200 ? 40 : text.length < 500 ? 70 : 100) : null,
  });
  if (hasDetail) {
    const labels = new Set((mod.linkLabels ?? []).map((label) => label.toLowerCase()));
    let linkScore = 0;
    if (labels.has("quellcode")) linkScore += 40;
    if (labels.has("wiki") || labels.has("projektseite") || labels.has("homepage")) linkScore += 30;
    if (labels.has("issue-tracker")) linkScore += 30;
    parts.push({ key: "links", label: "Links", weight: 15, score: Math.min(100, linkScore) });
  } else {
    parts.push({ key: "links", label: "Links", weight: 15, score: null });
  }
  const metaSignals = [
    summary.length >= 40 ? 100 : summary.length > 0 ? 50 : 0,
    mod.tags.length >= 2 ? 100 : mod.tags.length === 1 ? 50 : 0,
  ];
  if (hasDetail) metaSignals.push((mod.releaseCount ?? 0) >= 2 ? 100 : 0);
  parts.push({ key: "meta", label: "Metadaten", weight: 15, score: Math.round(metaSignals.reduce((a, b) => a + b, 0) / metaSignals.length) });

  // D-048 (Owner): Eintraege ohne Bild werden haerter bestraft als ein reiner
  // Gewichtsabzug. Ohne Logo/Cover gilt der Eintrag direkt als Low effort und
  // die Veroeffentlichungsqualitaet ist auf 35/100 gedeckelt - die Textteile
  // koennen das fehlende Bild nicht mehr ausgleichen.
  const lowEffortReasons: string[] = [];
  if (!mod.logoUrl) lowEffortReasons.push("Kein Bild: kein Logo/Cover hinterlegt");
  if (hasDetail && mod.screenshotCount === 0 && !mod.logoUrl) lowEffortReasons.push("Auch keine weiteren Medien/Screenshots");
  const lowEffort = lowEffortReasons.length > 0;
  const score = weightedScore(parts);
  return { score: lowEffort ? Math.min(score, 35) : score, parts, lowEffort, lowEffortReasons };
}

/** 15% Interaktionen + 15% Follows + 15% Downloads + 55% Bewertungen (falls vorhanden). */
export function communityQuality(mod: VintageModForAnalysis, rating: { positive: number; negative: number } | null): CommunityQuality {
  const parts: QualityPart[] = [
    { key: "interactions", label: "Interaktionen", weight: 15, score: normalizeMetric(mod.commentCount, COMMUNITY_THRESHOLDS.comments) },
    { key: "follows", label: "Follows", weight: 15, score: normalizeMetric(mod.follows, COMMUNITY_THRESHOLDS.follows) },
    { key: "downloads", label: "Downloads", weight: 15, score: normalizeMetric(mod.downloads, COMMUNITY_THRESHOLDS.downloads) },
  ];
  // Negative Bewertungen wiegen 1.5-fach: eine schlechte Erfahrung zaehlt mehr
  // als eine gute, damit der Score nicht durch viele neutrale Positiv-Klicks steigt.
  const positive = Math.max(0, rating?.positive ?? 0);
  const negative = Math.max(0, rating?.negative ?? 0);
  const ratingTotal = positive + 1.5 * negative;
  parts.push({
    key: "rating", label: "Community-Bewertung", weight: 55,
    score: rating && ratingTotal > 0 ? Math.round((100 * positive) / ratingTotal) : null,
  });
  return { score: weightedScore(parts), parts, ratingAvailable: Boolean(rating && ratingTotal > 0) };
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

  /* ---- Veroeffentlichungs- und Community-Qualitaet (D-042) ---- */
  const publication = publicationQuality(mod, hasDetail, text, summary);
  const community = communityQuality(mod, context.communityRating ?? null);

  /* ---- Seite / Server-Filterung ---- */
  const sideInfo = effectiveSide(mod.side, summary, hasDetail ? text : undefined);
  const declared = sideInfo.declared;
  const isServerOnly = sideInfo.effective === "server";
  const isClientOnly = sideInfo.effective === "client";
  const serverSpecificTag = hasServerTag(mod.tags);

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
    publicationQuality: publication,
    communityQuality: community,
  };
}

