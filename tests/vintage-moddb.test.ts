import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { getVintageMod, listVintageModpacks, listVintageMods, resetVintageModdbCachesForTests, searchVintageModpacks, searchVintageMods } from "@/services/vintage-moddb";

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

  it("uses the summary text when the declared side hides a server mod (D-032)", async () => {
    const misleading = { ...summary, modid: 9, side: "client", summary: "Server-side only economy mod. Install it on the server." };
    const plainClient = { ...summary, modid: 10, side: "client", summary: "Adds a small HUD." };
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      statuscode: 200,
      mods: [misleading, plainClient],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const playerList = await searchVintageMods("sidefilter", "trendingpoints");
    const serverList = await searchVintageMods("sidefilter", "trendingpoints", "server");
    const installable = await searchVintageMods("sidefilter", "trendingpoints", "installable");

    expect(playerList.ok).toBe(true);
    expect(serverList.ok).toBe(true);
    expect(installable.ok).toBe(true);
    if (playerList.ok && serverList.ok && installable.ok) {
      expect(playerList.data.map((mod) => mod.id)).toEqual([10]);
      expect(serverList.data.map((mod) => mod.id)).toEqual([9]);
      expect(installable.data.map((mod) => mod.id)).toEqual([9]);
    }
  });

  it("loads a real ordered catalog without inventing a search term and caps the visible records", async () => {
    const mods = Array.from({ length: 45 }, (_, index) => ({ ...summary, modid: index + 1, name: `Live Mod ${index + 1}` }));
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ statuscode: 200, mods }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await listVintageMods("downloads");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toHaveLength(40);
      expect(result.data[0].name).toBe("Live Mod 1");
    }
    const requestedUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(requestedUrl.searchParams.has("text")).toBe(false);
    expect(requestedUrl.searchParams.get("orderby")).toBe("downloads");
    expect(requestedUrl.searchParams.get("orderdirection")).toBe("desc");
  });

  it("scopes the full pool before cutting to the top 40 (D-049)", async () => {
    // 45 Server-Mods zuerst, danach 15 normale Mods: Der fruehere Code schnitt
    // erst die Top 40 und liess dann Server-Mods weg - der Spielerkatalog hatte
    // Luecken, "Server-Mods" zeigte fast nichts.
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
      expect(server.data).toHaveLength(40);
      expect(server.data.every((mod) => mod.side === "server")).toBe(true);
      expect(server.data[0].name).toBe("Pool Mod 1");
    }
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
      expect(result.data.descriptionBlocks).toEqual([
        { type: "paragraph", children: [{ type: "text", text: "Upstream HTML is not rendered." }] },
      ]);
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
