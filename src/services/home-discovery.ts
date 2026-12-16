/**
 * Home-Discovery-Read-Models (D-032): Aufsteigend / Neue Releases / Updates
 * aus dem echten Vintage-ModDB-Pool. Reine Ableitung - die UI sortiert nicht
 * selbst und keine Regel liegt in einer Komponente.
 *
 * Heuristiken (alle erklärbar und ohne erfundene Historie):
 * - Aufsteigend: offizieller Trend-Wert der ModDB (`trendingpoints`) > 0.
 * - Neue Releases: jüngstes `lastreleased`.
 * - Updates: etablierte Mods (Downloads ≥ Median des Pools) mit frischem
 *   Release - "bekannte Mod wurde kürzlich aktualisiert".
 * Es gibt in der öffentlichen API keine Erstellungs-/Änderungshistorie;
 * deshalb keine Behauptung über "neu vs. Update" desselben Eintrags, sondern
 * getrennte, nachvollziehbare Kriterien.
 */
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import { ok, type Locale, type Result } from "@/contracts/common";
import { translate } from "@/i18n/dictionary";
import { catalogPlacement, listVintageDiscoveryPool, listVintageMods } from "./vintage-moddb";

export type DiscoveryAreaKey = "rising" | "new-releases" | "updates" | "ranks";

export interface DiscoverySection {
  key: "rising" | "new-releases" | "updates";
  title: string;
  rationale: string;
  items: VintageModSummary[];
}

export interface MixedDiscoveryItem {
  mod: VintageModSummary;
  areaKey: DiscoveryAreaKey;
  areaLabel: string;
}

export interface HeroPlayerChoiceActivityItem {
  modId: number;
  modName: string;
  author: string;
  href: string;
  badge: string;
  detail: string;
  lastReleased: string | null;
}

export interface HomeDiscovery {
  sections: DiscoverySection[];
  poolSize: number;
}

function releaseTime(mod: VintageModSummary): number {
  if (!mod.lastReleased) return 0;
  const value = Date.parse(mod.lastReleased.includes("T") ? mod.lastReleased : `${mod.lastReleased.replace(" ", "T")}Z`);
  return Number.isNaN(value) ? 0 : value;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

export async function homeDiscovery(limit = 4, locale: Locale = "de"): Promise<Result<HomeDiscovery>> {
  const pool = await listVintageDiscoveryPool();
  if (!pool.ok) return pool;

  const all = pool.data.filter(mod => catalogPlacement(mod) === "mods");
  if (all.length === 0) {
    return ok({
      poolSize: 0,
      sections: [
        { key: "rising", title: translate(locale, "discovery.rising"), rationale: translate(locale, "discovery.rising.rationale"), items: [] },
        { key: "new-releases", title: translate(locale, "discovery.newReleases"), rationale: translate(locale, "discovery.newReleases.rationale"), items: [] },
        { key: "updates", title: translate(locale, "discovery.updates"), rationale: translate(locale, "discovery.updates.rationale", { threshold: 0 }), items: [] },
      ],
    });
  }

  const shown = new Set<number>();
  const take = (candidates: VintageModSummary[]): VintageModSummary[] => {
    const picked: VintageModSummary[] = [];
    for (const mod of candidates) {
      if (shown.has(mod.id)) continue;
      shown.add(mod.id);
      picked.push(mod);
      if (picked.length >= limit) break;
    }
    return picked;
  };

  const rising = take(
    [...all]
      .filter((mod) => mod.trendingPoints > 0)
      .sort((a, b) => b.trendingPoints - a.trendingPoints || b.downloads - a.downloads),
  );

  const newReleases = take(
    [...all].sort((a, b) => releaseTime(b) - releaseTime(a) || b.downloads - a.downloads),
  );

  const establishedThreshold = median(all.map((mod) => mod.downloads));
  const updates = take(
    [...all]
      .filter((mod) => mod.downloads >= establishedThreshold && mod.lastReleased)
      .sort((a, b) => releaseTime(b) - releaseTime(a) || b.downloads - a.downloads),
  );

  return ok({
    poolSize: all.length,
    sections: [
      {
        key: "rising",
        title: translate(locale, "discovery.rising"),
        rationale: translate(locale, "discovery.rising.rationale"),
        items: rising,
      },
      {
        key: "new-releases",
        title: translate(locale, "discovery.newReleases"),
        rationale: translate(locale, "discovery.newReleases.rationale"),
        items: newReleases,
      },
      {
        key: "updates",
        title: translate(locale, "discovery.updates"),
        rationale: translate(locale, "discovery.updates.rationale", {
          threshold: establishedThreshold.toLocaleString(locale === "en" ? "en-US" : "de-DE"),
        }),
        items: updates,
      },
    ],
  });
}

/**
 * Vermischt Einträge aus Aufsteigend, Neue Releases, Updates und Ranglisten
 * im Reißverschluss-Verfahren, sodass jeder Karussell-Ausschnitt alle Bereiche
 * abbildet ohne Mods zu doppeln.
 */
export function buildMixedDiscoveryItems(
  sections: DiscoverySection[],
  rankedMods: VintageModSummary[],
  locale: Locale = "de",
  limitPerArea = 4,
): MixedDiscoveryItem[] {
  const streams: { key: DiscoveryAreaKey; label: string; items: VintageModSummary[] }[] = [
    ...sections.map((section) => ({
      key: section.key as DiscoveryAreaKey,
      label: section.title,
      items: section.items,
    })),
    {
      key: "ranks" as const,
      label: translate(locale, "discovery.rankBadge"),
      items: rankedMods.filter((mod) => catalogPlacement(mod) === "mods"),
    },
  ];

  const seen = new Set<number>();
  const cursors = streams.map(() => 0);
  const pickedPerStream = streams.map(() => 0);
  const result: MixedDiscoveryItem[] = [];

  let progressed = true;
  while (progressed) {
    progressed = false;
    for (let sIndex = 0; sIndex < streams.length; sIndex++) {
      if (pickedPerStream[sIndex] >= limitPerArea) continue;
      const stream = streams[sIndex];
      while (cursors[sIndex] < stream.items.length) {
        const candidate = stream.items[cursors[sIndex]++];
        if (seen.has(candidate.id)) continue;
        seen.add(candidate.id);
        pickedPerStream[sIndex]++;
        result.push({
          mod: candidate,
          areaKey: stream.key,
          areaLabel: stream.label,
        });
        progressed = true;
        break;
      }
    }
  }

  return result;
}

/**
 * Leitet die jüngsten echten Community-Signale aus dem Live-ModDB-Pool ab
 * (Kommentare, Trend-Punkte, Follower), ohne fiktive Bewertungen zu erfinden.
 */
export function recentPlayerChoiceActivity(
  pool: VintageModSummary[],
  locale: Locale = "de",
  limit = 3,
): HeroPlayerChoiceActivityItem[] {
  const formatCount = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "de-DE");
  const candidates = pool
    .filter((mod) => catalogPlacement(mod) === "mods")
    .filter((mod) => mod.commentCount > 0 || mod.trendingPoints > 0 || mod.follows > 0)
    .sort((a, b) => {
      const activityScore = (m: VintageModSummary) =>
        m.trendingPoints * 4 + m.commentCount * 2 + Math.round(m.follows / 25);
      return releaseTime(b) - releaseTime(a) || activityScore(b) - activityScore(a) || b.downloads - a.downloads;
    })
    .slice(0, Math.max(limit * 3, limit));

  return candidates
    .sort((a, b) => (b.commentCount + b.trendingPoints * 2) - (a.commentCount + a.trendingPoints * 2) || releaseTime(b) - releaseTime(a))
    .slice(0, limit)
    .map((mod) => {
      const badge = mod.trendingPoints > 0
        ? translate(locale, "home.activityTrend", { points: mod.trendingPoints })
        : translate(locale, "home.activityComments", { count: formatCount(mod.commentCount) });
      const parts = [
        mod.commentCount > 0 ? translate(locale, "home.activityComments", { count: formatCount(mod.commentCount) }) : "",
        mod.follows > 0 ? translate(locale, "home.activityFollows", { count: formatCount(mod.follows) }) : "",
      ].filter(Boolean);
      return {
        modId: mod.id,
        modName: mod.name,
        author: mod.author,
        href: `/vintage-mods/${mod.id}?tab=community`,
        badge,
        detail: parts.join(" · ") || mod.author,
        lastReleased: mod.lastReleased,
      };
    });
}

export async function heroPlayerChoiceActivity(locale: Locale = "de", limit = 3): Promise<HeroPlayerChoiceActivityItem[]> {
  const [pool, ranked] = await Promise.all([listVintageDiscoveryPool(), listVintageMods("downloads")]);
  const source = pool.ok ? pool.data : ranked.ok ? ranked.data : [];
  return recentPlayerChoiceActivity(source, locale, limit);
}
