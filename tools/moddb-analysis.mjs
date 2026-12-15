import { report } from "./moddb-report.mjs";
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../.cache/moddb-analysis/", import.meta.url));
const api = "https://mods.vintagestory.at/api/";
const load = name => JSON.parse(readFileSync(root + name + ".json", "utf8"));
function save(name, value) {
  const path = root + name + ".json";
  writeFileSync(path + ".tmp", JSON.stringify(value, null, 2));
  renameSync(path + ".tmp", path);
}

export function versionGroup(version) {
  const m = /^(\d+)\.(\d+)\.\d+(?:-([a-z]+)(?:[.-]?\d+)?)?$/i.exec(version);
  if (!m) return;
  const major = Number(m[1]), minor = Number(m[2]);
  if (major === 1 && [21, 22].includes(minor)) return "1." + minor;
  if ((major > 1 || (major === 1 && minor > 22)) && /^(dev|alpha|beta|pre|rc|unstable|snapshot)$/i.test(m[3] ?? "")) return "unstable";
}

async function get(path) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(api + path, { signal: AbortSignal.timeout(30000), headers: { "User-Agent": "BismutModDB-LocalAnalysis/1.0" } });
      if (r.status === 429 || r.status === 403) throw Object.assign(new Error("Stop: HTTP " + r.status), { stop: true });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const data = await r.json();
      if (Number(data.statuscode) !== 200) throw new Error("API status " + data.statuscode);
      return data;
    } catch (e) {
      if (e.stop || i === 3) throw e;
      await pause(1500 * 2 ** i);
    }
  }
}

async function collect() {
  const versions = (await get("gameversions")).gameversions.map(v => v.name).filter(versionGroup);
  const records = new Map();
  for (const group of ["1.21", "1.22", "unstable"]) {
    const params = new URLSearchParams();
    for (const v of versions.filter(v => versionGroup(v) === group)) params.append("gameversions[]", v);
    if (!params.size) {
      if (group !== "unstable") throw new Error("Missing " + group);
      continue;
    }
    const { mods } = await get("mods?" + params);
    if (!mods?.length && group !== "unstable") throw new Error("Empty " + group);
    for (const m of mods ?? []) {
      if (!Number.isSafeInteger(m.modid) || m.modid <= 0) throw new Error("Invalid id");
      const item = records.get(m.modid) ?? { id: m.modid, name: m.name, summary: m.summary ?? "", author: m.author,
        tags: m.tags ?? [], side: m.side, kind: m.type, alias: m.urlalias, identifiers: m.modidstrs, versions: [] };
      if (!item.versions.includes(group)) item.versions.push(group);
      records.set(m.modid, item);
    }
    console.log(group, params.size, mods?.length ?? 0);
    await pause(500);
  }
  const items = [...records.values()];
  console.log("unique", items.length);
  save("inventory", { fetched: new Date().toISOString(), versions, items });
}

export function plainText(html) {
  return (html ?? "").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/?(?:strong|em|span|b|i|u|a)\b[^>]*>/gi, "").replace(/<[^>]*>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|amp|nbsp|lt|gt|quot|apos);/gi, (_, key) => {
      if (!key.startsWith("#")) return ({ amp: "&", nbsp: " ", lt: "<", gt: ">", quot: '"', apos: "'" })[key.toLowerCase()];
      const n = /^#x/i.test(key) ? parseInt(key.slice(2), 16) : Number(key.slice(1));
      return n <= 0x10ffff ? String.fromCodePoint(n) : " ";
    }).replace(/\s+/g, " ").trim();
}

function currentDetail(inventory, id) {
  const name = "details/" + id;
  if (!existsSync(root + name + ".json")) return;
  const detail = load(name);
  if (detail.id === id && detail.fetched >= inventory.fetched) return detail;
}

async function details(inventory, raw) {
  mkdirSync(root + 'raw', { recursive: true });
  const priority = m => Number(m.tags.includes("Server-Specific")) * 2 + Number(/server/i.test(m.summary));
  const queue = inventory.items.filter(m => !currentDetail(inventory, m.id) || (raw && (!existsSync(root + 'raw/' + m.id + '.json') || load('raw/' + m.id).fetched < inventory.fetched)))
    .sort((a,b) => priority(b) - priority(a));
  let next = 0, completed = 0, stopped = false;
  const failures = [];
  async function worker() {
    while (!stopped && next < queue.length) {
      const { id } = queue[next++];
      if (!Number.isSafeInteger(id) || id < 1) throw new Error("Invalid id");
      const start = Date.now();
      try {
        const { mod } = await get("mod/" + id);
        if (Number(mod.modid) !== id) throw new Error("Mismatched id");
        const versions = [...new Set(mod.releases.flatMap(r => r.tags ?? []).filter(versionGroup))];
        if (raw) save("raw/" + id, { id, fetched: new Date().toISOString(), html: mod.text ?? "", logs: mod.releases.filter(r => r.changelog).map(r => ({ id: r.releaseid, html: r.changelog })) });
        save("details/" + id, { id, fetched: new Date().toISOString(), versions, text: plainText(mod.text) });
        if (++completed % 500 === 0) console.log(completed, "/", queue.length);
      } catch (e) {
        failures.push({ id, error: e.message });
        if (e.stop || failures.length >= 10) stopped = true;
      }
      await pause(Math.max(0, 400 - (Date.now() - start)));
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  save("failures", failures);
  console.log({ completed, failures: failures.length, stopped });
  if (failures.length) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  mkdirSync(root + "details", { recursive: true });
  if (process.argv.includes("--report")) {
    report(root, load("inventory"), currentDetail);
  } else {
    if (process.argv.includes("--refresh") || !existsSync(root + "inventory.json")) await collect();
    if (process.argv.includes("--details")) {
      const inventory = load("inventory");
      await details(inventory, process.argv.includes("--raw"));
      report(root, inventory, currentDetail);
    }
  }
}
