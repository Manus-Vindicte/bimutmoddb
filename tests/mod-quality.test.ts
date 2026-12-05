import { describe, expect, it } from "vitest";
import { analyzeVintageMod, matchesSideScope, type VintageModForAnalysis } from "@/services/mod-quality";

const base: VintageModForAnalysis = {
  name: "Better Example",
  summary: "Adds a polished new mechanic with configuration, recipes and worldgen integration.",
  author: "Example Author",
  side: "both",
  kind: "mod",
  logoUrl: "https://moddbcdn.vintagestory.at/example.png",
  downloads: 50_000,
  follows: 2_000,
  commentCount: 120,
  tags: ["Gameplay", "QoL"],
  lastReleased: "2026-11-01 10:00:00",
  descriptionText: "Adds the mechanic. Requires version 1.21. Version 1.2.0 adds balance changes and credits the contributors. " + "Details with numbers: 12 recipes, 3 tiers. ".repeat(20),
  releaseCount: 6,
  linkLabels: ["Quellcode", "Wiki"],
};

describe("side scope filtering", () => {
  it("player scope hides server-only mods", () => {
    expect(matchesSideScope("server", "player")).toBe(false);
    expect(matchesSideScope("both", "player")).toBe(true);
    expect(matchesSideScope("client", "player")).toBe(true);
    expect(matchesSideScope(" SERVER ", "player")).toBe(false);
  });
  it("server-installable includes server and both, excludes client-only", () => {
    expect(matchesSideScope("server", "server-installable")).toBe(true);
    expect(matchesSideScope("both", "server-installable")).toBe(true);
    expect(matchesSideScope("client", "server-installable")).toBe(false);
  });
  it("server-only is exact", () => {
    expect(matchesSideScope("server", "server-only")).toBe(true);
    expect(matchesSideScope("both", "server-only")).toBe(false);
  });
});

describe("low-effort detection (explainable artifacts)", () => {
  it("a bare entry scores as low-effort-verdacht with named flags", () => {
    const bare: VintageModForAnalysis = {
      ...base,
      name: "Test Mod",
      summary: "test",
      logoUrl: null,
      downloads: 3,
      follows: 0,
      commentCount: 0,
      tags: [],
      lastReleased: "2024-01-01 10:00:00",
      descriptionText: "Syncs some stuff.",
      releaseCount: 1,
      linkLabels: [],
    };
    const a = analyzeVintageMod(bare, { now: new Date("2026-12-05T00:00:00Z") });
    expect(a.effortBand).toBe("low-effort-verdacht");
    expect(a.effortRisk).toBeGreaterThanOrEqual(45);
    const codes = a.flags.map((f) => f.code);
    expect(codes).toContain("no-logo");
    expect(codes).toContain("test-name");
    expect(codes).toContain("short-description");
    expect(codes).toContain("no-source-link");
  });

  it("a complete entry stays unauffaellig", () => {
    const a = analyzeVintageMod(base, { now: new Date("2026-12-05T00:00:00Z") });
    expect(a.effortBand).toBe("unauffaellig");
    expect(a.effortRisk).toBeLessThan(25);
  });

  it("recent mods get a grace period for reach signals", () => {
    const fresh: VintageModForAnalysis = {
      ...base, downloads: 2, follows: 0, commentCount: 0, lastReleased: "2026-12-04 10:00:00",
      descriptionText: "A thorough description with details, numbers and credits. ".repeat(12),
    };
    const a = analyzeVintageMod(fresh, { now: new Date("2026-12-05T00:00:00Z") });
    expect(a.flags.map((f) => f.code)).not.toContain("no-follows");
    expect(a.effortBand).toBe("unauffaellig");
  });
});

describe("AI disclosure and heuristic suspicion", () => {
  it("explicit disclosure in the description is strong evidence", () => {
    const disclosed: VintageModForAnalysis = {
      ...base,
      descriptionText: "AI disclaimer: Made with Claude, an AI assistant, which writes the code, automated tests, textures, models and this description.",
    };
    const a = analyzeVintageMod(disclosed);
    expect(a.ai.disclosed).toBe(true);
    expect(a.ai.band).toBe("verstaerkt");
    expect(a.ai.suspicion).toBe(100);
  });

  it("self-disclosed amateur AI mods are detected too", () => {
    const a = analyzeVintageMod({ ...base, descriptionText: "I CAN'T CODE, CLAUDE AI MADE THIS MOD!! I asked Claude to do it." });
    expect(a.ai.disclosed).toBe(true);
  });

  it("the Entity Logic (AI) tag is NOT counted as generation evidence", () => {
    const a = analyzeVintageMod({ ...base, tags: ["Entity Logic(AI)", "Creatures"] });
    expect(a.ai.disclosed).toBe(false);
    expect(a.ai.band).toBe("kein-hinweis");
    expect(a.ai.reasons.join(" ")).toContain("kein Generierungs-Hinweis");
  });

  it("generic templated marketing text only yields a weak heuristic signal", () => {
    const generic: VintageModForAnalysis = {
      ...base,
      summary: "This mod adds a seamless and robust new feature to elevate your gameplay experience.",
      descriptionText: "Dive into a seamless, immersive and powerful experience. Whether you are a veteran or new, this robust mod will enhance your gameplay. Unlock the next level with a cutting-edge, state-of-the-art system designed to elevate your journey. Features: things. Installation: install it. Perfect for everyone who wants more.",
    };
    const a = analyzeVintageMod(generic);
    expect(a.ai.disclosed).toBe(false);
    expect(a.ai.band).toBe("schwach");
    expect(a.ai.suspicion).toBeGreaterThanOrEqual(25);
    expect(a.ai.suspicion).toBeLessThan(100);
  });

  it("no text, no accusation: detail-free list entries never claim disclosure", () => {
    const { descriptionText: _drop, ...listOnly } = base;
    const a = analyzeVintageMod(listOnly);
    expect(a.detailComplete).toBe(false);
    expect(a.ai.disclosed).toBe(false);
  });

  it("server-specific tag inconsistency is reported, side field wins", () => {
    const a = analyzeVintageMod({ ...base, side: "both", tags: ["Server-Specific"] });
    expect(a.side.serverSpecificTag).toBe(true);
    expect(a.side.isServerOnly).toBe(false);
    expect(a.side.tagConsistent).toBe(true); // both + server tag is plausible
    const b = analyzeVintageMod({ ...base, side: "client", tags: ["Server-Specific"] });
    expect(b.side.tagConsistent).toBe(false);
  });
});

