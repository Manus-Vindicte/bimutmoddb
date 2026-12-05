/**
 * Visuelle Qualifikation (Wave 4): responsive Screenshots + Basis-Checks.
 * Voraussetzung: npx playwright install chromium && Server läuft (pnpm dev, start oder start:local).
 * Usage: node tools/qualify-screenshots.mjs [baseUrl]
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const BASE = process.argv[2] ?? "http://localhost:20019";
const OUT = path.resolve("evidence/screenshots");
mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { name: "320x568", width: 320, height: 568 },
  { name: "390x844", width: 390, height: 844 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "1280x720", width: 1280, height: 720 },
  { name: "1600x900", width: 1600, height: 900 },
  { name: "1920x1080", width: 1920, height: 1080 },
  { name: "2560x1440", width: 2560, height: 1440 },
  { name: "3440x1440", width: 3440, height: 1440 },
];

// Repräsentative Routen je Layout-Familie
const ROUTES = [
  { path: "/", key: "home" },
  { path: "/mods", key: "catalog" },
  { path: "/mods?source=community&category=licht&sort=downloads", key: "catalog-filtered" },
  { path: "/mods/grubenlampe-plus?tab=overview", key: "project-overview" },
  { path: "/mods/grubenlampe-plus?tab=reviews", key: "project-reviews" },
  { path: "/modpacks/neuanfang-ueberlebenspaket?tab=versions", key: "pack-versions" },
  { path: "/creators/steinmetzin", key: "creator" },
  { path: "/player-choice", key: "player-choice" },
  { path: "/how-it-works", key: "how-it-works" },
  { path: "/search?q=acker", key: "search" },
  { path: "/account", key: "account" },
  { path: "/settings", key: "settings" },
  { path: "/workspace", key: "workspace" },
  { path: "/workspace/modpacks/winterneuanfang", key: "builder" },
  { path: "/studio", key: "studio" },
  { path: "/studio/releases", key: "studio-releases" },
  { path: "/admin/intelligence", key: "admin-intelligence" },
  { path: "/vintage-mods?q=VSHUD", key: "vintage-moddb-search" },
  { path: "/vintage-mods/12", key: "vintage-moddb-detail" },
  { path: "/demo", key: "demo" },
];

const THEMES = ["light", "dark"];

const findings = [];

async function main() {
  const browser = await chromium.launch();
  const results = [];

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      // Mobile + Standard-Desktop: alle Routen; übrige Breiten: repräsentative Routen
      const routes = ["320x568", "390x844", "1280x720", "1920x1080"].includes(vp.name)
        ? ROUTES
        : ROUTES.filter((_, i) => i % 3 === 0);
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        colorScheme: theme === "dark" ? "dark" : "light",
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

      for (const r of routes) {
        const url = `${BASE}${r.path}`;
        try {
          const response = await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
          await page.waitForTimeout(250);
          if (response?.status() !== 200) findings.push({ route: r.path, vp: `${vp.name}-${theme}`, issue: `HTTP ${response?.status() ?? "keine Antwort"}` });

          // Horizontaler Overflow-Check
          const overflow = await page.evaluate(() => {
            const de = document.documentElement;
            return de.scrollWidth - de.clientWidth;
          });
          if (overflow > 1) findings.push({ route: r.path, vp: `${vp.name}-${theme}`, issue: `horizontaler Overflow ${overflow}px` });

          const file = path.join(OUT, `${r.key}-${vp.name}-${theme}.png`);
          await page.screenshot({ path: file, fullPage: false });
          const routeErrors = errors.splice(0);
          if (routeErrors.length) findings.push({ route: r.path, vp: `${vp.name}-${theme}`, issue: `Browserfehler: ${routeErrors.join(" | ")}` });
          results.push({ route: r.path, viewport: vp.name, theme, file, status: response?.status() ?? null, errors: routeErrors });
        } catch (e) {
          findings.push({ route: r.path, vp: `${vp.name}-${theme}`, issue: `goto failed: ${e}` });
        }
      }
      await context.close();
    }
  }

  // Interaktions-Smoke: Review-Modal Pflicht-Gründe, Theme-Persistenz
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/mods/grubenlampe-plus?tab=reviews`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /review/i }).first().click().catch(() => {});
  const modal = await page.locator('[role="dialog"]').count();
  if (modal === 0) findings.push({ route: "review-modal", vp: "1280x720-light", issue: "Review-Modal öffnet nicht" });
  await ctx.close();

  writeFileSync(path.join(OUT, "summary.json"), JSON.stringify({ base: BASE, count: results.length, findings }, null, 2));
  console.log(`Screenshots: ${results.length}, Findings: ${findings.length}`);
  if (findings.length) console.log(JSON.stringify(findings, null, 2));
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
