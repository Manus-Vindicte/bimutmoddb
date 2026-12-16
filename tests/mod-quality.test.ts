import { describe, expect, it } from "vitest";
import { analyzeVintageMod, declaresAiSupportedDevelopment, effectiveSide, groupModsByPlayerRequirement, groupModsByServerRequirement, inferSideFromText, matchesSideScope, type VintageModForAnalysis } from "@/services/mod-quality";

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

describe("server requirement grouping (D-073)", () => {
  const mod = (id: number, side: string) => ({ id, side });
  it("groups server-only first, then universal, then unknown – order preserved", () => {
    const input = [mod(1, "both"), mod(2, "server"), mod(3, "universal"), mod(4, " SERVER "), mod(5, "unknown"), mod(6, "client")];
    const groups = groupModsByServerRequirement(input);
    expect(groups.map((g) => [g.key, g.mods.map((m) => m.id)]))
      .toEqual([
        ["server-only", [2, 4]],
        ["server-and-client", [1, 3]],
        ["client-only", [6]],
        ["unknown", [5]],
      ]);
    expect(groups[0].label).toContain("Server");
    expect(groups[0].hint.length).toBeGreaterThan(0);
  });
  it("omits empty groups and handles an empty list", () => {
    expect(groupModsByServerRequirement([])).toEqual([]);
    expect(groupModsByServerRequirement([mod(1, "server")]).map((g) => g.key)).toEqual(["server-only"]);
  });
});

describe("player requirement grouping (D-089)", () => {
  const mod = (id: number, side: string) => ({ id, side });
  it("groups client-only first, then universal, then unknown – order preserved", () => {
    const input = [mod(1, "both"), mod(2, "client"), mod(3, "universal"), mod(4, " CLIENT "), mod(5, "unknown")];
    const groups = groupModsByPlayerRequirement(input);
    expect(groups.map((g) => [g.key, g.mods.map((m) => m.id)]))
      .toEqual([
        ["client-only", [2, 4]],
        ["universal", [1, 3]],
        ["unknown", [5]],
      ]);
    expect(groups[0].label).toBe("Nur Client");
    expect(groups[1].label).toBe("Universal");
  });
  it("omits empty groups and handles an empty list", () => {
    expect(groupModsByPlayerRequirement([])).toEqual([]);
    expect(groupModsByPlayerRequirement([mod(1, "both")]).map((g) => g.key)).toEqual(["universal"]);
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
    // Quellcode-Link ist kein Pflege-Risiko mehr, sondern Zuverlaessigkeit (D-038).
    expect(codes).not.toContain("no-source-link");
    expect(a.reliability.hasSourceLink).toBe(false);
    expect(a.reliability.band).toBe("niedrig");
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

describe("image-less entries get a direct low-effort badge (D-048)", () => {
  const now = new Date("2026-12-06T00:00:00Z");

  it("marks an entry without a logo as low effort and caps the publication score", () => {
    const a = analyzeVintageMod({ ...base, logoUrl: null }, { now });
    expect(a.publicationQuality.lowEffort).toBe(true);
    expect(a.publicationQuality.lowEffortReasons.join(" ")).toContain("Kein Bild");
    expect(a.publicationQuality.score).toBeLessThanOrEqual(35);
  });

  it("reports the missing media on the detail page as well", () => {
    const a = analyzeVintageMod({ ...base, logoUrl: null, screenshotCount: 0 }, { now });
    expect(a.publicationQuality.lowEffortReasons.join(" ")).toContain("keine weiteren Medien");
  });

  it("does not mark an entry with a logo", () => {
    const a = analyzeVintageMod(base, { now });
    expect(a.publicationQuality.lowEffort).toBe(false);
    expect(a.publicationQuality.lowEffortReasons).toEqual([]);
  });
});

describe("reliability (D-038: source link + git preflight)", () => {
  const now = new Date("2026-12-06T00:00:00Z");

  it("is unknown without detail data", () => {
    const a = analyzeVintageMod({ ...base, descriptionText: undefined, linkLabels: undefined }, { now });
    expect(a.reliability.band).toBe("unknown");
    expect(a.reliability.score).toBeNull();
  });

  it("scores the source link separately from the effort risk", () => {
    const withLink = analyzeVintageMod(base, { now });
    expect(withLink.reliability.hasSourceLink).toBe(true);
    expect(withLink.reliability.band).toBe("mittel"); // 70: Link da, Git ungeprueft
    expect(withLink.flags.map((f) => f.code)).not.toContain("no-source-link");

    const withoutLink = analyzeVintageMod({ ...base, linkLabels: ["Wiki"] }, { now });
    expect(withoutLink.reliability.hasSourceLink).toBe(false);
    expect(withoutLink.reliability.band).toBe("niedrig");
    expect(withoutLink.reliability.factors.join(" ")).toContain("Kein Quellcode-Link");
  });

  it("uses the git activity signal for the reliability band", () => {
    const active = analyzeVintageMod(base, {
      now,
      git: { host: "github", repo: "owner/repo", state: "active", lastActivity: "2026-12-01T00:00:00Z", stars: 12, archived: false },
    });
    expect(active.reliability.score).toBe(95);
    expect(active.reliability.band).toBe("hoch");

    const archived = analyzeVintageMod(base, {
      now,
      git: { host: "github", repo: "owner/repo", state: "archived", lastActivity: "2024-01-01T00:00:00Z", stars: 2, archived: true },
    });
    expect(archived.reliability.band).toBe("niedrig");
    expect(archived.reliability.factors.join(" ")).toContain("archiviert");
  });
});

describe("publication and community quality (D-042)", () => {
  it("splits publication quality into profile image, media and content", () => {
    const a = analyzeVintageMod(base);
    expect(a.publicationQuality.parts.map((part) => part.key)).toEqual(["logo", "media", "description", "links", "meta"]);
    expect(a.publicationQuality.score).toBeGreaterThan(0);
    // Ohne unsere eigenen Bewertungen entfaellt der 55%-Anteil.
    expect(a.communityQuality.ratingAvailable).toBe(false);
    expect(a.communityQuality.parts.find((part) => part.key === "rating")?.score).toBeNull();
  });

  it("uses our own community ratings when they exist, weighting negatives 1.5x", () => {
    const rated = analyzeVintageMod(base, { communityRating: { positive: 8, negative: 2 } });
    expect(rated.communityQuality.ratingAvailable).toBe(true);
    const rating = rated.communityQuality.parts.find((part) => part.key === "rating");
    expect(rating?.score).toBe(Math.round((100 * 8) / (8 + 1.5 * 2)));
  });
});

describe("side inference from text (D-032)", () => {
  it("recognises server-only phrasing in the summary", () => {
    const result = inferSideFromText("Server-side only. Install it on the server.");
    expect(result.side).toBe("server");
    expect(result.evidence.length).toBeGreaterThan(0);
  });

  it("recognises German server phrasing", () => {
    expect(inferSideFromText("Nur auf dem Server nötig").side).toBe("server");
    expect(inferSideFromText("Serverseitiges Feature").side).toBe("server");
  });

  it("recognises client-only and both", () => {
    expect(inferSideFromText("Client-only mod, no server needed").side).toBe("client");
    expect(inferSideFromText("Works on client and server").side).toBe("both");
  });

  it("a plain server mention does not flip the side", () => {
    const result = effectiveSide("both", "Adds a server admin panel for your server");
    expect(result.effective).toBe("both");
    expect(result.adjusted).toBe(false);
  });

  it("corrects a client declaration when the text says server-side", () => {
    const result = effectiveSide("client", "This is a server-side mod for multiplayer.");
    expect(result.effective).toBe("server");
    expect(result.adjusted).toBe(true);
  });

  it("corrects both to server when the text says server only", () => {
    const result = effectiveSide("both", "Server only - install on your dedicated server.");
    expect(result.effective).toBe("server");
  });

  it("keeps the declared server side when the description names a client UI", () => {
    const result = effectiveSide("server", "Has a client-side settings UI, but runs on the server.");
    expect(result.effective).toBe("server");
  });

  it("does not flip a client mod that says 'no server-side install required' (live case)", () => {
    const result = effectiveSide("client", "Fork of Auto Map Markers - works with no server-side install required.");
    expect(result.effective).toBe("client");
    expect(result.adjusted).toBe(false);
  });

  it("ignores a parenthesised mention of a server-side companion (live case)", () => {
    const result = effectiveSide("client", "Used to query server logs obtained through the Snoopy's Block Logger (Server-side) mod");
    expect(result.effective).toBe("client");
    expect(result.adjusted).toBe(false);
  });

  it("the analysis reports the effective side and its evidence", () => {
    const analysis = analyzeVintageMod(
      { ...base, side: "client", summary: "Server-side economy mod." },
      { now: new Date("2026-12-05T00:00:00Z") },
    );
    expect(analysis.side.declared).toBe("client");
    expect(analysis.side.effective).toBe("server");
    expect(analysis.side.adjusted).toBe(true);
    expect(analysis.side.isServerOnly).toBe(true);
    expect(analysis.side.evidence.join(" ")).toContain("Server-side");
  });
});

describe("explicit AI-support declaration detection (D-095)", () => {
  it("detects strong self-declarations in summary or description", () => {
    expect(declaresAiSupportedDevelopment("Experimental AI-generated harvesting compatibility workaround")).toBe(true);
    expect(declaresAiSupportedDevelopment("An AI assisted update of this mod")).toBe(true);
    expect(declaresAiSupportedDevelopment("Created with the help of AI")).toBe(true);
    expect(declaresAiSupportedDevelopment("Mit KI erstellt und von Hand geprüft")).toBe(true);
    expect(declaresAiSupportedDevelopment("KI-gestützte Entwicklung, Verantwortung bleibt beim Autor")).toBe(true);
  });
  it("ignores negations, gameplay AI and the Entity Logic tag meaning", () => {
    expect(declaresAiSupportedDevelopment("Not AI-generated – 100% hand made")).toBe(false);
    expect(declaresAiSupportedDevelopment("No AI was used for this mod")).toBe(false);
    expect(declaresAiSupportedDevelopment("Smarter pet AI controls your animals")).toBe(false);
    expect(declaresAiSupportedDevelopment("Adds Entity Logic(AI) creatures to the world")).toBe(false);
    expect(declaresAiSupportedDevelopment("A plain survival expansion")).toBe(false);
  });
});

describe("no automatic AI evaluation (D-028: community tags only)", () => {
  it("the analysis exposes no AI verdict field", () => {
    const a = analyzeVintageMod(base) as unknown as Record<string, unknown>;
    expect(a).not.toHaveProperty("ai");
  });

  it("the Entity Logic (AI) tag stays a community tag and is not interpreted", () => {
    const tags = ["Entity Logic(AI)", "Creatures"];
    const a = analyzeVintageMod({ ...base, tags });
    // Kein KI-Feld: der Community-Tag wird unverändert angezeigt, nicht gedeutet.
    expect(a).not.toHaveProperty("ai");
    expect(a.effortBand).toBe("unauffaellig");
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


