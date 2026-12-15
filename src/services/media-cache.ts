/**
 * Serverseitiger Bild-Cache fuer den `/media/[key]`-Proxy (D-054).
 *
 * - Nur https, nur oeffentliche Hosts (DNS-Aufloesung gegen private Bereiche),
 *   nur Bild-Content-Types, maximal 12 MB pro Datei.
 * - Dateiname = SHA-256 der Original-URL; Metadaten als Sidecar.
 * - Doppelte Anfragen teilen sich einen Fetch; abgelaufene Dateien werden
 *   gelegentlich nach Alter bereinigt.
 */
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { isIP } from "node:net";
import path from "node:path";
import { lookup } from "node:dns/promises";
import { isProxyableMediaUrl } from "@/services/media-url";

const MAX_MEDIA_BYTES = 12_000_000;
const MAX_REDIRECTS = 3;
const MAX_CACHE_FILES = 2000;
const REQUEST_TIMEOUT_MS = 15_000;
const MEDIA_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);

export const MEDIA_CACHE_DIR = process.env.MEDIA_CACHE_DIR?.trim()
  || path.join(process.cwd(), ".cache", "media");

export interface CachedMedia {
  body: Buffer;
  contentType: string;
  cache: "hit" | "miss";
}

const inFlight = new Map<string, Promise<CachedMedia>>();
let pruneScheduled = false;

function isPublicIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 168 || b === 0)) return false;
  if (a === 198 && (b === 18 || b === 19)) return false;
  if (a === 198 && b === 51 && c === 100) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  if (a >= 224) return false;
  return true;
}

function isPublicIp(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return isPublicIpv4(ip);
  if (version !== 6) return false;
  const value = ip.toLowerCase();
  if (value === "::" || value === "::1") return false;
  if (value.startsWith("fe80") || value.startsWith("fc") || value.startsWith("fd") || value.startsWith("ff")) return false;
  if (value.startsWith("::ffff:")) return isPublicIpv4(value.slice(7));
  return true;
}

/** Prueft den Hostnamen gegen DNS-Rebinding und private Netze. */
async function assertPublicHost(hostname: string): Promise<void> {
  if (isIP(hostname)) {
    if (!isPublicIp(hostname)) throw new Error("private media host");
    return;
  }
  const records = await lookup(hostname, { all: true, verbatim: true });
  if (records.length === 0) throw new Error("media host without dns");
  if (records.some((record) => !isPublicIp(record.address))) throw new Error("private media host");
}

async function fetchRemote(raw: string): Promise<{ body: Buffer; contentType: string }> {
  let current = raw;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (!isProxyableMediaUrl(current)) throw new Error("unsupported media url");
    const url = new URL(current);
    await assertPublicHost(url.hostname);
    const response = await fetch(url, {
      redirect: "manual",
      cache: "no-store",
      headers: { Accept: "image/png,image/jpeg,image/webp,image/gif,image/avif;q=0.9,*/*;q=0.1" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("redirect without location");
      current = new URL(location, url).toString();
      continue;
    }
    if (!response.ok) throw new Error(`media upstream ${response.status}`);

    const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!MEDIA_TYPES.has(contentType)) throw new Error(`unsupported media type ${contentType || "unknown"}`);
    const announced = Number(response.headers.get("content-length"));
    if (Number.isFinite(announced) && announced > MAX_MEDIA_BYTES) throw new Error("media too large");
    const body = Buffer.from(await response.arrayBuffer());
    if (body.byteLength === 0) throw new Error("media empty");
    if (body.byteLength > MAX_MEDIA_BYTES) throw new Error("media too large");
    return { body, contentType };
  }
  throw new Error("too many media redirects");
}

function cacheKey(url: string): string {
  return createHash("sha256").update(url).digest("hex");
}

async function readCache(hash: string): Promise<CachedMedia | null> {
  try {
    const meta = JSON.parse(await fs.readFile(path.join(MEDIA_CACHE_DIR, `${hash}.json`), "utf8")) as { contentType?: string; size?: number };
    if (!meta.contentType || !MEDIA_TYPES.has(meta.contentType)) return null;
    const body = await fs.readFile(path.join(MEDIA_CACHE_DIR, `${hash}.bin`));
    // Leere/verstümmelte Einträge (z. B. leere Upstream-Antwort vor dieser
    // Prüfung) gelten als Miss statt als defekter Hit (Befund 2026-12-15).
    if (body.byteLength === 0 || (typeof meta.size === "number" && body.byteLength !== meta.size)) return null;
    return { body, contentType: meta.contentType, cache: "hit" };
  } catch {
    return null;
  }
}

function schedulePrune(): void {
  if (pruneScheduled) return;
  pruneScheduled = true;
  void (async () => {
    try {
      const entries = await fs.readdir(MEDIA_CACHE_DIR);
      const bins = entries.filter((entry) => entry.endsWith(".bin"));
      if (bins.length <= MAX_CACHE_FILES) return;
      const stats = await Promise.all(bins.map(async (entry) => {
        const file = path.join(MEDIA_CACHE_DIR, entry);
        return { file, mtime: (await fs.stat(file)).mtimeMs };
      }));
      stats.sort((a, b) => a.mtime - b.mtime);
      for (const { file } of stats.slice(0, stats.length - MAX_CACHE_FILES)) {
        await fs.rm(file, { force: true });
        await fs.rm(file.replace(/\.bin$/, ".json"), { force: true });
      }
    } catch {
      // Ein fehlgeschlagener Aufraeumlauf darf die Auslieferung nicht stoeren.
    } finally {
      pruneScheduled = false;
    }
  })();
}

async function writeCache(hash: string, body: Buffer, contentType: string): Promise<void> {
  // Best-effort (D-072): Auf serverlosem/readonly-Dateisystem (z. B. Vercel)
  // schlaegt das Schreiben fehl – das bereits geladene Bild wird trotzdem
  // ausgeliefert, nur der lokale Datei-Cache bleibt kalt. Ein Cache-Fehler
  // darf nie ein Vorschau bild zu einem 502 machen (Live-Befund 2026-12-15).
  try {
    await fs.mkdir(MEDIA_CACHE_DIR, { recursive: true });
    const binary = path.join(MEDIA_CACHE_DIR, `${hash}.bin`);
    const temporary = path.join(MEDIA_CACHE_DIR, `${hash}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`);
    await fs.writeFile(temporary, body);
    await fs.rename(temporary, binary);
    await fs.writeFile(path.join(MEDIA_CACHE_DIR, `${hash}.json`), JSON.stringify({ contentType, size: body.byteLength }));
    schedulePrune();
  } catch {
    // Cache ist optional; Auslieferung geht weiter.
  }
}

/** Liefert das Bild aus dem Dateisystem oder holt es einmal vom Original-Host. */
export async function getMedia(raw: string): Promise<CachedMedia> {
  if (!isProxyableMediaUrl(raw)) throw new Error("unsupported media url");
  const hash = cacheKey(raw);
  const cached = await readCache(hash);
  if (cached) return cached;

  const running = inFlight.get(raw);
  if (running) return running;

  const task = (async () => {
    const remote = await fetchRemote(raw);
    await writeCache(hash, remote.body, remote.contentType);
    return { ...remote, cache: "miss" as const };
  })();
  inFlight.set(raw, task);
  try {
    return await task;
  } finally {
    inFlight.delete(raw);
  }
}
