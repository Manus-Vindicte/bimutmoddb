/**
 * GOAL-BMD-002 qualification: responsive screenshots and key discovery flows.
 * Usage: node tools/qualify-player-choice.mjs [baseUrl]
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const BASE = process.argv[2] ?? "http://localhost:20019";
const OUT = path.resolve("evidence/goal-bmd-002/after");
const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1280x720", width: 1280, height: 720 },
  { name: "1920x1080", width: 1920, height: 1080 },
];
const ROUTES = [
  { path: "/", name: "home" },
  { path: "/how-it-works", name: "how-it-works" },
  { path: "/player-choice", name: "player-choice" },
];

mkdirSync(OUT, { recursive: true });
const results = [];
const interactions = [];
const browser = await chromium.launch();

for (const theme of ["light", "dark"]) {
  for (const viewport of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      colorScheme: theme,
      deviceScaleFactor: 1,
    });
    await context.addInitScript((selectedTheme) => {
      localStorage.setItem("bismut-moddb-demo/theme", selectedTheme);
      localStorage.setItem("bismut-moddb-demo/density", "balanced");
      localStorage.setItem("bismut-discovery-weights-v1", JSON.stringify({ community: 50, reach: 50 }));
    }, theme);

    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(`page: ${error.message}`));
    page.on("response", (response) => {
      if (response.status() >= 400 && new URL(response.url()).pathname.startsWith("/_next/")) {
        errors.push(`asset ${response.status()}: ${response.url()}`);
      }
    });
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`console: ${message.text()}`);
    });

    for (const route of ROUTES) {
      const response = await page.goto(`${BASE}${route.path}`, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const valid = response?.status() === 200 && overflow <= 1 && errors.length === 0;
      const file = valid ? path.join(OUT, `${route.name}-${viewport.name}-${theme}.png`) : null;
      if (file) await page.screenshot({ path: file, fullPage: true });
      results.push({ route: route.path, viewport: viewport.name, theme, status: response?.status() ?? null, overflow, errors: [...errors], file });
      errors.length = 0;
    }
    await context.close();
  }
}

const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await context.addInitScript(() => {
  localStorage.setItem("bismut-moddb-demo/theme", "light");
  localStorage.setItem("bismut-moddb-demo/density", "balanced");
  localStorage.setItem("bismut-discovery-weights-v1", JSON.stringify({ community: 50, reach: 50 }));
});
const page = await context.newPage();
page.setDefaultTimeout(7000);
const check = async (name, action) => {
  try {
    const detail = await action();
    interactions.push({ name, pass: true, detail: detail ?? "" });
  } catch (error) {
    interactions.push({ name, pass: false, detail: String(error).slice(0, 300) });
  }
};

await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await check("Catalog is the landing page and How it works is separate", async () => {
  const catalog = page.getByRole("heading", { name: "ModDB-Katalog" });
  const explanation = page.getByRole("link", { name: /How it works/i }).first();
  if (!(await catalog.isVisible())) throw new Error("ModDB-Katalog is not the landing page");
  if (!(await explanation.isVisible())) throw new Error("Separate How it works page is not linked");
  return await explanation.getAttribute("href");
});

await page.goto(`${BASE}/how-it-works`, { waitUntil: "networkidle" });
await check("How it works links to Player Choice", async () => {
  const link = page.getByRole("link", { name: /Empfehlungen ansehen/ });
  if (!(await link.isVisible())) throw new Error("Player Choice entry is not visible on How it works");
  return await link.getAttribute("href");
});
await check("Weighted Discovery starts at 50/50", async () => {
  const value = page.getByText("50 % Community · 50 % Reichweite").first();
  if (!(await value.isVisible())) throw new Error("Balanced 50/50 value is missing");
});
await check("Popular First preset updates personal weights", async () => {
  await page.getByRole("button", { name: /Popular First/ }).first().click();
  const value = page.getByText("20 % Community · 80 % Reichweite").first();
  if (!(await value.isVisible())) throw new Error("Popular First did not set 20/80");
  return await value.textContent();
});
await page.goto(`${BASE}/player-choice`, { waitUntil: "networkidle" });
await check("Player Choice separates experience filters", async () => {
  await page.getByRole("button", { name: /Trade-offs/ }).click();
  const count = page.getByText(/2 von 6 Erfahrungen/);
  if (!(await count.isVisible())) throw new Error("Trade-off count did not update to 2 of 6");
  return await count.textContent();
});
await check("Community ranking tabs support arrow keys", async () => {
  const first = page.getByRole("tab").first();
  await first.focus();
  await page.keyboard.press("ArrowRight");
  const selected = page.getByRole("tab", { name: /Hidden Gems/ });
  if ((await selected.getAttribute("aria-selected")) !== "true") throw new Error("ArrowRight did not select Hidden Gems");
  if (await selected.evaluate((element) => document.activeElement !== element)) throw new Error("ArrowRight did not move focus");
});
await check("Community ranking save toggle is reversible", async () => {
  const save = page.getByRole("button", { name: "Merken" }).first();
  await save.click();
  const saved = page.getByRole("button", { name: "Gemerkt" }).first();
  if (!(await saved.isVisible())) throw new Error("Project did not enter the demo library");
  await saved.click();
  if (!(await page.getByRole("button", { name: "Merken" }).first().isVisible())) throw new Error("Project did not leave the demo library");
});

await context.close();
await browser.close();

const summary = {
  base: BASE,
  capturedAt: new Date().toISOString(),
  screenshotCount: results.filter((result) => result.file !== null).length,
  captureAttemptCount: results.length,
  screenshots: results,
  interactionCount: interactions.length,
  interactions,
};
writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(summary, null, 2));

const screenshotFailures = results.filter((result) => result.file === null);
const interactionFailures = interactions.filter((result) => !result.pass);
console.log(`Screenshots: ${results.length}, visual failures: ${screenshotFailures.length}`);
console.log(`Interactions: ${interactions.length}, failures: ${interactionFailures.length}`);
if (screenshotFailures.length || interactionFailures.length) process.exitCode = 1;
