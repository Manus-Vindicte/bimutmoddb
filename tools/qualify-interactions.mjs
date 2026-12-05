/**
 * Interaktive Qualifikation (Wave 4): funktionale Nutzerabläufe gegen die
 * laufende lokale Demo. Usage: node tools/qualify-interactions.mjs [baseUrl]
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const BASE = process.argv[2] ?? "http://localhost:20019";
mkdirSync("evidence/interactions", { recursive: true });

const results = [];
const check = (name, pass, detail = "") => {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
const step = async (n, fn) => {
  try { await fn(); } catch (e) { check(n, false, String(e).slice(0, 160)); }
};

/* 1 — Demo-Reset & Basisnavigation */
await step("demo: Reset erreichbar & Banner sichtbar", async () => {
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const banner = await page.locator("text=Bismut-Abläufe simuliert").first().count();
  check("demo: Reset erreichbar & Banner sichtbar", banner > 0);
});

/* 2 — Katalogfilter ändern URL */
await step("catalog: Filter setzt URL-Parameter (teilbar)", async () => {
  await page.goto(BASE + "/mods?source=community", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Licht & Stimmung/ }).first().click();
  await page.waitForURL(/category=licht/, { timeout: 10000 });
  const url = page.url();
  check("catalog: Filter setzt URL-Parameter (teilbar)", new URL(url).searchParams.get("category") === "licht", url);
});

/* 3 — Deep-Link + Reload + Back */
await step("catalog: Deep-Link direkt adressierbar", async () => {
  await page.goto(BASE + "/mods?source=community&category=licht&sort=downloads&view=list", { waitUntil: "networkidle" });
  const active = await page.locator('a[aria-pressed="true"]').count();
  check("catalog: Deep-Link direkt adressierbar", active >= 3);
});

/* 4 — Review mit Pflicht-Gründen */
await step("review: Modal öffnet, Pflicht-Gründe erzwingen Validierung", async () => {
  await page.goto(BASE + "/mods/grubenlampe-plus?tab=reviews", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Review schreiben" }).first().click();
  await page.locator('[role="dialog"]').waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Review veröffentlichen" }).click();
  const err = await page.locator('role=alert').count();
  check("review: Pflicht-Gründe erzwingen Validierung", err > 0);
  await page.getByRole("button", { name: "Funktioniert" }).click();
  await page.getByRole("button", { name: "Review veröffentlichen" }).click();
  await page.locator('[role="dialog"]').waitFor({ state: "detached", timeout: 10000 });
  check("review: valide Review wird angenommen", true);
});

/* 5 — +1 reversibel */
await step("review: +1 umschaltbar (Zähler ändert sich)", async () => {
  await page.goto(BASE + "/mods/grubenlampe-plus?tab=reviews", { waitUntil: "networkidle" });
  const chip = page.getByRole("button", { name: /\+1 · \d+/ }).first();
  const before = await chip.textContent();
  await chip.click();
  await page.waitForTimeout(300);
  const after = await chip.textContent();
  check("review: +1 umschaltbar", before !== after, `${before} → ${after}`);
});

/* 6 — Library add/remove */
await step("workspace: Bibliothek hinzufügen/entfernen", async () => {
  await page.goto(BASE + "/mods/karts-karren", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "In meine Bibliothek" }).click();
  await page.waitForTimeout(300);
  const inLib = await page.getByRole("button", { name: "In Bibliothek" }).count();
  check("workspace: Hinzufügen wirkt", inLib > 0);
  await page.getByRole("button", { name: "In Bibliothek" }).click();
  await page.waitForTimeout(300);
  const gone = await page.getByRole("button", { name: "In meine Bibliothek" }).count();
  check("workspace: Entfernen wirkt", gone > 0);
});

/* 7 — Builder: Konflikte + Lockfile sichtbar */
await step("builder: Konflikte & Lockfile dargestellt", async () => {
  await page.goto(BASE + "/workspace/modpacks/winterneuanfang", { waitUntil: "networkidle" });
  const conflict = await page.locator("text=Kapitel 3 blockiert ohne Abhängigkeit").count();
  const lock = await page.locator("text=Manifest / Lockfile").count();
  const pin = await page.locator("text=gepinnt").count();
  check("builder: Konflikte & Lockfile dargestellt", conflict > 0 && lock > 0 && pin > 0);
});

/* 8 — Studio: Validierungsfehler sichtbar; Publishing blockiert */
await step("studio: Release-Validierung zeigt Fehler; Publish blockiert", async () => {
  await page.goto(BASE + "/studio/releases/r3", { waitUntil: "networkidle" });
  const issues = await page.locator("text=MEDIA_MISSING").count();
  const blocked = await page.locator("text=Validierung unbestanden").count();
  check("studio: Fehler + Publish-Block sichtbar", issues > 0 && blocked > 0);
});

/* 9 — Admin: Rollen-Guard ohne Moderator */
await step("admin: Rollen-Guard sichtbar ohne Moderator", async () => {
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const account = page.getByRole("button", { name: "Abmelden" });
  if (await account.count()) await account.click();
  await page.goto(BASE + "/admin/reports", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Abschließen" }).first().click();
  await page.waitForTimeout(300);
  const guard = await page.locator("text=Moderationsberechtigung erforderlich").first().count();
  check("admin: Rollen-Guard sichtbar ohne Moderator", guard > 0);
});

/* 10 — Kein Moderator-Demo-Profil; Admin-Aktionen bleiben geschützt */
await step("admin: kein Moderator-Demo-Profil; Aktionen bleiben geschützt", async () => {
  await page.goto(BASE + "/login", { waitUntil: "networkidle" });
  const moderatorPersona = await page.getByText(/Als Moderatorin|Moderator access/i).count();
  await page.goto(BASE + "/admin/reports", { waitUntil: "networkidle" });
  const resolve = page.getByRole("button", { name: "Abschließen" }).first();
  await resolve.click();
  await page.waitForTimeout(300);
  const guard = await page.locator("text=Moderationsberechtigung erforderlich").first().count();
  check("admin: kein Moderator-Demo-Profil; Aktionen bleiben geschützt", moderatorPersona === 0 && guard > 0);
});

/* 11 — Theme persistiert über Reload */
await step("theme: Dark persistiert nach Reload", async () => {
  await page.goto(BASE + "/settings", { waitUntil: "networkidle" });
  await page.getByRole("radio", { name: "Dunkel" }).click();
  await page.waitForTimeout(200);
  await page.reload({ waitUntil: "networkidle" });
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  check("theme: Dark persistiert nach Reload", theme === "dark");
});

/* 12 — Dichte ändert data-density */
await step("density: Compact setzt data-density", async () => {
  await page.goto(BASE + "/settings", { waitUntil: "networkidle" });
  await page.getByRole("radio", { name: "Kompakt" }).click();
  const density = await page.evaluate(() => document.documentElement.dataset.density);
  check("density: Compact setzt data-density", density === "compact");
});

/* 13 — Sprache DE→EN */
await step("i18n: EN-Umschaltung wirkt", async () => {
  await page.goto(BASE + "/settings", { waitUntil: "networkidle" });
  await page.getByRole("radio", { name: "English" }).click();
  await page.waitForTimeout(200);
  const nav = await page.locator('header a[href="/mods"]').first().textContent();
  check("i18n: EN-Umschaltung wirkt", nav === "Mods", nav ?? "");
  await page.getByRole("radio", { name: "Deutsch" }).click();
});

/* 14 — Demo-State-Reset via Banner */
await step("demo: Reset setzt State zurück", async () => {
  await page.goto(BASE + "/workspace/modpacks/winterneuanfang", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Demo zurücksetzen" }).click();
  await page.getByRole("button", { name: "Bestätigen" }).click();
  await page.waitForTimeout(500);
  await page.reload({ waitUntil: "networkidle" });
  // Fixture-Zustand:Steinschrift-Konflikt wieder da, Library default
  const conflict = await page.locator("text=Kapitel 3 blockiert ohne Abhängigkeit").count();
  check("demo: Reset setzt State zurück", conflict > 0);
});

/* 15 — nur die offiziellen Live-ModDB-Quellen dürfen direkt laden */
await step("boundary: offizielle Vintage-ModDB-Hosts begrenzt", async () => {
  const externals = [];
  const p2 = await ctx.newPage();
  p2.on("request", (r) => {
    const u = new URL(r.url());
    const local = u.hostname.includes("localhost") || u.hostname.includes("127.0.0.1") || u.hostname === "::1" || u.hostname === "local.adguard.org";
    const official = ["mods.vintagestory.at", "moddbcdn.vintagestory.at"].includes(u.hostname);
    if (!local && !official) externals.push(u.hostname);
  });
  await p2.goto(BASE + "/", { waitUntil: "networkidle" });
  await p2.goto(BASE + "/mods/grubenlampe-plus", { waitUntil: "networkidle" });
  await p2.close();
  check("boundary: offizielle Vintage-ModDB-Hosts begrenzt", externals.length === 0, externals.join(","));
});

await browser.close();

writeFileSync(path.join("evidence/interactions", "summary.json"), JSON.stringify({ base: BASE, at: new Date().toISOString(), results }, null, 2));
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
if (failed.length) process.exit(1);
