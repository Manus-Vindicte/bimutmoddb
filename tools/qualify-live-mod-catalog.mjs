import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const BASE = process.argv[2] ?? "http://localhost:20020";
const OUT = path.resolve("evidence/live-mod-catalog");
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", (error) => errors.push(`page: ${error.message}`));
page.on("console", (message) => { if (message.type() === "error") errors.push(`console: ${message.text()}`); });

try {
  const homeResponse = await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 30000 });
  if (homeResponse?.status() !== 200) throw new Error(`Homepage returned HTTP ${homeResponse?.status()}`);
  await page.getByRole("heading", { name: "Echte Mods entdecken" }).waitFor();
  const cards = page.locator('section[aria-labelledby="live-mod-results"] > ul > li');
  const cardCount = await cards.count();
  if (cardCount < 1) throw new Error("The homepage did not render any live ModDB records.");
  const firstMod = (await cards.first().innerText()).split("\n")[0];
  if (!(await page.getByText("Quelle: Vintage Story ModDB · Live").count())) throw new Error("Live source label is missing.");
  if (!(await page.locator('a[href^="https://mods.vintagestory.at/show/mod/"]').count())) throw new Error("Official source links are missing.");
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) throw new Error("Desktop live catalog overflows horizontally.");
  await page.screenshot({ path: path.join(OUT, "live-catalog-desktop.png"), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) throw new Error("Mobile live catalog overflows horizontally.");
  await page.screenshot({ path: path.join(OUT, "live-catalog-mobile.png"), fullPage: true });

  const searchResponse = await page.goto(`${BASE}/mods?q=VSHUD`, { waitUntil: "networkidle", timeout: 30000 });
  if (searchResponse?.status() !== 200) throw new Error(`Live search returned HTTP ${searchResponse?.status()}`);
  await page.getByRole("heading", { name: /Treffer für „VSHUD“/ }).waitFor();
  if (!(await page.getByText("VSHUD", { exact: true }).count())) throw new Error("Expected live VSHUD record was not rendered.");

  const communityResponse = await page.goto(`${BASE}/mods?source=community`, { waitUntil: "networkidle", timeout: 30000 });
  if (communityResponse?.status() !== 200) throw new Error(`Community demo returned HTTP ${communityResponse?.status()}`);
  if (!(await page.getByText(/Community-Demo mit Beispielprojekten/).count())) throw new Error("Fixture catalog is not labeled as demo content.");
  if (errors.length) throw new Error(errors.join("\n"));

  const summary = {
    base: BASE,
    source: "Official Vintage Story ModDB public API (read-only)",
    homepageLiveCardCount: cardCount,
    firstMod,
    searchQuery: "VSHUD",
    communityFixtureCatalogClearlyLabeled: true,
    screenshots: ["live-catalog-desktop.png (1280x900)", "live-catalog-mobile.png (390x844)"],
    horizontalOverflow: false,
    browserErrors: errors,
    pass: true,
  };
  writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(summary, null, 2));
  console.log(`Live mod catalog: PASS — ${cardCount} real cards, VSHUD search, community demo label, responsive layout.`);
} finally {
  await browser.close();
}
