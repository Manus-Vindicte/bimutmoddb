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
import { ok, type Result } from "@/contracts/common";
import { catalogPlacement, listVintageDiscoveryPool } from "./vintage-moddb";

export interface DiscoverySection {
  key: "rising" | "new-releases" | "updates";
  title: string;
  rationale: string;
  items: VintageModSummary[];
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

export async function homeDiscovery(limit = 4): Promise<Result<HomeDiscovery>> {
  const pool = await listVintageDiscoveryPool();
  if (!pool.ok) return pool;

  const all = pool.data.filter(mod => catalogPlacement(mod) === "mods");
  if (all.length === 0) {
    return ok({
      poolSize: 0,
      sections: [
        { key: "rising", title: "Aufsteigend", rationale: "Offizieller Trend-Wert der ModDB.", items: [] },
        { key: "new-releases", title: "Neue Releases", rationale: "Zuletzt veröffentlichte Mods.", items: [] },
        { key: "updates", title: "Updates", rationale: "Etablierte Mods mit frischem Release.", items: [] },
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
        title: "Aufsteigend",
        rationale: "Mods mit positivem offiziellem Trend-Wert der ModDB.",
        items: rising,
      },
      {
        key: "new-releases",
        title: "Neue Releases",
        rationale: "Zuletzt veröffentlichte Mods, neueste zuerst.",
        items: newReleases,
      },
      {
        key: "updates",
        title: "Updates",
        rationale: `Etablierte Mods (Downloads ≥ ${establishedThreshold.toLocaleString("de-DE")}) mit frischem Release.`,
        items: updates,
      },
    ],
  });
}
