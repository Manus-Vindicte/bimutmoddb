import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 320, height: 800 } });
await page.goto("http://localhost:3111/mods/grubenlampe-plus?tab=overview", { waitUntil: "networkidle" });
const info = await page.evaluate(() => {
  let flexRule = null;
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        if (rule.selectorText === ".flex") flexRule = rule.cssText;
      }
    } catch { /* cross-origin */ }
  }
  const header = document.querySelector("header");
  const headerDisplay = header ? getComputedStyle(header).display : null;
  const sticky = document.querySelector("header.sticky");
  return { flexRule, headerDisplay, stickyFound: !!sticky };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
