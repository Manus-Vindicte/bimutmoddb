import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto("http://localhost:3111/mods/grubenlampe-plus?tab=reviews", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Review schreiben" }).first().click();
await page.locator('[role="dialog"]').waitFor({ timeout: 10000 });

console.log("getByText 'Funktioniert':", await page.getByText("Funktioniert").count());
console.log("getByRole exact:false:", await page.getByRole("button", { name: "Funktioniert", exact: false }).count());
console.log("locator button:has-text:", await page.locator('button:has-text("Funktioniert")').count());

// Aria-Snapshot des Dialogs
const snap = await page.locator('[role="dialog"]').ariaSnapshot();
console.log(snap.slice(0, 800));
await browser.close();
