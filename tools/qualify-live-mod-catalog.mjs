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

  const nativeModpacksResponse = await page.goto(`${BASE}/modpacks`, { waitUntil: "networkidle", timeout: 30000 });
  if (nativeModpacksResponse?.status() !== 200) throw new Error(`Bismut Modpacks returned HTTP ${nativeModpacksResponse?.status()}`);
  await page.getByRole("heading", { name: "Bismut Modpacks", exact: true }).waitFor();
  if (!(await page.getByText(/Bismut-Konzeptansicht/).count())) throw new Error("Native Modpacks are not labeled as Bismut concept content.");
  if (!(await page.getByRole("link", { name: /Builder öffnen/ }).count())) throw new Error("The Bismut Modpack builder entry point is missing.");
  if (!(await page.getByText(/kein Bismut-Packmanifest/).count())) throw new Error("The external ModDB tag is not distinguished from native manifests.");
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) throw new Error("Desktop Bismut Modpacks page overflows horizontally.");
  await page.screenshot({ path: path.join(OUT, "bismut-modpacks-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) throw new Error("Mobile Bismut Modpacks page overflows horizontally.");
  await page.screenshot({ path: path.join(OUT, "bismut-modpacks-mobile.png"), fullPage: true });

  await page.setViewportSize({ width: 1280, height: 900 });
  const collectionsResponse = await page.goto(`${BASE}/collections`, { waitUntil: "networkidle", timeout: 30000 });
  if (collectionsResponse?.status() !== 200) throw new Error(`Bismut Collections returned HTTP ${collectionsResponse?.status()}`);
  await page.getByRole("heading", { name: "Kollektionen", exact: true }).waitFor();
  if (!(await page.getByText("Themen statt Installationspläne", { exact: true }).count())) throw new Error("Collections do not explain their distinction from installable packs.");
  if (!(await page.getByRole("link", { name: "Kollektion erstellen" }).count())) throw new Error("The Bismut Collection creation entry point is missing.");
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) throw new Error("Desktop Bismut Collections page overflows horizontally.");
  await page.screenshot({ path: path.join(OUT, "bismut-collections-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) throw new Error("Mobile Bismut Collections page overflows horizontally.");
  await page.screenshot({ path: path.join(OUT, "bismut-collections-mobile.png"), fullPage: true });

  await page.setViewportSize({ width: 1280, height: 900 });
  const modpackResponse = await page.goto(`${BASE}/vintage-modpacks`, { waitUntil: "networkidle", timeout: 30000 });
  if (modpackResponse?.status() !== 200) throw new Error(`Vintage ModDB Modpack reference returned HTTP ${modpackResponse?.status()}`);
  await page.getByRole("heading", { name: "Vintage ModDB Modpack-Einträge", exact: true }).waitFor();
  const modpackCards = page.locator('section[aria-labelledby="live-mod-results"] > ul > li');
  const modpackCount = await modpackCards.count();
  if (modpackCount < 1) throw new Error("The Vintage ModDB Modpack-tag reference did not render any records.");
  const modpackTotalText = await page.locator("section[aria-labelledby=\"live-mod-results\"] > div").getByText(/^\d+ Modpacks ·/).innerText();
  const modpackTotalCount = Number.parseInt(modpackTotalText, 10);
  if (!(await page.getByText("Modpack", { exact: true }).count())) throw new Error("The official Modpack tag is missing from live records.");
  const firstModpack = await modpackCards.first().locator("h3").innerText();
  const modpackDetailLink = modpackCards.first().getByRole("link", { name: "Modpackdetails" });
  if (!(await modpackDetailLink.count())) throw new Error("Live modpack detail links are missing.");
  const modpackDetailPath = await modpackDetailLink.getAttribute("href");
  if (!(await page.locator('a[href^="https://mods.vintagestory.at/show/mod/"]').count())) throw new Error("Official modpack source links are missing.");
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) throw new Error("Desktop live modpack catalog overflows horizontally.");
  await page.screenshot({ path: path.join(OUT, "vintage-modpack-reference-desktop.png"), fullPage: true });
  if (!modpackDetailPath) throw new Error("Live modpack detail link has no destination.");
  const detailResponse = await page.goto(new URL(modpackDetailPath, BASE).toString(), { waitUntil: "networkidle", timeout: 30000 });
  if (detailResponse?.status() !== 200) throw new Error(`Live modpack detail returned HTTP ${detailResponse?.status()}`);
  await page.getByRole("heading", { name: firstModpack, exact: true }).waitFor();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/vintage-modpacks`, { waitUntil: "networkidle", timeout: 30000 });
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) throw new Error("Mobile live modpack catalog overflows horizontally.");
  await page.screenshot({ path: path.join(OUT, "vintage-modpack-reference-mobile.png"), fullPage: true });

  const packSearch = encodeURIComponent(firstModpack.split(/\s+/)[0]);
  const modpackSearch = await page.goto(`${BASE}/vintage-modpacks?q=${packSearch}`, { waitUntil: "networkidle", timeout: 30000 });
  if (modpackSearch?.status() !== 200) throw new Error(`Live modpack search returned HTTP ${modpackSearch?.status()}`);
  await page.getByRole("heading", { name: /^Treffer für/ }).waitFor();
  if (!(await page.locator('section[aria-labelledby="live-mod-results"] > ul > li').count())) throw new Error("Live modpack search returned no matching records.");

  const communityResponse = await page.goto(`${BASE}/mods?source=community`, { waitUntil: "networkidle", timeout: 30000 });
  if (communityResponse?.status() !== 200) throw new Error(`Community demo returned HTTP ${communityResponse?.status()}`);
  if (!(await page.getByText(/Community-Demo mit Beispielprojekten/).count())) throw new Error("Fixture catalog is not labeled as demo content.");
  const packDemoResponse = await page.goto(`${BASE}/modpacks?source=community`, { waitUntil: "networkidle", timeout: 30000 });
  if (packDemoResponse?.status() !== 200) throw new Error(`Modpack demo returned HTTP ${packDemoResponse?.status()}`);
  if (!(await page.getByText(/Bismut-Modpack-Beispiele/).count())) throw new Error("Modpack examples are not labeled as demo content.");
  if (errors.length) throw new Error(errors.join("\n"));

  const summary = {
    base: BASE,
    source: "Official Vintage Story ModDB public API (read-only), separated from Bismut-owned content concepts",
    homepageLiveCardCount: cardCount,
    firstMod,
    searchQuery: "VSHUD",
    liveModpackFirstPageCardCount: modpackCount,
    liveModpackTotalCount: modpackTotalCount,
    firstModpack,
    liveModpackDetailVerified: true,
    modpackSearchQuery: firstModpack.split(/\s+/)[0],
    officialModpackTag: "Modpack",
    communityFixtureCatalogClearlyLabeled: true,
    modpackFixtureCatalogClearlyLabeled: true,
    bismutNativeModpacksPageVerified: true,
    bismutNativeCollectionsPageVerified: true,
    upstreamModpackTagKeptAsSeparateReference: true,
    screenshots: ["live-catalog-desktop.png (1280x900)", "live-catalog-mobile.png (390x844)", "bismut-modpacks-desktop.png (1280x900)", "bismut-modpacks-mobile.png (390x844)", "bismut-collections-desktop.png (1280x900)", "bismut-collections-mobile.png (390x844)", "vintage-modpack-reference-desktop.png (1280x900)", "vintage-modpack-reference-mobile.png (390x844)"],
    horizontalOverflow: false,
    browserErrors: errors,
    pass: true,
  };
  writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(summary, null, 2));
  console.log(`Live catalogs: PASS — ${cardCount} real mods; Bismut Modpacks and Collections are separate native concepts; ${modpackTotalCount} official Vintage ModDB Modpack-tag references (${modpackCount} on page 1), search/details and desktop/mobile layouts.`);
} finally {
  await browser.close();
}
