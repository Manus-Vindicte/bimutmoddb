import { chromium } from "playwright";
const browser = await chromium.launch();
for (const path of ["/mods", "/modpacks", "/collections"]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`http://localhost:3111${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(250);
  await page.screenshot({ path: `evidence/screenshots/HEADERLESS-${path.replace(/\//g, "_")}.png` });
  await page.close();
}
await browser.close();
console.log("done");
