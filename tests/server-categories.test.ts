import { describe, expect, it } from "vitest";
import { classifyServerMod, parseCategory } from "@/services/server-categories";

const classify = (name: string, summary = "", tags: string[] = []) =>
  classifyServerMod({ name, summary, tags });

describe("server category evidence", () => {
  it.each([
    ["Admin Tools", "admin"], ["Discord Whitelist Manager", "permissions"],
    ["Player Marketplace", "economy"], ["ClaimLink", "claims"],
    ["VSProfiler", "performance"], ["Multiplayer Time Spinner", "multiplayer"],
    ["Matrix Bridge", "chat"], ["LogBackup", "tools"],
  ])("labels %s as a suggestion", (name, category) => {
    expect(classify(name)).toEqual([expect.objectContaining({ category, source: "Titel" })]);
  });

  it("prefers exact tags per category and records the matched phrase", () => {
    expect(classify("Chat", "Includes land protection", [" CHAT ", "chat", "Server-Specific"])).toEqual([
      { category: "claims", source: "Kurzbeschreibung", match: "land protection" },
      { category: "chat", source: "Tag", match: "CHAT" },
      { category: "content", source: "Tag", match: "Server-Specific" },
    ]);
  });

  it("ignores ambiguous references and incorrect tags", () => {
    expect(classify("Optimized Leather", "Claim your server via chat commands. No impact on performance. Chicken coop for admin areas.", ["Tools", "Traders", "not-server-specific"])).toEqual([]);
  });

  it("only accepts known keys", () => {
    expect(parseCategory("admin")).toBe("admin");
    for (const key of ["", "constructor", "__proto__", "other", undefined]) expect(parseCategory(key)).toBeUndefined();
  });
});
