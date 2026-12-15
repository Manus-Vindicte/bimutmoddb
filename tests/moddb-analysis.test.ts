import { expect, it } from "vitest";
import { plainText, versionGroup } from "../tools/moddb-analysis.mjs";
import { renderReview } from "../tools/moddb-report.mjs";

it("scopes by exact game version, allowing only higher unstable builds", () => {
  expect(versionGroup("1.21.9")).toBe("1.21");
  expect(versionGroup("1.22.0-rc.2")).toBe("1.22");
  for (const v of ["1.23.0-pre.4", "2.0.0-dev.1"]) expect(versionGroup(v)).toBe("unstable");
  for (const v of ["1.20.9", "1.23.0", "1.23.0-custom", "1.21", "1.210.1"]) expect(versionGroup(v)).toBeUndefined();
});

it("retains names split across inline markup and drops scripts", () => {
  expect(plainText("<p>A<b>BC</b>&nbsp;&amp; D</p><script>noise</script>Server")).toBe("ABC & D Server");
});

it("embeds descriptions as data even with HTML and replacement patterns", () => {
  const rows = [{ text: "</script><script>alert(1)</script>$&" }];
  const output = renderReview("/*DATA*/[]", rows);
  expect(output).not.toContain("<");
  expect(JSON.parse(output)).toEqual(rows);
});
