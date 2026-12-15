import { describe, expect, it } from "vitest";
import { resolveModFallbackVisual } from "@/ui/domain/mod-fallback-cover";

describe("mod fallback cover classification", () => {
  it("maps combat mods to the crossed-swords combat theme and distinct hues", () => {
    const fCombat = resolveModFallbackVisual({ id: 101, name: "fCombatBalance", tags: ["Combat", "Tweak"] });
    const aegis = resolveModFallbackVisual({ id: 102, name: "Aegis Combat", tags: ["Combat", "Balance"] });
    expect(fCombat.theme).toBe("combat");
    expect(aegis.theme).toBe("combat");
    expect(fCombat.hue).not.toBe(aegis.hue);
    expect(fCombat.labelDe).toBe("Kampf");
  });

  it("maps varied Vintage ModDB tag families to matching emblems and palettes", () => {
    expect(resolveModFallbackVisual({ id: 1, tags: ["Crafting", "Smithing"] }).theme).toBe("crafting");
    expect(resolveModFallbackVisual({ id: 2, tags: ["Worldgen", "Biome"] }).theme).toBe("worldgen");
    expect(resolveModFallbackVisual({ id: 3, tags: ["Farming", "Cooking"] }).theme).toBe("farming");
    expect(resolveModFallbackVisual({ id: 4, tags: ["Magic", "RPG"] }).theme).toBe("magic");
    expect(resolveModFallbackVisual({ id: 5, tags: ["Creatures"] }).theme).toBe("creatures");
    expect(resolveModFallbackVisual({ id: 6, tags: ["Server-Specific"] }).theme).toBe("server");
    expect(resolveModFallbackVisual({ id: 7, tags: ["Audio"] }).theme).toBe("audio");
    expect(resolveModFallbackVisual({ id: 8, tags: ["Transport"] }).theme).toBe("transport");
    expect(resolveModFallbackVisual({ id: 9, tags: ["Cosmetics"] }).theme).toBe("cosmetics");
    expect(resolveModFallbackVisual({ id: 10, tags: ["Utility", "QoL"] }).theme).toBe("utility");
  });

  it("falls back to distinct Bismut crystal hues when no domain tag matches", () => {
    const first = resolveModFallbackVisual({ id: 10, name: "MiscA", tags: [] });
    const second = resolveModFallbackVisual({ id: 11, name: "MiscB", tags: [] });
    expect(first.theme).toBe("crystal");
    expect(second.theme).toBe("crystal");
    expect(first.hue).not.toBe(second.hue);
  });
});
