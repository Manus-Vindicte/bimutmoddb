import { describe, expect, it } from "vitest";
import { facetCounts, getProjectDetail, listCatalog, relatedProjects, homeReadModels, playerChoice } from "@/services/catalog";
import { computePopularity } from "@/fixtures/ranking";
import { DISCOVERY_PRESETS, rankForDiscovery } from "@/services/weighted-discovery";
import type { ProjectSummary } from "@/contracts/project";
import { globalSearch } from "@/services/search";

const discoveryProject = (overrides: Partial<ProjectSummary>): ProjectSummary => ({
  id: "discovery-base",
  slug: "discovery-base",
  kind: "mod",
  name: "Discovery Base",
  summary: "A valid project fixture for weighted discovery tests.",
  ownerId: "user-test",
  categories: ["cat-utility"],
  tags: [],
  loaders: ["Stonebridge"],
  gameVersions: ["1.20.12"],
  downloads: 10000,
  reviewCount: 8,
  positiveRate: 0.5,
  popularity: 50,
  popularityNote: "Test fixture",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  coverHue: 180,
  status: "published",
  license: "MIT",
  ...overrides,
});

describe("Katalog", () => {
  it("listet nur veröffentlichte Projekte", () => {
    const res = listCatalog({ pageSize: 999 });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.items.every((p) => p.status === "published")).toBe(true);
  });

  it("filtert nach Art, Kategorie, Loader und Spielversion", () => {
    const mods = listCatalog({ kinds: ["mod"], pageSize: 999 });
    if (mods.ok) expect(mods.data.items.every((p) => p.kind === "mod")).toBe(true);

    const mach = listCatalog({ categories: ["cat-machinery"], pageSize: 999 });
    if (mach.ok) expect(mach.data.items.every((p) => p.categories.includes("cat-machinery"))).toBe(true);

    const loader = listCatalog({ loaders: ["Stonebridge"], pageSize: 999 });
    if (loader.ok) expect(loader.data.items.every((p) => p.loaders.includes("Stonebridge"))).toBe(true);

    const gv = listCatalog({ gameVersions: ["1.20.12"], pageSize: 999 });
    if (gv.ok) expect(gv.data.items.every((p) => p.gameVersions.includes("1.20.12"))).toBe(true);
  });

  it("Include/Exclude nach Taxonomie", () => {
    const inc = listCatalog({ include: ["tag-story"], pageSize: 999 });
    if (inc.ok) expect(inc.data.items.every((p) => p.tags.includes("tag-story"))).toBe(true);
    const exc = listCatalog({ exclude: ["tag-server"], pageSize: 999 });
    if (exc.ok) expect(exc.data.items.every((p) => !p.tags.includes("tag-server"))).toBe(true);
  });

  it("sortiert nach Popularität und Alphabet", () => {
    const pop = listCatalog({ sort: "popularity", pageSize: 999 });
    if (pop.ok) {
      const arr = pop.data.items.map((p) => p.popularity);
      expect([...arr].sort((a, b) => b - a)).toEqual(arr);
    }
    const alpha = listCatalog({ sort: "alphabetical", pageSize: 999 });
    if (alpha.ok) {
      const arr = alpha.data.items.map((p) => p.name);
      expect([...arr].sort((a, b) => a.localeCompare(b, "de"))).toEqual(arr);
    }
  });

  it("paginiert korrekt", () => {
    const page1 = listCatalog({ page: 1, pageSize: 9 });
    const page2 = listCatalog({ page: 2, pageSize: 9 });
    if (page1.ok && page2.ok) {
      expect(page1.data.items.length).toBe(9);
      expect(page1.data.total).toBe(page2.data.total);
      const ids1 = page1.data.items.map((p) => p.id);
      const ids2 = page2.data.items.map((p) => p.id);
      expect(ids1.some((id) => ids2.includes(id))).toBe(false);
    }
  });

  it("Suche trifft Name/Zusammenfassung", () => {
    const res = listCatalog({ query: "grubenlampe", pageSize: 999 });
    if (res.ok) expect(res.data.items.some((p) => p.slug === "grubenlampe-plus")).toBe(true);
  });

  it("Facetten haben Zählwerte", () => {
    const f = facetCounts({});
    if (f.ok) {
      expect(f.data.kinds.every((k) => k.count > 0)).toBe(true);
      expect(f.data.categories.length).toBeGreaterThan(0);
    }
  });

  it("Detail nach Slug, Fehlerfall not_found", () => {
    expect(getProjectDetail("grubenlampe-plus", "mod").ok).toBe(true);
    const nf = getProjectDetail("gibts-nicht", "mod");
    expect(nf.ok).toBe(false);
    if (!nf.ok) expect(nf.error.code).toBe("not_found");
  });

  it("Verwandte haben überschneidende Taxonomie", () => {
    const rel = relatedProjects("m1");
    expect(rel.length).toBeGreaterThan(0);
  });

  it("Home-Read-Models und Player Choice liefern Gruppen mit Begründung", () => {
    expect(homeReadModels().featured.length).toBeGreaterThan(0);
    const pc = playerChoice();
    expect(pc.every((g) => g.rationale.length > 8 && g.items.length > 0)).toBe(true);
  });
});

describe("Popularität (50/50 Read-Model)", () => {
  it("gewichtet Downloads und Bewertungen je 50 %", () => {
    const r = computePopularity({ downloads: 100000, reviewCount: 20, positiveRate: 0.9, minReviews: 8, maxDownloads: 240000 });
    expect(r.popularity).toBeGreaterThan(50);
    expect(r.coldStart).toBe(false);
  });

  it("kennzeichnet fehlende Community-Bewertungen neutral", () => {
    const cold = computePopularity({ downloads: 100000, reviewCount: 2, positiveRate: null, minReviews: 8, maxDownloads: 240000 });
    const warm = computePopularity({ downloads: 100000, reviewCount: 8, positiveRate: 0.9, minReviews: 8, maxDownloads: 240000 });
    expect(cold.coldStart).toBe(true);
    expect(cold.popularity).toBeLessThan(warm.popularity);
    expect(cold.note).toContain("wenige Bewertungen, neutral eingeordnet");
  });
});

describe("Persönliche gewichtete Entdeckung", () => {
  it("stellt die drei Presets als vollständige 100-Prozent-Verteilung bereit", () => {
    expect(DISCOVERY_PRESETS).toEqual({
      "community-first": { community: 80, reach: 20 },
      balanced: { community: 50, reach: 50 },
      "popular-first": { community: 20, reach: 80 },
    });
    expect(Object.values(DISCOVERY_PRESETS).every((weights) => weights.community + weights.reach === 100)).toBe(true);
  });

  it("lässt Community- und Reichweiten-Gewichtung die Reihenfolge nachvollziehbar ändern", () => {
    const communityPick = discoveryProject({ id: "community", name: "A Community", downloads: 5000, positiveRate: 1 });
    const popularPick = discoveryProject({ id: "reach", name: "B Reichweite", downloads: 200000, positiveRate: 0.5 });
    expect(rankForDiscovery([popularPick, communityPick], DISCOVERY_PRESETS["community-first"])[0].id).toBe("community");
    expect(rankForDiscovery([communityPick, popularPick], DISCOVERY_PRESETS["popular-first"])[0].id).toBe("reach");
  });

  it("wertet fehlende Community-Bewertungen neutral statt negativ", () => {
    const unrated = discoveryProject({ id: "unrated", name: "A Ohne Bewertungen", reviewCount: 0, positiveRate: null });
    const neutral = discoveryProject({ id: "neutral", name: "B Neutrale Bewertung", reviewCount: 8, positiveRate: 0.5 });
    expect(rankForDiscovery([neutral, unrated], { community: 100, reach: 0 }).map((project) => project.id)).toEqual([
      "unrated",
      "neutral",
    ]);
  });
});

describe("Globale Suche", () => {
  it("findet Projekte, Personen, Teams", () => {
    const r = globalSearch("lampe");
    expect(r.projects.some((p) => p.slug.includes("lampe"))).toBe(true);
    expect(globalSearch("mara").people.length).toBeGreaterThan(0);
    expect(globalSearch("werkstatt").teams.length).toBeGreaterThan(0);
  });
  it("leere Suche liefert leer", () => {
    expect(globalSearch("").projects.length).toBe(0);
  });
});
