import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: process.argv[2] ?? "http://127.0.0.1:20020", reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const checkWidth = async () => {
    for (const width of [320, 390, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, page.url() + " " + width);
    }
  };
  await page.goto("/server-projects", { waitUntil: "domcontentloaded" });
  await checkWidth();
  const links = page.locator('section[aria-label="Projektvorschläge"] a[href^="/server-projects/"]');
  const projects = await links.evaluateAll(nodes => nodes.map(n => [n.pathname, n.innerText]));
  assert.ok(projects.length);
  const seen = new Set();
  for (const [path, title] of projects) {
    await page.locator('a[href="' + path + '"]').first().click();
    await page.waitForURL(u => u.pathname === path);
    await page.getByText("Zuordnungsvorschlag · unbestätigt", { exact: true }).waitFor();
    await checkWidth();
    const mods = await page.locator(".mod-tile > a").evaluateAll(nodes => nodes.map(n => n.pathname));
    assert.ok(mods.length >= 2);
    assert.ok(title.includes(mods.length + " Mods"));
    assert.equal(await page.getByText(/^(Namensfund|Indiz)$/).count(), mods.length);
    for (const url of mods) {
      assert.match(url, /^\/vintage-mods\/\d+$/);
      assert.ok(!seen.has(url));
      seen.add(url);
    }
    console.log(path, mods.length);
    await page.locator('main a[href="/server-projects"]').click();
    await links.first().waitFor();
  }
  for (const path of ["/server-projects?page=2", "/server-projects?side=server", "/server-projects?q=map", "/mods", "/server-mods"]) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    assert.equal(await links.count(), 0);
    assert.ok(await page.locator(".mod-tile").count());
  }
  assert.deepEqual(errors, []);
  console.log(projects.length, "groups", seen.size, "unique mods");
} finally {
  await browser.close();
}
