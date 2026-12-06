/**
 * Scrapt die Autorenlisten der ModDB-Modseiten (D-039).
 *
 * Die offizielle API liefert nur den Asset-Owner; Co-Autoren stehen
 * ausschliesslich im "Authors:"-Block der oeffentlichen Modseite. Dieses Tool
 * holt die Top-N-Mods nach Downloads, liest den Block und schreibt einen
 * statischen Snapshot nach src/data/moddb-authors.json.
 *
 * Usage: node tools/scrape-mod-authors.mjs [limit=300]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const LIMIT = Number.parseInt(process.argv[2] ?? "300", 10) || 300;
const CONCURRENCY = 4;
const API = "https://mods.vintagestory.at/api/mods";
const BASE = "https://mods.vintagestory.at";
const OUT = path.resolve("src/data/moddb-authors.json");

function decodeEntities(value) {
  return value
    .replace(/&#(x[\da-f]+|\d+);?/gi, (_e, code) => {
      const point = code[0]?.toLowerCase() === "x" ? Number.parseInt(code.slice(1), 16) : Number.parseInt(code, 10);
      return Number.isInteger(point) && point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : "";
    })
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function parseAuthors(html) {
  const block = html.match(/<dt>\s*Authors:\s*<\/dt>\s*<dd>([\s\S]*?)<\/dd>/i);
  if (!block) return [];
  const names = [...block[1].matchAll(/<a[^>]*class="username"[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((m) => decodeEntities(m[1].replace(/<[^>]*>/g, "")).trim())
    .filter(Boolean);
  return [...new Set(names)];
}

async function fetchText(url, attempt = 0, retry = true) {
  try {
    const response = await fetch(url, {
      headers: { Accept: "text/html", "User-Agent": "Bismut-ModDB/0.1 (read-only metadata)" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } catch (error) {
    if (retry && attempt < 1) return fetchText(url, attempt + 1, retry);
    throw error;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.log(`Lade Modliste …`);
  const list = await (await fetch(`${API}`, { headers: { Accept: "application/json" } })).json();
  const mods = (list.mods ?? [])
    .filter((mod) => mod.type === "mod")
    .sort((a, b) => b.downloads - a.downloads)
    .slice(0, LIMIT);
  console.log(`Prüfe ${mods.length} Mods (Top ${LIMIT} nach Downloads), Concurrency ${CONCURRENCY} …`);

  // Bereits erfolgreich gescrapte Einträge nicht erneut abrufen.
  const previous = new Map();
  try {
    const saved = JSON.parse(readFileSync(OUT, "utf8"));
    for (const entry of saved.mods ?? []) if (!entry.error && !entry.noPublicPage) previous.set(entry.id, entry);
  } catch { /* erster Lauf */ }
  console.log(`  ${previous.size} Einträge bereits vorhanden, werden wiederverwendet.`);

  const results = new Array(mods.length);
  let next = 0;
  let done = 0;
  async function worker() {
    while (next < mods.length) {
      const index = next++;
      const mod = mods[index];
      if (previous.has(mod.modid)) { results[index] = previous.get(mod.modid); done++; continue; }
      const urls = mod.urlalias
        ? [`${BASE}/${mod.urlalias}`, `${BASE}/show/mod/${mod.modid}`]
        : [`${BASE}/show/mod/${mod.modid}`];
      let entry = null;
      for (const url of urls) {
        try {
          const html = await fetchText(url, 0, false);
          const authors = parseAuthors(html);
          entry = {
            id: mod.modid, name: mod.name, apiAuthor: mod.author, downloads: mod.downloads,
            authors: authors.length > 0 ? authors : [mod.author], sourceUrl: url,
          };
          break;
        } catch { /* nächste URL-Variante */ }
        await sleep(120);
      }
      results[index] = entry ?? {
        id: mod.modid, name: mod.name, apiAuthor: mod.author, downloads: mod.downloads,
        authors: [mod.author], sourceUrl: urls[0], noPublicPage: true,
      };
      done++;
      if (done % 25 === 0) console.log(`  ${done}/${mods.length}`);
      await sleep(120);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const noPage = results.filter((r) => r.noPublicPage).length;
  const withCoAuthors = results.filter((r) => r.authors.length > 1).length;
  const payload = {
    generatedAt: new Date().toISOString(),
    source: "https://mods.vintagestory.at/api/mods + Authors-Block der Modseiten",
    coverage: { selection: `Top ${LIMIT} Mods nach Downloads`, scrapedMods: results.length, noPublicPage: noPage, withCoAuthors },
    mods: results,
  };
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`Fertig: ${results.length} Mods, ${noPage} ohne öffentliche Seite, ${withCoAuthors} mit mehreren Autoren -> ${OUT}`);
}

await main();
