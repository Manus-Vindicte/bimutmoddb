import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.argv[2] ?? "http://127.0.0.1:20020";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const links = page.locator('[aria-labelledby="filter-side-label"] a');
  for (const q of ["", "map"]) {
    const url = new URL("https://mods.vintagestory.at/api/mods");
    if (q) url.searchParams.set("text", q);
    url.searchParams.set("orderby", "trendingpoints");
    url.searchParams.set("orderdirection", "desc");
    const { mods } = await (await fetch(url)).json();
    const server = m => m.side === "server";
    const both = m => ["both", "universal"].includes(m.side);
    const tagged = m => m.tags?.some(t => t.trim().toLowerCase() === "server-specific");
    const count = fn => mods.filter(fn).length;
    for (const [path, expected] of [
      ["/mods", [mods.length, count(m => m.side === "client"), count(both), count(server)]],
      ["/server-mods", [count(m => server(m) || (both(m) && tagged(m))), count(server), count(tagged), count(m => server(m) || both(m))]],
    ]) {
      const response = await page.goto(path + (q ? "?q=" + q : ""), { waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200);
      const actual = (await links.locator("span:last-child").allTextContents()).map(s => Number(s.replaceAll(".", "")));
      assert.deepEqual(actual, expected);
      assert.equal(await links.first().getAttribute("aria-current"), "page");
      console.log(path, q, actual);
      for (const width of [320, 390, 1280, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, path + " " + width);
      }
    }
  }
  await links.nth(1).click();
  await page.waitForURL(/filter=server-only/);
  await page.getByRole("link", { name: "Weiter", exact: true }).click();
  await page.waitForURL(/page=2/);
  await links.nth(3).click();
  await page.waitForURL(/filter=compatible/);
  assert.equal(new URL(page.url()).searchParams.has("page"), false);
  assert.equal(new URL(page.url()).searchParams.get("q"), "map");
  await page.goto("/server-mods?filter=specific&view=list&sort=downloads");
  await page.locator("#live-mod-search").fill("map");
  await page.locator("#live-mod-search").press("Enter");
  await page.waitForURL(/q=map/);
  const params = new URL(page.url()).searchParams;
  for (const [key, value] of Object.entries({ filter: "specific", view: "list", sort: "downloads" })) {
    assert.equal(params.get(key), value);
  }
  for (const side of ["server", "installable", "client", "universal", "player"]) {
    await page.goto("/mods?side=" + side, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator('[aria-labelledby="filter-side-label"] a[aria-current="page"]').getAttribute("href"), "/mods?side=" + side);
  }
  const categories = page.getByRole("navigation", { name: "Server-Kategorien" });
  assert.equal(await page.locator('[aria-label="Server-Kategorien"]').count(), 0);
  await page.goto("/server-mods?filter=server-only&view=8&sort=downloads&page=2", { waitUntil: "domcontentloaded" });
  const disclosure = page.locator("aside details");
  await disclosure.locator("summary").click();
  assert.equal(await categories.locator("a").count(), 10);
  console.log("Server-only", await categories.innerText());
  for (const width of [320, 390, 1280, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  }
  await categories.locator('a[href*="category=content"]').click();
  await page.waitForURL(/category=content/);
  const state = new URL(page.url()).searchParams;
  assert.equal(state.has("page"), false);
  assert.equal(state.get("filter"), "server-only");
  assert.equal(state.get("view"), "8");
  assert.equal(state.get("sort"), "downloads");
  const proof = page.locator(".mod-tile details").first();
  await proof.locator("summary").click();
  assert.match(await proof.innerText(), /ModDB-Tag .Server-Specific/i);
  await page.locator("#live-mod-search").fill("map");
  await page.locator("#live-mod-search").press("Enter");
  await page.waitForURL(/q=map/);
  assert.equal(new URL(page.url()).searchParams.get("category"), "content");
  if (!(await disclosure.evaluate(el => el.open))) await disclosure.locator("summary").click();
  await categories.getByRole("link", { name: /^Alle/ }).click();
  await page.waitForURL(url => !url.searchParams.has("category"));
  assert.equal(new URL(page.url()).searchParams.get("q"), "map");
  await page.goto("/server-mods?category=chat", { waitUntil: "domcontentloaded" });
  assert.ok(await page.locator(".mod-tile details summary").count());
  assert.ok((await page.locator(".mod-tile details summary").allTextContents()).every(t => t.includes("Kommunikation")));
  assert.deepEqual(errors, []);
  console.log("Catalog scopes, responsive widths, search, pagination and legacy links passed");
} finally {
  await browser.close();
}
