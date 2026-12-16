import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import {
  buildServerDirectory,
  listVintagePublicServers,
  resetVintageServersCacheForTests,
} from "@/services/vintage-servers";

const makeMod = (id: number, name: string, identifiers: string[], tags: string[] = ["Server-Specific"]): VintageModSummary => ({
  id,
  assetId: id,
  name,
  summary: "",
  author: "Author",
  alias: null,
  identifiers,
  side: "server",
  kind: "mod",
  logoUrl: null,
  downloads: 10,
  follows: 1,
  trendingPoints: 1,
  commentCount: 0,
  tags,
  lastReleased: "2026-01-01",
  originalUrl: null,
});

beforeEach(() => resetVintageServersCacheForTests());
afterEach(() => vi.unstubAllGlobals());

describe("vintage server directory", () => {
  it("normalizes live servers, filters generic names, and omits IP fields", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      status: "ok",
      data: [
        {
          serverName: "Vintage Story Server",
          serverIP: "192.0.2.10:42420",
          players: 2,
          maxPlayers: 10,
          gameVersion: "1.22.7",
          mods: [{ id: "carryon", version: "1.0.0" }],
        },
        {
          serverName: "<strong>Fragments</strong>",
          serverIP: "198.51.100.2:42420",
          players: "42",
          maxPlayers: "100",
          gameVersion: "1.22.7",
          mods: [{ id: "CarryOn", version: "1.0.0" }, { id: "xlib", version: "0.8.0" }],
        },
      ],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await listVintagePublicServers();
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toHaveLength(1);
      expect(res.data[0]).toEqual({
        name: "Fragments",
        players: 42,
        maxPlayers: 100,
        gameVersion: "1.22.7",
        modIdentifiers: ["carryon", "xlib"],
      });
      expect("serverIP" in res.data[0]).toBe(false);
    }
  });

  it("matches live servers against pool identifiers and merges proposeProjects groups", () => {
    const pool = [
      makeMod(1, "Carry On", ["carryon"], ["Utility"]),
      makeMod(2, "Sundered Isles Core", ["si-core"]),
      makeMod(3, "Sundered Isles Tweaks", ["si-tweaks"]),
    ];
    const dir = buildServerDirectory([
      {
        name: "Fragments",
        players: 88,
        maxPlayers: 100,
        gameVersion: "1.22.7",
        modIdentifiers: ["carryon"],
      },
      {
        name: "Empty Server",
        players: 0,
        maxPlayers: 10,
        gameVersion: "1.22.7",
        modIdentifiers: ["does-not-exist"],
      },
    ], pool);

    expect(dir.map((s) => s.name)).toEqual(["Fragments", "Sundered Isles"]);
    expect(dir[0].modIds).toEqual([1]);
    expect(dir[1].modIds).toEqual([2, 3]);
  });
});
