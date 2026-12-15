import { readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.argv[2] ?? "http://127.0.0.1:20019";
const mode = process.argv[3] === "dev" ? "dev" : "production";
const dark = process.argv.includes("--dark");
const evidence = ".cache/subpage-style/" + mode + (dark ? "-dark" : "");
const devOnly = route => /^\/(?:admin|demo|workspace)(?:\/|$)/.test(route);
const examples = {
  "/collections/[slug]": "/collections/beleuchtung-stimmung",
  "/creators/[handle]": "/creators/steinmetzin",
  "/evidence/[id]": "/evidence/ev1",
  "/modpacks/[slug]": "/modpacks/neuanfang-ueberlebenspaket",
  "/mods/[slug]": "/mods/grubenlampe-plus",
  "/studio/drafts/[id]": "/studio/drafts/d1",
  "/studio/releases/[id]": "/studio/releases/r1",
  "/teams/[slug]": "/teams/grubenlicht-kollektiv",
  "/u/[handle]": "/u/steinmetzin",
  "/vintage-mods/[id]": "/vintage-mods/322",
  "/workspace/collections/[slug]": "/workspace/collections/hof-und-haus",
  "/workspace/modpacks/[slug]": "/workspace/modpacks/winterneuanfang",
};
const browser = await chromium.launch();
const context = await browser.newContext({ reducedMotion: "reduce", colorScheme: dark ? "dark" : "light" });
const routes = readdirSync("src/app", { recursive: true })
  .map(file => file.replaceAll("\\", "/"))
  .filter(file => file.endsWith("/page.tsx"))
  .map(file => "/" + file.replace(/\/page\.tsx$/, "")).sort();
const results = [];
mkdirSync(evidence, { recursive: true });

try {
  const page = await context.newPage();
  if (mode === "production") {
    await page.goto(origin + "/server-projects", { waitUntil: "domcontentloaded", timeout: 60000 });
    examples["/server-projects/[slug]"] = await page.locator('main a[href^="/server-projects/"]')
      .first().getAttribute("href", { timeout: 3500 }).catch(() => null);
  }
  const screens = new Set(["/mods", "/workspace", "/studio", "/admin", "/settings", "/vintage-mods/[id]"]);
  for (const route of routes) {
    if (mode === "dev" && !devOnly(route)) continue;
    const path = route.includes("[") ? examples[route] : route;
    if (!path) {
      results.push({ route, skipped: "Kein sichtbarer Beispieldatensatz" });
      continue;
    }
    const errors = [];
    const onError = error => errors.push(error.message);
    page.on("pageerror", onError);
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      const response = await page.goto(origin + path, { waitUntil: "domcontentloaded", timeout: 60000 });
      for (const width of [390, 1143, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(() => document.fonts.ready);
        const metrics = await page.evaluate(() => ({
          theme: document.documentElement.dataset.theme,
          overflow: document.documentElement.scrollWidth - innerWidth,
          main: document.querySelectorAll("main").length,
          heading: document.querySelector("main h1, header h1")?.textContent?.trim(),
          nav: getComputedStyle(document.querySelector("aside > nav") ?? document.body).flexDirection,
          offenders: Array.from(document.querySelectorAll("main *")).filter(el => {
            const rect = el.getBoundingClientRect();
            if (rect.right <= innerWidth + 1 || rect.width <= 0) return false;
            for (let parent = el.parentElement; parent; parent = parent.parentElement) {
              if (["auto", "scroll", "hidden", "clip"].includes(getComputedStyle(parent).overflowX)) return false;
            }
            return true;
          }).slice(0, 4).map(el => el.tagName + " " + el.getAttribute("class")),
        }));
        results.push({ route, path, width, status: response?.status(), final: new URL(page.url()).pathname, ...metrics, errors: [...errors] });
        if (screens.has(route) && width !== 1920) {
          await page.screenshot({path: evidence + "/" + route.split("/")[1] + "-" + width + ".png", animations: "disabled"});
        }
      }
    } catch (error) {
      results.push({route, path, error: String(error)});
    } finally {
      page.off("pageerror", onError);
    }
  }
} finally {
  await browser.close();
  writeFileSync(evidence + "/audit.json", JSON.stringify(results, null, 2));
}
const findings = results.filter(r => r.error || r.skipped || r.errors?.length || (r.status >= 400 && !(mode === "production" && r.status === 404 && /^\/(?:admin|demo)(?:\/|$)/.test(r.route))) || r.overflow > 1 || r.offenders?.length);
console.log({ routes: new Set(results.map(r => r.route)).size, measurements: results.filter(r=>r.width).length, findings: findings.length });
for (const finding of findings) console.log(finding);
if (findings.length) process.exitCode = 1;
