/**
 * Visuelle Regression für echte Routen (PT-BMD-014).
 *
 * Nimmt Screenshots von Startseite, Live-Katalog und Mod-Detail auf Desktop und
 * Mobile auf, misst horizontalen Overflow und prüft, dass Animationen unter
 * `prefers-reduced-motion: reduce` deaktiviert sind. Kein Mock, keine Fixture-
 * Einspeisung: die Seite läuft gegen den echten Server und die echten VS-Daten.
 *
 * Aufruf: node tools/qualify-visual.mjs http://localhost:3111 vorher
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3111";
const LABEL = process.argv[3] ?? "current";
const OUT = `evidence/visual/${LABEL}`;
mkdirSync(OUT, { recursive: true });

const ROUTES = [
  { name: "home", path: "/" },
  { name: "catalog", path: "/vintage-mods" },
  { name: "detail", path: "/vintage-mods/13423" },
];
const VIEWPORTS = [
  { name: "desktop", width: 1920, height: 1080 },
  { name: "mobile", width: 390, height: 844 },
];

const browser = await chromium.launch();
const results = [];
for (const viewport of VIEWPORTS) {
  for (const route of ROUTES) {
    const page = await browser.newPage({
      viewport: { width: viewport.width, height: viewport.height },
      reducedMotion: "reduce",
    });
    await page.goto(BASE + route.path, { waitUntil: "networkidle", timeout: 120_000 });
    await page.waitForTimeout(500);
    const metrics = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.className = "animate-pulse";
      document.body.appendChild(probe);
      const pulseAnimation = getComputedStyle(probe).animationName;
      probe.remove();
      return {
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        pageHeight: document.documentElement.scrollHeight,
        headings: document.querySelectorAll("h1, h2").length,
        links: document.querySelectorAll("a").length,
        pulseAnimation,
      };
    });
    const file = `${OUT}/${route.name}-${viewport.name}.png`;
    await page.screenshot({ path: file });
    results.push({ route: route.name, viewport: viewport.name, ...metrics, file });
    await page.close();
  }
}
await browser.close();

console.log(JSON.stringify(results, null, 1));
const failures = results.filter((entry) => entry.overflowX !== 0 || entry.pulseAnimation !== "none");
if (failures.length > 0) {
  console.error(`\n${failures.length} Regression(en) gefunden.`);
  process.exit(1);
}
console.log(`\nAlle ${results.length} Aufnahmen bestanden (kein X-Overflow, Reduced Motion aktiv).`);
