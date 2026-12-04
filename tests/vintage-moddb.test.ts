import { afterEach, describe, expect, it, vi } from "vitest";
import { getVintageMod, searchVintageMods } from "@/services/vintage-moddb";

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
  logo: null,
  downloads: 123,
  follows: 12,
  trendingpoints: 8,
  comments: 3,
  tags: ["utility"],
  lastreleased: "2026-01-01",
};

afterEach(() => vi.unstubAllGlobals());

describe("Vintage ModDB read-only adapter", () => {
  it("rejects short queries before making a network request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await searchVintageMods("x");

    expect(result.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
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
        originalUrl: "https://mods.vintagestory.at/show/mod/test-mod",
      });
    }
    const requestedUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(requestedUrl.protocol).toBe("https:");
    expect(requestedUrl.searchParams.get("text")).toBe("test mod");
    expect(requestedUrl.searchParams.get("orderby")).toBe("trendingpoints");
  });

  it("orders release records newest-first and drops unsafe project links", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      statuscode: 200,
      mod: {
        ...summary,
        text: "<p>Upstream HTML is not rendered.</p>",
        homepageurl: "javascript:alert(1)",
        sourcecodeurl: "https://code.example/testmod",
        releases: [
          { releaseid: 1, modversion: "1.0", tags: ["old"], created: "2025-01-01" },
          { releaseid: 2, modversion: "2.0", tags: ["new"], created: "2026-01-01" },
        ],
      },
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getVintageMod(42);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.releases.map((release) => release.version)).toEqual(["2.0", "1.0"]);
      expect(result.data.links).toEqual([{ label: "Quellcode", url: "https://code.example/testmod" }]);
      expect(result.data.originalDescriptionAvailable).toBe(true);
    }
  });
});
