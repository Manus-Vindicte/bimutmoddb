/**
 * PT-BMD-008 Qualifikation: Mod-Detail-Uebersicht ueber Viewports und
 * Datenlagen (Galerie vorhanden/nicht, langer Name, fehlende Bewertungen).
 *
 * Prueft: horizontalen Overflow, vorhandene Kernbereiche, Disclosure der
 * vollstaendigen Beschreibung (oeffnen/schliessen) und - bei 1920x1080 -
 * ob der Entscheidungsbereich (ohne Footer) in den ersten Screen passt.
 *
 * Aufruf: node tools/qualify-overview.mjs http://localhost:3111
 */
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "http://localhost:3111";

const VIEWPORTS = [
  { name: "1920x1080 CSS", width: 1920, height: 1080, singleScreen: true },
  { name: "1920x1080 + Browserleisten (~130 px Chrome)", width: 1920, height: 950, singleScreen: false },
  { name: "1280x720", width: 1280, height: 720, singleScreen: false },
  { name: "390x844 mobil", width: 390, height: 844, singleScreen: false },
];

const MODS = [
  { id: 13423, note: "Galerie + lange Beschreibung" },
  { id: 42, note: "ohne Galerie" },
  { id: 16, note: "langer Name, wenige Medien" },
];

const browser = await chromium.launch();
let failures = 0;

for (const vp of VIEWPORTS) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  await page.addInitScript(() => {
    window.localStorage.setItem("bismut-moddb-demo/theme", "dark");
    window.localStorage.setItem("bismut-moddb-demo/density", "balanced");
  });

  for (const mod of MODS) {
    await page.goto(`${BASE}/vintage-mods/${mod.id}`, { waitUntil: "networkidle", timeout: 120_000 });
    await page.waitForTimeout(600);

    const state = await page.evaluate(() => {
      const stack = document.querySelector(".layout-stack");
      const aside = document.querySelector("aside");
      return {
        vw: window.innerWidth,
        vh: window.innerHeight,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        pageHeight: document.documentElement.scrollHeight,
        decisionBottom: stack ? Math.round(stack.getBoundingClientRect().bottom) : null,
        header: !!document.querySelector("header h1"),
        tabs: document.querySelectorAll("[role=tab]").length,
        sidebarPanels: aside ? aside.children.length : 0,
        gallery: !!document.querySelector('ul[aria-label="Vorschaubilder"]'),
        accordions: document.querySelectorAll("details").length,
      };
    });

    // Vollstaendige Beschreibung oeffnen und wieder schliessen.
    let disclosure = null;
    const expand = page.getByRole("button", { name: /Vollständige Beschreibung anzeigen/ });
    if (await expand.count()) {
      const before = await page.evaluate(() => Math.round(document.querySelector("#mod-description-body").getBoundingClientRect().height));
      await expand.first().click();
      await page.waitForTimeout(250);
      const opened = await page.evaluate(() => ({
        height: Math.round(document.querySelector("#mod-description-body").getBoundingClientRect().height),
        expanded: document.querySelector("#mod-description-body").dataset.expanded,
      }));
      await page.getByRole("button", { name: /Beschreibung einklappen/ }).first().click();
      await page.waitForTimeout(250);
      const closed = await page.evaluate(() => Math.round(document.querySelector("#mod-description-body").getBoundingClientRect().height));
      disclosure = { before, opened: opened.height, expanded: opened.expanded, closed };
    }

    const fits = vp.singleScreen ? state.decisionBottom !== null && state.decisionBottom <= state.vh : true;
    const ok = state.overflowX === 0 && state.header && state.tabs >= 6 && state.sidebarPanels >= 4 && fits;
    if (!ok) failures++;

    console.log(
      `${ok ? "PASS" : "FAIL"} ${vp.name} · mod ${mod.id} (${mod.note}) · viewport ${state.vw}x${state.vh} · ` +
      `x-overflow ${state.overflowX} · Seite ${state.pageHeight}px · Entscheidungsbereich bis ${state.decisionBottom}px ` +
      `(vertikaler Overflow ${Math.max(0, (state.decisionBottom ?? 0) - state.vh)}px) · Tabs ${state.tabs} · Sidebar ${state.sidebarPanels} · ` +
      `Galerie ${state.gallery ? "ja" : "nein"} · Accordions ${state.accordions} · Beschreibung ${disclosure ? `${disclosure.before}→${disclosure.opened}→${disclosure.closed}` : "zu kurz zum Einklappen"}`,
    );
  }
  await page.close();
}

await browser.close();

if (failures > 0) {
  console.error(`\n${failures} Qualifikation(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log("\nAlle PT-BMD-008-Pruefungen bestanden.");
