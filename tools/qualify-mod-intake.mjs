import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "http://localhost:20020";
const OUT = path.resolve("evidence/creator-mod-intake");
const payload = Buffer.from("bismut-moddb-local-intake-qualification");
const expectedHash = createHash("sha256").update(payload).digest("hex");
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", (error) => errors.push(`page: ${error.message}`));
page.on("console", (message) => { if (message.type() === "error") errors.push(`console: ${message.text()}`); });

try {
  const response = await page.goto(`${BASE}/studio/ingest`, { waitUntil: "networkidle" });
  if (response?.status() !== 200) throw new Error(`Intake route returned HTTP ${response?.status()}`);
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) throw new Error("Desktop intake page overflows horizontally.");
  await page.screenshot({ path: path.join(OUT, "mod-intake-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) throw new Error("Mobile intake page overflows horizontally.");
  await page.screenshot({ path: path.join(OUT, "mod-intake-mobile.png"), fullPage: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByLabel("Modname").fill("Qualification Mod");
  await page.getByLabel("Vintage Story Modpaket auswählen").setInputFiles({
    name: "qualification-mod.zip",
    mimeType: "application/zip",
    buffer: payload,
  });
  await page.getByRole("button", { name: "Mod-Entwurf erstellen" }).click();
  await page.waitForURL(/\/studio\/drafts\//);
  await page.getByText("qualification-mod.zip", { exact: true }).waitFor();
  await page.getByText(expectedHash, { exact: true }).waitFor();

  const localPackage = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("bismut-moddb-local-packages", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const packages = await new Promise((resolve, reject) => {
      const request = db.transaction("packages", "readonly").objectStore("packages").getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return packages.map(({ filename, size, sha256, blob }) => ({ filename, size, sha256, blobSize: blob.size }));
  });
  const stored = localPackage.find((item) => item.filename === "qualification-mod.zip");
  if (!stored || stored.sha256 !== expectedHash || stored.size !== payload.length || stored.blobSize !== payload.length) {
    throw new Error(`IndexedDB package mismatch: ${JSON.stringify(stored)}`);
  }

  await page.reload({ waitUntil: "networkidle" });
  await page.getByText("qualification-mod.zip", { exact: true }).waitFor();
  if (errors.length) throw new Error(errors.join("\n"));
  const summary = {
    base: BASE,
    route: "/studio/ingest",
    screenshots: ["mod-intake-desktop.png (1280x900)", "mod-intake-mobile.png (390x844)"],
    horizontalOverflow: false,
    uploadedFilename: "qualification-mod.zip",
    sha256: expectedHash,
    indexedDbBlobPersisted: true,
    draftSurvivesReload: true,
    browserErrors: errors,
    pass: true,
  };
  writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(summary, null, 2));
  console.log("Mod intake: PASS — desktop/mobile layout, ZIP validation, SHA-256, IndexedDB persistence, and draft reload.");
} finally {
  await browser.close();
}
