import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { catalogPlacement, modNameIndicatesServer, partitionCatalog, serverSelection, catalogSelection, getVintageMod, getVintageSideCounts, listVintageGameVersions, listVintageModpacks, listVintageMods, resetVintageModdbCachesForTests, searchVintageModpacks, searchVintageMods } from "@/services/vintage-moddb";

const summary = {
  modid: 42,
  assetid: 0,
  name: "  Test Mod  ",
  summary: "A test entry",
  author: "Test Author",
  urlalias: "test-mod",
  modidstrs: ["testmod"],
  side: "Both",
  type: "mod",
  logo: "https://moddbcdn.vintagestory.at/test-logo.png",
  downloads: 123,
  follows: 12,
  trendingpoints: 8,
  comments: 3,
  tags: ["utility"],
  lastreleased: "2026-01-01",
};

beforeEach(() => resetVintageModdbCachesForTests());
afterEach(() => vi.unstubAllGlobals());

describe("Vintage ModDB read-only adapter", () => {
  it.each(["client", "both", "universal", "unknown", "", " SERVER "])("places %s by exact tag before side", side => {
    expect(catalogPlacement({ side, tags: [" Server-Specific ", "SERVER-SPECIFIC"] })).toBe("projects");
    expect(catalogPlacement({ side, tags: ["server_specific", "server specific"] }))
      .toBe(side.trim().toLowerCase() === "server" ? "server" : "mods");
  });

  it("moves mods with 'Server' as a word in the name to the server catalog (D-088)", () => {
    // Live examples: declared side=both but named as server mods.
    expect(catalogPlacement({ name: "TFK Server Mod Loader", side: "both", tags: [] })).toBe("server");
    expect(catalogPlacement({ name: "Flawless Server Mod Downloader", side: "client", tags: [] })).toBe("server");
    expect(catalogPlacement({ name: "ModServerLoader", side: "universal", tags: [] })).toBe("server");
    expect(catalogPlacement({ name: "My Server-Side Tweaks", side: "both", tags: [] })).toBe("server");
    // No word boundary, no server word, or missing name: stays player-side.
    expect(catalogPlacement({ name: "Observer Mode", side: "both", tags: [] })).toBe("mods");
    expect(catalogPlacement({
      name: "Vintage Przygoda: Korony", side: "both", tags: [],
      summary: "Mod serwera Vintage Przygoda: Korony. Potrzebny tylko do gry na tym serwerze.",
    })).toBe("server");
    expect(catalogPlacement({
      name: "Observer Mode", side: "both", tags: [],
      summary: "Nie jest potrzebny tylko do gry na tym serwerze.",
    })).toBe("mods");
    expect(catalogPlacement({ side: "both", tags: [] })).toBe("mods");
    // The exact Server-Specific tag still wins over the name rule.
    expect(catalogPlacement({ name: "Nova Server Kit", side: "both", tags: ["Server-Specific"] })).toBe("projects");
    expect(modNameIndicatesServer("Servers of the North")).toBe(true);
    expect(modNameIndicatesServer("Preserver")).toBe(false);
  });

  it("counts and filters the same search response without guessing from descriptions", async () => {
    const mods = ["server", "both", "client", "both", "universal", "unknown"].map((side, index) => ({
      ...summary, side, modid: index + 1, summary: "server only",
      tags: index < 3 || index === 4 ? [" Server-Specific ", "SERVER-SPECIFIC"] : [],
    }));
    const fetchMock = vi.fn(async () => Response.json({ statuscode: 200, mods }));
    vi.stubGlobal("fetch", fetchMock);
    const pool = await searchVintageMods("map", "downloads", "all");
    if (!pool.ok) throw new Error(pool.error.message);
    const input = [...pool.data, { ...pool.data[0], id: 7, tags: [], side: " SERVER " }];
    const partition = partitionCatalog(input);
    expect(partition.projects.map(m => m.id)).toEqual([1, 2, 3, 5]);
    expect(partition.mods.map(m => m.id)).toEqual([4, 6]);
    expect(partition.server.map(m => m.id)).toEqual([7]);
    expect(Object.values(partition).flat()).toHaveLength(input.length);
    const { counts } = catalogSelection(pool.data, "all");
    const plain = serverSelection(pool.data, "discover");
    expect(plain.items).toEqual(catalogSelection(pool.data, "discover").items);
    expect(plain.categoryCounts.get("content")).toBe(3);
    const tagged = serverSelection(pool.data, "server", "content");
    expect(tagged.total).toBe(1);
    expect(tagged.items.map(mod => mod.id)).toEqual([1]);
    expect(tagged.counts.specific).toBe(4);
    expect(tagged.counts.discover).toBe(3);
    const empty = serverSelection(pool.data, "discover", "admin");
    expect(empty.items).toEqual([]);
    expect(empty.total).toBe(3);
    expect(empty.categoryCounts.get("content")).toBe(3);
    expect(counts).toEqual({ all: 6, client: 1, universal: 3, server: 1, discover: 3, specific: 4, installable: 4, player: 5 });
    for (const key of Object.keys(counts) as (keyof typeof counts)[]) {
      expect(catalogSelection(pool.data, key).items).toHaveLength(counts[key]);
    }
    expect(catalogSelection(pool.data, "discover").items.map(mod => mod.id)).toEqual([1, 2, 5]);
    expect(catalogSelection(pool.data, "specific").items.map(mod => mod.id)).toEqual([1, 2, 3, 5]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects short queries before making a network request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await searchVintageMods("x");

    expect(result.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports upstream HTTP and JSON failures clearly", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("{}", { status: 503 }))
      .mockResolvedValueOnce(new Response("not-json", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const httpFailure = await searchVintageMods("test");
    const jsonFailure = await searchVintageMods("test");

    expect(httpFailure.ok).toBe(false);
    if (!httpFailure.ok) expect(httpFailure.error.message).toContain("HTTP 503");
    expect(jsonFailure.ok).toBe(false);
    if (!jsonFailure.ok) expect(jsonFailure.error.message).toContain("gültiges JSON");
  });

  it("rejects oversized upstream responses", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response("x".repeat(2_000_001), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await searchVintageMods("test");

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain("Größenlimit");
  });

  it("normalizes live list records and requests the official trending order", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ statuscode: 200, mods: [summary] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await searchVintageMods("  test   mod ");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data[0]).toMatchObject({
        id: 42,
        name: "Test Mod",
        author: "Test Author",
        identifiers: ["testmod"],
        logoUrl: "https://moddbcdn.vintagestory.at/test-logo.png",
        originalUrl: "https://mods.vintagestory.at/test-mod",
      });
    }
    const requestedUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(requestedUrl.protocol).toBe("https:");
    expect(requestedUrl.searchParams.get("text")).toBe("test mod");
    expect(requestedUrl.searchParams.get("orderby")).toBe("trendingpoints");
  });

  it("trims tags and drops empty tag names (D-048)", async () => {
    const withEmptyTags = { ...summary, modid: 43, tags: ["utility", "", "   ", "Utility", " Gameplay "] };
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ statuscode: 200, mods: [withEmptyTags] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await searchVintageMods("tag test");

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data[0].tags).toEqual(["utility", "Utility", "Gameplay"]);
  });

  it("keeps server-only mods out of the player scope and lists them in the server scope", async () => {    const serverMod = { ...summary, modid: 7, side: "server" };
    const clientMod = { ...summary, modid: 8, side: "client" };
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      statuscode: 200,
      mods: [summary, serverMod, clientMod],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const playerList = await searchVintageMods("test", "trendingpoints");
    const serverList = await searchVintageMods("test", "trendingpoints", "server");

    expect(playerList.ok).toBe(true);
    expect(serverList.ok).toBe(true);
    if (playerList.ok && serverList.ok) {
      expect(playerList.data.map((mod) => mod.id).sort((a, b) => a - b)).toEqual([8, 42]);
      expect(serverList.data.map((mod) => mod.id)).toEqual([7]);
    }
  });

  it("filters by the declared side only, even when the summary mentions another side (D-055)", async () => {
    const clientWithServerText = { ...summary, modid: 9, side: "client", summary: "Server-side only economy mod. Install it on the server." };
    const plainClient = { ...summary, modid: 10, side: "client", summary: "Adds a small HUD." };
    const bothWithServerText = { ...summary, modid: 11, side: "both", summary: "Server only - install on your dedicated server." };
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      statuscode: 200,
      mods: [clientWithServerText, plainClient, bothWithServerText],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const playerList = await searchVintageMods("sidefilter", "trendingpoints");
    const serverList = await searchVintageMods("sidefilter", "trendingpoints", "server");
    const installable = await searchVintageMods("sidefilter", "trendingpoints", "installable");
    const all = await searchVintageMods("sidefilter", "trendingpoints", "all");

    expect(playerList.ok).toBe(true);
    expect(serverList.ok).toBe(true);
    expect(installable.ok).toBe(true);
    expect(all.ok).toBe(true);
    if (playerList.ok && serverList.ok && installable.ok && all.ok) {
      // Beide Client-Mods bleiben im Player-Scope; der Text aendert nichts.
      expect(playerList.data.map((mod) => mod.id)).toEqual([9, 10, 11]);
      // Kein deklarierter Server-only-Eintrag vorhanden.
      expect(serverList.data).toEqual([]);
      // "both" ist fuer Server installierbar, "client" nicht.
      expect(installable.data.map((mod) => mod.id)).toEqual([11]);
      expect(all.data.map((mod) => mod.id)).toEqual([9, 10, 11]);
    }
  });

  it("loads the whole ordered catalog so the page can paginate every match", async () => {
    const mods = Array.from({ length: 45 }, (_, index) => ({ ...summary, modid: index + 1, name: `Live Mod ${index + 1}` }));
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ statuscode: 200, mods }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await listVintageMods("downloads");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toHaveLength(45);
      expect(result.data[0].name).toBe("Live Mod 1");
    }
    const requestedUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(requestedUrl.searchParams.has("text")).toBe(false);
    expect(requestedUrl.searchParams.get("orderby")).toBe("downloads");
    expect(requestedUrl.searchParams.get("orderdirection")).toBe("desc");
  });

  it("scopes the full pool and keeps every match for pagination (D-049/D-055)", async () => {
    // 45 Server-Mods zuerst, danach 15 normale Mods: Der fruehere Code schnitt
    // erst die Top 40 und liess dann Server-Mods weg - der Spielerkatalog hatte
    // Luecken, "Server-Mods" zeigte fast nichts. Seit D-055 wird nicht mehr
    // gekuerzt: Der Katalog paginiert ueber alle Treffer.
    const mods = Array.from({ length: 60 }, (_, index) => ({
      ...summary,
      modid: index + 1,
      name: `Pool Mod ${index + 1}`,
      side: index < 45 ? "server" : index % 2 === 0 ? "both" : "client",
    }));
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ statuscode: 200, mods }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const player = await listVintageMods("downloads");
    const server = await listVintageMods("downloads", "server");

    expect(player.ok).toBe(true);
    expect(server.ok).toBe(true);
    if (player.ok) {
      expect(player.data).toHaveLength(15);
      expect(player.data.every((mod) => mod.side !== "server")).toBe(true);
      expect(player.data[0].name).toBe("Pool Mod 46");
    }
    if (server.ok) {
      expect(server.data).toHaveLength(45);
      expect(server.data.every((mod) => mod.side === "server")).toBe(true);
      expect(server.data[0].name).toBe("Pool Mod 1");
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("labels the scope chips with real counts from the shared pool (D-055)", async () => {
    const mods = Array.from({ length: 60 }, (_, index) => ({
      ...summary,
      modid: index + 1,
      name: `Count Mod ${index + 1}`,
      side: index < 45 ? "server" : index % 2 === 0 ? "both" : "client",
    }));
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ statuscode: 200, mods }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const [server, counts] = await Promise.all([listVintageMods("downloads", "server"), getVintageSideCounts("downloads")]);

    expect(server.ok).toBe(true);
    expect(counts.ok).toBe(true);
    if (server.ok) expect(server.data).toHaveLength(45);
    if (counts.ok) {
      expect(counts.data).toEqual({ all: 60, player: 15, server: 45, installable: 52 });
    }
    // Ein Abruf: Liste und Zaehlung teilen sich denselben Pool (in-flight-Dedupe).
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the large list out of Next's Data Cache and reuses the bounded process cache", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ statuscode: 200, mods: [summary] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const first = await listVintageMods("lastreleased");
    const second = await listVintageMods("lastreleased");

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]?.cache).toBe("no-store");
  });

  it("resolves the official Modpack tag dynamically and filters external pack tools", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/tags")) {
        return new Response(JSON.stringify({ statuscode: 200, tags: [{ tagid: 927, name: "Modpack", color: "#92C96AFF" }] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      const mods = [
        { ...summary, modid: 71, name: "World Pack", type: "mod" },
        { ...summary, modid: 72, name: "Pack Manager", type: "externaltool" },
        { ...summary, modid: 73, name: "Scenario Pack", type: "other" },
      ];
      return new Response(JSON.stringify({ statuscode: 200, mods }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const list = await listVintageModpacks("downloads");
    const search = await searchVintageModpacks("world", "lastreleased");

    expect(list.ok).toBe(true);
    if (list.ok) expect(list.data.map((mod) => mod.id)).toEqual([71, 73]);
    expect(search.ok).toBe(true);
    const modRequests = fetchMock.mock.calls.map(([input]) => new URL(String(input))).filter((url) => url.pathname.endsWith("/mods"));
    expect(modRequests).toHaveLength(2);
    expect(modRequests[0].searchParams.get("tagids[]")).toBe("927");
    expect(modRequests[0].searchParams.get("orderby")).toBe("downloads");
    expect(modRequests[1].searchParams.get("text")).toBe("world");
    expect(modRequests[1].searchParams.get("tagids[]")).toBe("927");
  });

  it("does not expose untrusted upstream logo hosts", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ statuscode: 200, mods: [{ ...summary, logo: "https://example.invalid/logo.png" }] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await listVintageMods();

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data[0].logoUrl).toBeNull();
  });

  it("reads the detail logo from logofile/logofilename (D-054)", async () => {
    // Die Detail-Antwort der ModDB kennt kein `logo`; dort heissen die Felder
    // `logofile` und `logofilename`. Vorher blieb das Show-Panel deshalb ohne Bild.
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      statuscode: 200,
      mod: {
        modid: 12,
        assetid: 0,
        name: "VSHUD",
        summary: "HUD",
        author: "Novocain",
        urlalias: "vshud",
        modidstrs: ["vshud"],
        side: "client",
        type: "mod",
        logofile: "https://moddbcdn.vintagestory.at/vshudnew_test.png",
        logofilename: "https://moddbcdn.vintagestory.at/vshudnew_test.png",
        tags: [],
        text: "",
        releases: [],
        screenshots: [],
      },
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getVintageMod(12);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.logoUrl).toBe("https://moddbcdn.vintagestory.at/vshudnew_test.png");
  });

  it("orders release records newest-first and drops unsafe project links", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      statuscode: 200,
      mod: {
        ...summary,
        summary: "",
        text: "<p>Upstream HTML is not rendered.</p>",
        homepageurl: "javascript:alert(1)",
        sourcecodeurl: "https://code.example/testmod",
        releases: [
          { releaseid: 1, modversion: "1.0", tags: ["old"], created: "2025-01-01", mainfile: "https://moddbcdn.vintagestory.at/testmod_1.0.zip?dl=testmod_1.0.zip", filename: "testmod_1.0.zip" },
          { releaseid: 2, modversion: "2.0", tags: ["new"], created: "2026-01-01", mainfile: "https://moddbcdn.vintagestory.at/testmod_2.0.zip?dl=testmod_2.0.zip", filename: "testmod_2.0.zip" },
        ],
      },
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getVintageMod(42);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.releases.map((release) => release.version)).toEqual(["2.0", "1.0"]);
      expect(result.data.releases.map((release) => release.fileUrl)).toEqual([
        "https://moddbcdn.vintagestory.at/testmod_2.0.zip?dl=testmod_2.0.zip",
        "https://moddbcdn.vintagestory.at/testmod_1.0.zip?dl=testmod_1.0.zip",
      ]);
      expect(result.data.releases.map((release) => release.fileName)).toEqual(["testmod_2.0.zip", "testmod_1.0.zip"]);
      expect(result.data.links).toEqual([{ label: "Quellcode", url: "https://code.example/testmod" }]);
      expect(result.data.originalDescriptionAvailable).toBe(true);
      expect(result.data.descriptionText).toBe("Upstream HTML is not rendered.");
      expect(result.data.descriptionHtml).toBe("<p>Upstream HTML is not rendered.</p>");
      expect(result.data.summary).toBe("Upstream HTML is not rendered.");
    }
  });

  it("drops release download links from untrusted hosts", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      statuscode: 200,
      mod: {
        ...summary,
        modid: 43,
        releases: [
          { releaseid: 3, modversion: "3.0", tags: [], mainfile: "https://cdn.example.invalid/testmod_3.0.zip", filename: "testmod_3.0.zip" },
          { releaseid: 4, modversion: "4.0", tags: [], mainfile: "javascript:alert(1)", filename: "evil.zip" },
          { releaseid: 5, modversion: "5.0", tags: [] },
        ],
      },
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getVintageMod(43);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.releases.map((release) => release.fileUrl)).toEqual([null, null, null]);
    }
  });
});

describe("mod page author parsing (D-039)", () => {
  it("reads the Authors block and decodes entities", async () => {
    const { parseModPageAuthors } = await import("@/services/vintage-moddb");
    const html = `<dl class="infobox">
      <dt>Tags:</dt><dd class="tags"></dd>
      <dt>Authors:</dt>
      <dd><a class="username" href="/show/user/A">VSCustodian</a>, <a class="username" href="/show/user/B">Maltiez &amp; Co</a></dd>
      <dt>Side:</dt><dt>Both</dt>
    </dl>`;
    expect(parseModPageAuthors(html)).toEqual(["VSCustodian", "Maltiez & Co"]);
  });

  it("returns an empty list when the block is missing", async () => {
    const { parseModPageAuthors } = await import("@/services/vintage-moddb");
    expect(parseModPageAuthors("<html><body>kein infobox</body></html>")).toEqual([]);
  });
});

describe("canonical original URL (D-043)", () => {
  it("uses the canonical /{alias} page and returns null without an alias", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      statuscode: 200,
      mods: [summary, { ...summary, modid: 43, urlalias: null }],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await searchVintageMods("test");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data[0].originalUrl).toBe("https://mods.vintagestory.at/test-mod");
      expect(result.data[1].originalUrl).toBeNull();
    }
  });
});

describe("launcher catalog gameversions and refresh", () => {
  it("lists gameversions newest-first including negative signed tag IDs", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/gameversions")) {
        return new Response(JSON.stringify({
          statuscode: 200,
          gameversions: [
            { tagid: -281569466187775, name: "1.22.2" },
            { tagid: -281569466515455, name: "1.22.7" },
          ],
        }), { status: 200, headers: { "content-type": "application/json" } });
      }
      return new Response(JSON.stringify({ statuscode: 200, mods: [summary] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const versions = await listVintageGameVersions();
    expect(versions.ok).toBe(true);
    if (versions.ok) {
      expect(versions.data).toEqual([
        { id: -281569466515455, name: "1.22.7" },
        { id: -281569466187775, name: "1.22.2" },
      ]);
    }

    await listVintageMods("trendingpoints", "all", { gameVersionTagId: -281569466515455 });
    await listVintageMods("trendingpoints", "all", { gameVersionTagId: -281569466515455, refresh: true });
    const modCalls = fetchMock.mock.calls.map((c) => String(c[0])).filter((u) => u.includes("/api/mods"));
    expect(modCalls).toHaveLength(2);
    expect(modCalls[0]).toContain("gameversions%5B%5D=-281569466515455");
  });
});
