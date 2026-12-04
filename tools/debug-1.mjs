import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto("http://localhost:3111/mods", { waitUntil: "networkidle" });

// 1: catalog filter link
const links = await page.getByRole("link", { name: "Licht & Stimmung" }).count();
console.log("links 'Licht & Stimmung':", links);
const hrefs = await page.evaluate(() => [...document.querySelectorAll('a')].filter(a => a.textContent.includes("Licht & Stimmung")).map(a => a.getAttribute("href") + " | " + a.textContent));
console.log(JSON.stringify(hrefs, null, 2));

// 2: review modal chips
await page.goto("http://localhost:3111/mods/grubenlampe-plus?tab=reviews", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Review schreiben" }).first().click();
await page.waitForTimeout(300);
const btns = await page.locator('[role="dialog"] button').allTextContents();
console.log("dialog buttons:", JSON.stringify(btns));
const alertCount = await page.locator('[role="alert"]').count();
console.log("alerts:", alertCount);

await browser.close();
