import { describe, expect, it } from "vitest";
import { translate } from "@/i18n/dictionary";
import { sideLabel } from "@/ui/domain/mod-side-label";
import { relativeReleased } from "@/ui/domain/live-mod-card";
import { groupModsByPlayerRequirement, groupModsByServerRequirement } from "@/services/mod-quality";

describe("i18n dictionary (D-096)", () => {
  it("translates with placeholders in both locales", () => {
    expect(translate("de", "card.quality", { score: 42 })).toBe("Qualität 42");
    expect(translate("en", "card.quality", { score: 42 })).toBe("Quality 42");
    expect(translate("en", "detail.quote", { architect: "Ada" })).toContain("The architect is Ada.");
    expect(translate("de", "detail.quote", { architect: "Ada" })).toContain("Der Architekt bin Ada.");
  });

  it("localizes side labels and relative times", () => {
    expect(sideLabel("unknown", "de")).toBe("Seite unbekannt");
    expect(sideLabel("unknown", "en")).toBe("Side unknown");
    expect(sideLabel("both", "en")).toBe("Universal");
    const now = new Date("2026-12-15T12:00:00Z");
    expect(relativeReleased("2026-12-14 12:00:00", now, "de")).toBe("vor 1 Tagen");
    expect(relativeReleased("2026-12-14 12:00:00", now, "en")).toBe("1 days ago");
    expect(relativeReleased(null, now, "en")).toBe("No release date");
  });

  it("localizes grouping labels while de remains the default", () => {
    const mods = [{ side: "client" }, { side: "both" }, { side: "server" }, { side: "unknown" }];
    expect(groupModsByPlayerRequirement(mods).map((g) => g.label)).toEqual(["Nur Client", "Universal", "Ohne Angabe zur Seite"]);
    expect(groupModsByPlayerRequirement(mods, "en").map((g) => g.label)).toEqual(["Client only", "Universal", "No side specified"]);
    expect(groupModsByServerRequirement(mods, "en").map((g) => g.label)).toEqual(["Server only", "Server + Client", "Client only", "No side specified"]);
    expect(groupModsByServerRequirement(mods, "en")[0].hint).toContain("server only");
  });
});
