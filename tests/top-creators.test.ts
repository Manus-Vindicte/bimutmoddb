import { describe, expect, it } from "vitest";
import { aggregateCreators } from "@/services/top-creators";

describe("creator aggregation with co-author credit (D-039)", () => {
  it("credits every listed author with the mod's downloads", () => {
    const creators = aggregateCreators([
      { name: "Big Mod", downloads: 100, authors: ["alice", "bob"] },
      { name: "Small Mod", downloads: 50, authors: ["alice"] },
    ]);

    const alice = creators.find((c) => c.name === "alice");
    const bob = creators.find((c) => c.name === "bob");
    expect(alice).toMatchObject({ mods: 2, downloads: 150, topMod: "Big Mod" });
    expect(bob).toMatchObject({ mods: 1, downloads: 100, topMod: "Big Mod" });
    expect(creators[0].name).toBe("alice");
  });

  it("counts a mod only once per author even if the name repeats", () => {
    const creators = aggregateCreators([
      { name: "Mod", downloads: 10, authors: ["carol", "carol"] },
    ]);
    expect(creators).toEqual([{ name: "carol", mods: 1, downloads: 10, topMod: "Mod" }]);
  });
});
