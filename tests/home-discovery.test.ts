import { beforeEach, describe, expect, it, vi } from "vitest";

const base = {
  assetid: 0,
  summary: "Test entry",
  author: "Test Author",
  urlalias: null,
  modidstrs: [] as string[],
  side: "both",
  type: "mod",
  logo: null,
  downloads: 0,
  follows: 0,
  trendingpoints: 0,
  comments: 0,
  tags: [] as string[],
  lastreleased: "2026-01-01 00:00:00",
};

function mod(id: number, patch: Partial<typeof base>) {
  return { ...base, modid: id, name: `Mod ${id}`, ...patch };
}

let homeDiscovery: typeof import("@/services/home-discovery").homeDiscovery;
let buildMixedDiscoveryItems: typeof import("@/services/home-discovery").buildMixedDiscoveryItems;
let recentPlayerChoiceActivity: typeof import("@/services/home-discovery").recentPlayerChoiceActivity;

beforeEach(async () => {
  vi.resetModules(); // frischer Prozess-Cache pro Test
  vi.unstubAllGlobals();
  ({
    homeDiscovery,
    buildMixedDiscoveryItems,
    recentPlayerChoiceActivity,
  } = await import("@/services/home-discovery"));
});

describe("home discovery read models", () => {
  it("derives rising, new releases and updates from one live pool", async () => {
    const mods = [
      mod(6, { side: "server", trendingpoints: 500 }),
      mod(7, { tags: ["Server-Specific"], trendingpoints: 600 }),
      mod(1, { trendingpoints: 5, downloads: 5000, lastreleased: "2026-11-20 00:00:00" }),
      mod(2, { trendingpoints: 9, downloads: 1000, lastreleased: "2026-11-01 00:00:00" }),
      mod(3, { trendingpoints: 0, downloads: 9000, lastreleased: "2026-12-01 00:00:00" }),
      mod(4, { trendingpoints: 2, downloads: 8000, lastreleased: "2026-11-28 00:00:00" }),
      mod(5, { trendingpoints: 0, downloads: 6000, lastreleased: "2026-10-01 00:00:00" }),
    ];
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ statuscode: 200, mods }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await homeDiscovery(2);

    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    if (!result.ok) return;
    const [rising, newReleases, updates] = result.data.sections;
    expect(rising.items.map((m) => m.id)).toEqual([2, 1]);
    expect(newReleases.items.map((m) => m.id)).toEqual([3, 4]);
    // Median der Downloads = 6000; etabliert sind 3, 4, 5; 3 und 4 sind bereits
    // in "Neue Releases" gezeigt, also bleibt 5 für "Updates".
    expect(updates.items.map((m) => m.id)).toEqual([5]);
    expect(result.data.poolSize).toBe(5);
  });

  it("does not repeat a mod across sections", async () => {
    const mods = [
      mod(1, { trendingpoints: 3, downloads: 500, lastreleased: "2026-12-02 00:00:00" }),
      mod(2, { trendingpoints: 1, downloads: 400, lastreleased: "2026-12-01 00:00:00" }),
      mod(3, { trendingpoints: 0, downloads: 300, lastreleased: "2026-11-30 00:00:00" }),
    ];
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ statuscode: 200, mods }), { status: 200 })));

    const result = await homeDiscovery(2);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const ids = result.data.sections.flatMap((section) => section.items.map((m) => m.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("returns the adapter error instead of inventing sections", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })));

    const result = await homeDiscovery();

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain("HTTP 503");
  });

  it("interleaves all four discovery areas without duplicates in mixed carousel order", async () => {
    const mods = [
      mod(1, { trendingpoints: 12, downloads: 200, lastreleased: "2026-12-10 00:00:00" }),
      mod(2, { trendingpoints: 8, downloads: 150, lastreleased: "2026-12-09 00:00:00" }),
      mod(3, { trendingpoints: 0, downloads: 100, lastreleased: "2026-12-12 00:00:00" }),
      mod(4, { trendingpoints: 0, downloads: 90, lastreleased: "2026-12-11 00:00:00" }),
      mod(5, { trendingpoints: 0, downloads: 5000, lastreleased: "2026-11-20 00:00:00" }),
      mod(6, { trendingpoints: 0, downloads: 4000, lastreleased: "2026-11-18 00:00:00" }),
      mod(7, { trendingpoints: 0, downloads: 99000, lastreleased: "2026-10-01 00:00:00" }),
      mod(8, { trendingpoints: 0, downloads: 88000, lastreleased: "2026-09-01 00:00:00" }),
    ];
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ statuscode: 200, mods }), { status: 200 })));

    const result = await homeDiscovery(2, "de");
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const rankedMods = [7, 8, 5, 1].map((id) => ({
      id,
      assetId: 0,
      name: `Mod ${id}`,
      summary: "Test",
      author: "Author",
      alias: null,
      identifiers: [],
      side: "both",
      kind: "mod",
      logoUrl: null,
      downloads: id === 7 ? 99000 : 1000,
      follows: 10,
      trendingPoints: 0,
      commentCount: 5,
      tags: [],
      lastReleased: "2026-12-01 00:00:00",
      originalUrl: null,
    }));

    const mixed = buildMixedDiscoveryItems(result.data.sections, rankedMods, "de", 2);
    expect(mixed.slice(0, 4).map((item) => item.areaKey)).toEqual([
      "rising",
      "new-releases",
      "updates",
      "ranks",
    ]);
    const mixedIds = mixed.map((item) => item.mod.id);
    expect(new Set(mixedIds).size).toBe(mixedIds.length);
    expect(mixedIds).toContain(7);
  });

  it("derives recent hero activity strictly from real community engagement signals", () => {
    const empty = recentPlayerChoiceActivity([
      {
        id: 10,
        assetId: 0,
        name: "Quiet Mod",
        summary: "",
        author: "A",
        alias: null,
        identifiers: [],
        side: "both",
        kind: "mod",
        logoUrl: null,
        downloads: 10,
        follows: 0,
        trendingPoints: 0,
        commentCount: 0,
        tags: [],
        lastReleased: "2026-12-10 00:00:00",
        originalUrl: null,
      },
    ]);
    expect(empty).toEqual([]);

    const active = recentPlayerChoiceActivity([
      {
        id: 11,
        assetId: 0,
        name: "Active Mod",
        summary: "",
        author: "Builder",
        alias: null,
        identifiers: [],
        side: "both",
        kind: "mod",
        logoUrl: null,
        downloads: 500,
        follows: 120,
        trendingPoints: 4,
        commentCount: 18,
        tags: [],
        lastReleased: "2026-12-12 00:00:00",
        originalUrl: null,
      },
    ], "de", 3);
    expect(active).toHaveLength(1);
    expect(active[0]).toMatchObject({
      modId: 11,
      modName: "Active Mod",
      href: "/vintage-mods/11?tab=community",
      badge: "Trend +4",
    });
    expect(active[0].detail).toContain("18 Kommentare");
  });
});
