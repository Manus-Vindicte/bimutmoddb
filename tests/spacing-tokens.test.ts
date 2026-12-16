import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import tailwindConfig from "../tailwind.config";

const ROOT = path.resolve(__dirname, "..");

describe("spacing scale (2px minimum staggered tokens)", () => {
  it("defines 2px minimum --space-05, --space-15, and --row-xs across densities", () => {
    const css = readFileSync(path.join(ROOT, "src/ui/tokens.css"), "utf8");
    expect(css).toContain("--space-05: 2px;");
    expect(css).toContain("--space-15: 6px;");
    expect(css).toContain("--row-xs: 2px;");

    const spacingTokens = [...css.matchAll(/--(?:space-\d+|row-(?:xs|sm|md|lg)|pad-(?:sm|md|lg)|gap-(?:card|page)):\s*(\d+)px;/g)]
      .map((m) => Number.parseInt(m[1], 10));
    expect(spacingTokens.length).toBeGreaterThanOrEqual(20);
    for (const px of spacingTokens) {
      expect(px).toBeGreaterThanOrEqual(2);
      expect(px % 2).toBe(0);
    }
  });

  it("exposes staggered spacing tokens in Tailwind config", () => {
    const spacing = tailwindConfig.theme?.extend?.spacing as Record<string, string>;
    expect(spacing["space-05"]).toBe("var(--space-05)");
    expect(spacing["space-15"]).toBe("var(--space-15)");
    expect(spacing["row-xs"]).toBe("var(--row-xs)");
    expect(spacing["row-sm"]).toBe("var(--row-sm)");
    expect(spacing["row-md"]).toBe("var(--row-md)");
    expect(spacing["row-lg"]).toBe("var(--row-lg)");
  });
});
