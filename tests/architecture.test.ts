/**
 * Architektur-Disziplin (D-002): Routen importieren Fixtures ausschließlich
 * über den typed service layer. Der direkte Fixture-Import ist nur in
 * services/ und tests/ erlaubt.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");

function walk(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

const appFiles = walk(path.join(ROOT, "src", "app")).filter((f) => /\.(ts|tsx)$/.test(f));
const uiFiles = walk(path.join(ROOT, "src", "ui")).filter((f) => /\.(ts|tsx)$/.test(f));

describe("Architektur", () => {
  it("src/app importiert keine Fixtures außer der Registry (Namensauflösung)", () => {
    const offenders = appFiles.filter((f) => /@\/fixtures\/(?!registry)/.test(readFileSync(f, "utf8")));
    expect(offenders, `Verstoß in: ${offenders.join(", ")}`).toEqual([]);
  });

  it("src/ui darf Fixtures nur über die Registry für Namensauflösung", () => {
    const offenders = uiFiles.filter((f) => /@\/fixtures\/(?!registry)/.test(readFileSync(f, "utf8")));
    expect(offenders, `Verstoß in: ${offenders.join(", ")}`).toEqual([]);
  });

  it("services sind die einzige Importgrenze für Routen", () => {
    for (const f of appFiles) {
      const base = path.basename(f);
      if (base === "layout.tsx" || base === "error.tsx" || base === "not-found.tsx") continue;
      const src = readFileSync(f, "utf8");
      const usesServices = /@\/services/.test(src);
      const usesShell = /(PublicShell|SectionShell)/.test(src);
      const delegatesToView = /@\/ui\/domain\/[a-z-]+(-view|project-detail)/.test(src);
      expect(usesServices || usesShell || delegatesToView, `${f} nutzt weder Services noch Shell`).toBe(true);
    }
  });
});
