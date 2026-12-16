/**
 * Production-route smoke qualification. Requires `pnpm build` and a running
 * server. Usage: pnpm qualify:routes -- http://localhost:20020
 *
 * Routen kommen aus dem Build-Manifest (vollstaendig per Konstruktion), jede
 * Route laeuft in einer frischen Seite, und Konsolen-/Page-Errors werden
 * gesammelt. Bewusste Fremd-Meldungen (z. B. React DevTools-Hinweis) sind
 * gefiltert; alles andere ist ein Finding.
 */
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const BASE = process.argv[2] ?? "http://localhost:20020";
const MODE = process.argv[3] ?? (BASE.includes(":20019") ? "dev" : "production");
const MANIFEST = path.resolve(".next/server/app-paths-manifest.json");
const OUT = path.resolve("evidence/routes");
const PROD_GATED_ROUTE = /^\/(?:admin|demo)(?:\/|$)/;
const DYNAMIC_SAMPLES = {
  "/collections/[slug]": "/collections/beleuchtung-stimmung",
  "/creators/[handle]": "/creators/steinmetzin",
  "/evidence/[id]": "/evidence/ev5",
  "/modpacks/[slug]": "/modpacks/neuanfang-ueberlebenspaket",
  "/mods/[slug]": "/mods/grubenlampe-plus",
  "/server-projects/[slug]": "/server-projects/cb",
  "/studio/drafts/[id]": "/studio/drafts/d1",
  "/studio/releases/[id]": "/studio/releases/r3",
  "/teams/[slug]": "/teams/grubenlicht-kollektiv",
  "/u/[handle]": "/u/sammlerin-mara",
  "/vintage-mods/[id]": "/vintage-mods/12",
  "/workspace/collections/[slug]": "/workspace/collections/hof-und-haus",
  "/workspace/modpacks/[slug]": "/workspace/modpacks/winterneuanfang",
};

// Bekannte, absichtliche Meldungen (keine App-Fehler):
const ALLOWED_CONSOLE = [/Download the React DevTools/i];

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
const routes = Object.keys(manifest)
  // Nur Seiten-Routen testen; API-Routen (…/route) haben kein <main>.
  .filter((appPath) => appPath.endsWith("/page"))
  .map((appPath) => appPath.replace(/\/page$/, "") || "/")
  .filter((route) => route !== "/_not-found")
  .map((route) => {
    if (!route.includes("[")) return route === "/search" ? "/search?q=acker" : route;
    const sample = DYNAMIC_SAMPLES[route];
    if (!sample) throw new Error(`Missing sample URL for route ${route}`);
    return sample;
  });

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const results = [];

for (const route of routes) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  const onPageError = (error) => errors.push(`page: ${error.message}`);
  const onConsole = (message) => {
    if (message.type() === "error" && !ALLOWED_CONSOLE.some((pattern) => pattern.test(message.text()))) {
      errors.push(`console: ${message.text()}`);
    }
  };
  page.on("pageerror", onPageError);
  page.on("console", onConsole);
  try {
    const response = await page.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 30000 });
    const status = response?.status() ?? null;
    const expectedProdGate404 = MODE === "production" && status === 404 && PROD_GATED_ROUTE.test(route);
    const relevantErrors = expectedProdGate404
      ? errors.filter((e) => !/Failed to load resource: the server responded with a status of 404/i.test(e))
      : errors;
    const hasMain = await page.locator("main").count() > 0;
    results.push({
      route,
      status,
      ...(expectedProdGate404 ? { gated404: true } : {}),
      hasMain,
      errors: relevantErrors,
      pass: (status === 200 || expectedProdGate404) && hasMain && relevantErrors.length === 0,
    });
  } catch (error) {
    results.push({ route, status: null, hasMain: false, errors: [...errors, String(error).slice(0, 300)], pass: false });
  } finally {
    page.off("pageerror", onPageError);
    page.off("console", onConsole);
    await page.close();
  }
}

await browser.close();
const summary = { base: BASE, routeCount: results.length, passCount: results.filter((result) => result.pass).length, results };
writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(summary, null, 2));
console.log(`Production routes: ${summary.passCount}/${summary.routeCount} passed`);
for (const result of results.filter((item) => !item.pass)) console.error(`FAIL ${result.route} — HTTP ${result.status}; ${result.errors.join(" | ")}`);
if (summary.passCount !== summary.routeCount) process.exitCode = 1;
