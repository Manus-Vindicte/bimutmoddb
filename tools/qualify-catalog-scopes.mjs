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
    const groups = [
      ["/mods", mods.filter(m => !server(m) && !tagged(m))],
      ["/server-mods", mods.filter(m => server(m) && !tagged(m))],
      ["/server-projects", mods.filter(tagged)],
    ];
    const totals = groups.map(([, items]) => items.length);
    assert.equal(totals.reduce((a, b) => a + b), mods.length);
    console.log(q || "all", totals);
    for (const [path, items] of groups) {
      const response = await page.goto(path + (q ? "?q=" + q : ""), { waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200);
      const ids = await page.locator(".mod-tile > a").evaluateAll(nodes => nodes.map(n => Number(n.pathname.split("/").pop())));
      assert.equal(ids.length, Math.min(12, items.length));
      const allowed = new Set(items.map(m => m.modid));
      assert.ok(ids.every(id => allowed.has(id)), path);
      if (q) {
        const numbers = await page.locator('nav[aria-label="Suchbereiche"] a').allTextContents();
        assert.deepEqual(numbers.map(t => Number(t.split("·")[1].replaceAll(".", ""))), totals);
      }
      if (path === "/server-mods") {
        assert.equal(await links.count(), 0);
        const summary = await page.locator("aside summary").innerText();
        assert.equal(Number(summary.split("·")[1].replaceAll(".", "")), items.length);
      } else {
        const expected = [items.length, items.filter(m => m.side === "client").length, items.filter(both).length];
        if (path === "/server-projects") expected.push(items.filter(server).length);
        assert.deepEqual((await links.locator("span:last-child").allTextContents()).map(s => Number(s.replaceAll(".", ""))), expected);
        assert.equal(await links.first().getAttribute("aria-current"), "page");
      }
      for (const width of [320, 390, 768, 1024, 1143, 1280, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, path + " " + width);
      }
      assert.equal(await page.locator('header nav a[href="/server-projects"]:visible').count(), 1);
    }
  }
  await page.goto("/server-projects?view=list&sort=downloads");
  await links.nth(2).click();
  await page.waitForURL(/side=universal/);
  await page.getByRole("link", { name: "Weiter", exact: true }).click();
  await page.waitForURL(/page=2/);
  await links.nth(3).click();
  await page.waitForURL(/side=server/);
  assert.equal(new URL(page.url()).searchParams.has("page"), false);
  await page.locator("#live-mod-search").fill("map");
  await page.locator("#live-mod-search").press("Enter");
  await page.waitForURL(/q=map/);
  const params = new URL(page.url()).searchParams;
  for (const [key, value] of Object.entries({ side: "server", view: "list", sort: "downloads" })) {
    assert.equal(params.get(key), value);
  }
  for (const [url, path] of [
    ["/mods?side=server", "/server-mods"], ["/mods?side=installable", "/server-mods"],
    ["/server-mods?filter=specific", "/server-projects"], ["/server-mods?category=content", "/server-projects"],
    ["/mods?side=player", "/mods"],
  ]) {
    await page.goto(url + "&q=map", { waitUntil: "domcontentloaded" });
    await page.waitForURL(u => u.pathname === path && u.searchParams.get("q") === "map");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Menü", exact: true }).click();
  for (const path of ["/mods", "/server-mods", "/server-projects"]) {
    assert.equal(await page.locator('header nav a[href="' + path + '"]:visible').count(), 1);
  }
  const categories = page.getByRole("navigation", { name: "Server-Kategorien" });
  assert.equal(await page.locator('[aria-label="Server-Kategorien"]').count(), 0);
  await page.goto("/server-mods?filter=server-only&view=8&sort=downloads&page=2", { waitUntil: "domcontentloaded" });
  const disclosure = page.locator("aside details");
  await disclosure.locator("summary").click();
  assert.equal(await categories.locator("a").count(), 9);
  console.log("Server-only", await categories.innerText());
  for (const width of [320, 390, 1280, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  }
  await categories.locator('a[href*="category=admin"]').click();
  await page.waitForURL(/category=admin/);
  const state = new URL(page.url()).searchParams;
  assert.equal(state.has("page"), false);
  assert.equal(new URL(page.url()).pathname, "/server-mods");
  assert.equal(state.get("view"), "8");
  assert.equal(state.get("sort"), "downloads");
  const proof = page.locator(".mod-tile details").first();
  await proof.locator("summary").click();
  assert.match(await proof.innerText(), /Administration.*(Vorschlag|ModDB-Tag)/i);
  await page.locator("#live-mod-search").fill("map");
  await page.locator("#live-mod-search").press("Enter");
  await page.waitForURL(/q=map/);
  assert.equal(new URL(page.url()).searchParams.get("category"), "admin");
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
