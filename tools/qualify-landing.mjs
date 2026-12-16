import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const base = process.argv[2] ?? "http://127.0.0.1:20020";
const output = "evidence/screenshots";
mkdirSync(output, { recursive: true });
const browser = await chromium.launch();
const measurements = [];
const errors = [];
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(base, { waitUntil: "networkidle", timeout: 60000 });
  await page.getByRole("heading", { name: "Player Choice", level: 1 }).waitFor();
  const buttons = page.locator(".landing-controls button");
  if (await buttons.count() !== 4) throw new Error("Missing discovery panels");
  for (const [width, height] of [[1280,720], [1920,1080], [1280,800], [1366,768], [1440,900],
    [1536,864], [1600,900], [1143,640], [390,844], [320,640]]) {
    await page.setViewportSize({ width, height });
    for (const density of ["compact", "comfortable", "balanced"]) {
      await page.evaluate(value => {
        document.documentElement.dataset.density = value;
        document.documentElement.dataset.theme = value === "comfortable" ? "light" : "dark";
      }, density);
      for (let index = 0; index < 4; index++) {
        const button = buttons.nth(index);
        await button.click();
        await page.locator(".landing-controls button[aria-pressed=true]").filter({ hasText: await button.innerText() }).waitFor();
        const metrics = await page.evaluate(() => ({
          x: document.documentElement.scrollWidth - innerWidth,
          y: document.documentElement.scrollHeight - innerHeight,
          hero: Math.round(document.querySelector(".dusk").getBoundingClientRect().height),
          items: document.querySelectorAll("#discovery-results li").length,
          panel: document.querySelector("#discovery-results").getAttribute("aria-label"),
        }));
        const entry = { width, height, density, ...metrics };
        measurements.push(entry);
        if (metrics.x || (width >= 1024 && metrics.y) || !metrics.items) errors.push(entry);
        if (density === "balanced" && [390, 1280, 1920].includes(width) && [0, 3].includes(index)) {
          await page.screenshot({ animations: "disabled", path: `${output}/choice-${width}-${height}-${index}.png` });
        }
      }
    }
  }
  await page.locator('.landing-actions a[href="/player-choice"]').click();
  await page.waitForURL("**/player-choice");
  await page.getByRole("heading", { name: "Player Choice", level: 1 }).waitFor();
  writeFileSync(`${output}/choice-measurements.json`, JSON.stringify({ measurements, errors }, null, 2));
  console.log(measurements.length, "measurements", errors.length, "errors");
  if (errors.length) throw new Error(JSON.stringify(errors));
} finally {
  await browser.close();
}
