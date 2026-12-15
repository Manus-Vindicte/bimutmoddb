import { describe, expect, it } from "vitest";
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import { proposeProjects } from "@/services/server-projects";

function mod(id: number, name: string, summary = "", author = "A"): VintageModSummary {
  return {
    id, name, summary, author, tags: ["Server-Specific"], side: "both",
    assetId: 0, downloads: 0, follows: 0, trendingPoints: 0, commentCount: 0, kind: "mod",
    lastReleased: null, logoUrl: null, originalUrl: null, alias: null, identifiers: [],
  };
}

describe("proposed server projects", () => {
  it("finds a new shared server name across authors without moving untagged mods", () => {
    const pool = [
      mod(1, "Cedar Valley Cooking"), mod(2, "Custom Tools", "Made for the Cedar Valley Server", "B"),
      { ...mod(3, "Cedar Valley Music"), tags: [] },
    ];
    const [group] = proposeProjects(pool);
    expect(group.slug).toBe("cedar-valley");
    expect(group.members.map(m => m.mod.id)).toEqual([1, 2]);
    expect(proposeProjects([...pool].reverse())).toEqual([group]);
  });

  it("requires a server mention before attributing a prefix to one author", () => {
    const pool = [mod(1, "CB Mods"), mod(2, "CB Coins", "", "B"), mod(3, "CB Patches")];
    expect(proposeProjects(pool)).toEqual([]);
    const [group] = proposeProjects([...pool, mod(4, "CB Skills", "For the CB server")]);
    expect(group.members.map(m => [m.mod.id, m.indirect])).toEqual([[4, false], [1, true], [3, true]]);
    expect(proposeProjects([...pool, mod(4, "CB Skills", "CB server"), mod(5, "CB Tools", "CB server", "B")])).toEqual([]);
  });

  it("rejects generic tools, shared authors, unrelated words and singletons", () => {
    expect(proposeProjects([
      mod(1, "Server Tools", "Made for the Vintage Story Server"), mod(2, "Server Patches"),
      mod(3, "WanderWorldsPlus"), mod(4, "WanderWorlds"), mod(5, "VS Tools", "VS server"), mod(6, "VS Core"),
    ])).toEqual([]);
  });

  it("keeps a single stable address for an acronym matching a folded name", () => {
    const groups = proposeProjects([mod(1, "TABOR Tools", "For the TABOR server"), mod(2, "TABOR Maps", "For the TABOR server")]);
    expect(groups.map(group => group.slug)).toEqual(["tabor"]);
    expect(groups[0].members).toHaveLength(2);
  });

  it("discards conflicting names and recognizes named ModDB links", () => {
    const [group] = proposeProjects([
      mod(1, "WanderWorlds"), mod(2, "Sundered Isles", "Also for WanderWorlds"),
      { ...mod(3, "Custom Items"), originalUrl: "https://mods.vintagestory.at/wanderworlds-items", alias: "wanderworlds-items" },
    ]);
    expect(group.members.map(m => m.mod.id)).toEqual([1, 3]);
    expect(group.members[1].reason).toContain("ModDB-Link");
  });
});
