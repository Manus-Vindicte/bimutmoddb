import { chromium } from "playwright";

const BASE = process.argv[2] ?? "http://localhost:20019";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(`${BASE}/`, { waitUntil: "networkidle" });

// Skip-Link per Tab
await page.keyboard.press("Tab");
const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
console.log("first tab stop:", first);

// mehrere Tabs → Fokus bewegt sich, Skip-Link im Markup
const skips = await page.locator('a[href="#main"]').count();
console.log("skip-link present:", skips > 0 ? "PASS" : "FAIL");

// Tab-Reihenfolge bewegt sich durch interaktive Elemente
const stops = new Set();
for (let i = 0; i < 15; i++) {
  await page.keyboard.press("Tab");
  stops.add(await page.evaluate(() => document.activeElement?.tagName + ":" + (document.activeElement?.textContent ?? "").slice(0, 20)));
}
console.log("distinct tab stops:", stops.size >= 5 ? "PASS" : "FAIL", stops.size);

// Focus-Sichtbarkeit (outline/box-shadow am fokussierten Element)
const focusStyled = await page.evaluate(() => {
  const el = document.activeElement;
  if (!el) return false;
  const cs = getComputedStyle(el);
  return (cs.boxShadow !== "none" && cs.boxShadow.includes("rgb")) || cs.outlineStyle !== "none" || cs.textDecorationLine.includes("underline");
});
console.log("focus indicator visible:", focusStyled ? "PASS" : "PARTIAL");

await browser.close();
