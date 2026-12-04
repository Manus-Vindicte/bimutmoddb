import { chromium } from "playwright";

const url = process.argv[2] ?? "http://localhost:20019/mods/grubenlampe-plus?tab=overview";
const width = Number(process.argv[3] ?? 320);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height: 800 } });
await page.goto(url, { waitUntil: "networkidle" });
const offenders = await page.evaluate(() => {
  const cw = document.documentElement.clientWidth;
  const out = [];
  for (const el of document.querySelectorAll("*")) {
    const r = el.getBoundingClientRect();
    if (r.right > cw + 1 && r.width > 10) {
      out.push({ tag: el.tagName, cls: String(el.className).slice(0, 80), w: Math.round(r.width), right: Math.round(r.right), text: (el.textContent ?? "").slice(0, 40) });
    }
  }
  return out.slice(0, 12);
});
console.log(JSON.stringify(offenders, null, 2));
await browser.close();
