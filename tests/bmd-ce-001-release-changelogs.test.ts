import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { getVintageMod, resetVintageModdbCachesForTests } from "@/services/vintage-moddb";
import { VintageModReleaseSchema } from "@/contracts/vintage-moddb";

const summary = {
  modid: 42,
  assetid: 0,
  name: "Test Mod",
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

describe("BMD-CE-001 release changelogs", () => {
  it("maps changelog HTML for every release without truncating to 8", async () => {
    const releases = Array.from({ length: 10 }, (_, index) => ({
      releaseid: index + 1,
      modversion: `${index + 1}.0`,
      tags: [`1.${index}`],
      created: "2026-01-01",
      mainfile: `https://moddbcdn.vintagestory.at/testmod_${index + 1}.0.zip`,
      filename: `testmod_${index + 1}.0.zip`,
      changelog: `<p>Changelog ${index + 1}</p>`,
    }));

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ statuscode: 200, mod: { ...summary, text: "", releases, screenshots: [] } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await getVintageMod(42);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.releases).toHaveLength(10);
    expect(result.data.releases.map((release) => release.changelog)).toEqual(
      [...releases].reverse().map((release) => release.changelog),
    );
    expect(result.data.releases.map((release) => release.fileUrl)).toEqual(
      [...releases].reverse().map((release) => `https://moddbcdn.vintagestory.at/testmod_${release.releaseid}.0.zip`),
    );
  });

  it("keeps null changelogs and drops unsafe download links", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          statuscode: 200,
          mod: {
            ...summary,
            text: "",
            releases: [
              { releaseid: 1, modversion: "1.0", tags: [], changelog: null },
              { releaseid: 2, modversion: "2.0", tags: [], mainfile: "javascript:alert(1)", filename: "evil.zip", changelog: "<ul><li>note</li></ul>" },
            ],
            screenshots: [],
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await getVintageMod(42);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.releases.map((release) => release.changelog)).toEqual(["<ul><li>note</li></ul>", null]);
    expect(result.data.releases.map((release) => release.fileUrl)).toEqual([null, null]);
  });

  it("validates the raw release changelog contract", () => {
    const parsed = VintageModReleaseSchema.safeParse({
      releaseid: 1,
      modversion: "1.0",
      tags: [],
      mainfile: "https://moddbcdn.vintagestory.at/test.zip",
      filename: "test.zip",
      changelog: "<p>notes</p>",
    });
    expect(parsed.success).toBe(true);
  });
});