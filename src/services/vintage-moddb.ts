import { classifyServerMod, type ServerCategory } from "@/services/server-categories";
import { err, ok, type Result } from "@/contracts/common";
import { hasServerTag, matchesSideScope } from "@/services/mod-quality";
import { compileContent } from "@/services/content-engine";
import {
  VintageCommentsResponseSchema,
  VintageGameVersionsResponseSchema,
  VintageModDetailResponseSchema,
  VintageModListResponseSchema,
  VintageModTagsResponseSchema,
  type VintageComment,
  type VintageGameVersion,
  type VintageModDetail,
  type VintageModSummary,
} from "@/contracts/vintage-moddb";

const API_BASE = "https://mods.vintagestory.at/api";
const OFFICIAL_BASE = "https://mods.vintagestory.at";
const REQUEST_TIMEOUT_MS = 8_000;
const CACHE_SECONDS = 300;
/** Abgelaufene Antworten bleiben fuer diesen Zeitraum als Notfallkopie liegen. */
const STALE_SECONDS = 12 * 60 * 60;
const MAX_RESPONSE_BYTES = 2_000_000;
const MAX_LIST_RESPONSE_BYTES = 6_000_000;
const MAX_DESCRIPTION_CHARS = 12_000;
const MAX_SEARCH_LENGTH = 100;
const MAX_RESULTS = 40;
const MAX_CACHE_ENTRIES = 32;
export type VintageModSort = "trendingpoints" | "downloads" | "lastreleased";
/** Zielpublikum der Liste: Hauptkatalog (ohne Server-only), nur Server-only,
 *  oder alles auf einem Server Installierbare (server + both). */
export type VintageSideScope = "all" | "player" | "server" | "installable";

// The public list response is about 6 MB, beyond Next.js' 2 MB Data Cache cap.
// Keep a process-local TTL cache instead of asking the framework cache to
// persist a payload it explicitly refuses to store. Expired entries stay for a
// while so a failed upstream refresh can still serve the last good answer
// (D-049); concurrent requests for the same URL share one fetch.
const responseCache = new Map<string, { expiresAt: number; staleUntil: number; data: unknown }>();
const inFlight = new Map<string, Promise<Result<unknown>>>();

function rememberResponse(url: string, data: unknown) {
  responseCache.set(url, {
    expiresAt: Date.now() + CACHE_SECONDS * 1000,
    staleUntil: Date.now() + (CACHE_SECONDS + STALE_SECONDS) * 1000,
    data,
  });
  while (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey === undefined) break;
    responseCache.delete(oldestKey);
  }
}

/** Nur fuer Tests: prozesslokale Caches leeren, damit Mocks isoliert bleiben. */
export function resetVintageModdbCachesForTests() {
  responseCache.clear();
  inFlight.clear();
  authorsCache.clear();
}

/**
 * Kanonische ModDB-Seite ist `/{alias}` (D-043). Die fruehere Route
 * `/show/mod/{alias|id}` liefert heute 404 und kann fuer alte Aliase auf einen
 * falschen Mod zeigen. Ohne Alias gibt es keine oeffentliche Seite (null).
 */
function officialModUrl(alias: string | null): string | null {
  if (!alias || !/^[a-zA-Z0-9._-]+$/.test(alias)) return null;
  return `${OFFICIAL_BASE}/${encodeURIComponent(alias)}`;
}

function normalizeSummary(raw: ReturnType<typeof VintageModListResponseSchema.parse>["mods"][number]): VintageModSummary {
  return {
    id: raw.modid,
    assetId: raw.assetid,
    name: raw.name.trim(),
    summary: raw.summary.trim(),
    author: raw.author.trim() || "Unbekannt",
    alias: raw.urlalias ?? null,
    identifiers: raw.modidstrs,
    side: raw.side,
    kind: raw.type,
    logoUrl: safeLogoUrl(raw.logo ?? raw.logofile ?? raw.logofilename ?? null),
    downloads: raw.downloads,
    follows: raw.follows,
    trendingPoints: raw.trendingpoints,
    commentCount: raw.comments,
    // Leere Tag-Namen kommen in Live-Eintraegen vor und wuerden als leere
    // Pillen rendern (D-048); trimmmen, deduplizieren und verwerfen.
    tags: [...new Set(raw.tags.map((tag) => tag.trim()).filter((tag) => tag.length > 0))],
    lastReleased: raw.lastreleased ?? null,
    originalUrl: officialModUrl(raw.urlalias ?? null),
  };
}

function safeLogoUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ["moddbcdn.vintagestory.at", "mods.vintagestory.at"].includes(url.hostname)
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

// Release-Dateien liegen auf dem offiziellen CDN; relative ModDB-Pfade
// (`/download//...`) lassen sich über `fileid` direkt auflösen.
export function safeReleaseFileUrl(value: string | null | undefined, fileId?: number | null): string | null {
  const direct = safeLogoUrl(value ?? null);
  if (direct) return direct;
  if (typeof fileId === "number" && Number.isSafeInteger(fileId) && fileId > 0) {
    return `${OFFICIAL_BASE}/download?fileid=${fileId}`;
  }
  return null;
}

function addSafeLink(links: VintageModDetail["links"], label: string, value: string | null | undefined) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:") links.push({ label, url: url.toString() });
  } catch {
    // Ignore malformed remote links instead of exposing unsafe hrefs.
  }
}

const AUTHORS_CACHE_SECONDS = 6 * 60 * 60;
const MAX_PAGE_BYTES = 2_000_000;
const authorsCache = new Map<string, { expiresAt: number; authors: string[] }>();

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&#(x[\da-f]+|\d+);?/gi, (_entity, code: string) => {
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

/**
 * Liest den "Authors:"-Block der oeffentlichen Mod-Seite (D-039). Die API
 * liefert nur den Asset-Owner; Co-Autoren stehen ausschliesslich im HTML.
 */
export function parseModPageAuthors(html: string): string[] {
  const block = html.match(/<dt>\s*Authors:\s*<\/dt>\s*<dd>([\s\S]*?)<\/dd>/i);
  if (!block) return [];
  const names = [...block[1].matchAll(/<a[^>]*class="username"[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((match) => decodeHtmlEntities(match[1].replace(/<[^>]*>/g, "")).trim())
    .filter(Boolean);
  return [...new Set(names)];
}

/** Holt die Autoren der Mod-Seite; Fehler ergeben eine leere Liste (nie blockierend). */
async function getModPageAuthors(modUrl: string): Promise<string[]> {
  const cached = authorsCache.get(modUrl);
  if (cached && cached.expiresAt > Date.now()) return cached.authors;
  try {
    const response = await fetch(modUrl, {
      headers: { Accept: "text/html", "User-Agent": "Bismut-ModDB/0.1 (read-only metadata)" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) return [];
    const html = await response.text();
    if (new TextEncoder().encode(html).byteLength > MAX_PAGE_BYTES) return [];
    const authors = parseModPageAuthors(html);
    if (authors.length === 0) return [];
    authorsCache.set(modUrl, { expiresAt: Date.now() + AUTHORS_CACHE_SECONDS * 1000, authors });
    while (authorsCache.size > 500) {
      const oldest = authorsCache.keys().next().value;
      if (oldest === undefined) break;
      authorsCache.delete(oldest);
    }
    return authors;
  } catch {
    return [];
  }
}


async function getJson(url: string, maxResponseBytes = MAX_RESPONSE_BYTES, bypassCache = false): Promise<Result<unknown>> {
  const cached = responseCache.get(url);
  if (!bypassCache && cached && cached.expiresAt > Date.now()) return ok(cached.data);

  const running = inFlight.get(url);
  if (running) return running;

  const request = fetchJson(url, maxResponseBytes, cached);
  inFlight.set(url, request);
  try {
    return await request;
  } finally {
    inFlight.delete(url);
  }
}

/** Liefert die letzte gute Antwort, solange sie als Notfallkopie gilt (D-049). */
function staleFallback(url: string, cached: { staleUntil: number; data: unknown } | undefined, failure: Result<unknown>): Result<unknown> {
  if (!cached || cached.staleUntil <= Date.now()) {
    if (cached) responseCache.delete(url);
    return failure;
  }
  return ok(cached.data);
}

async function fetchJson(
  url: string,
  maxResponseBytes: number,
  cached: { staleUntil: number; data: unknown } | undefined,
): Promise<Result<unknown>> {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!response.ok) {
      if (response.status === 429) {
        const retryRaw = Number.parseInt(response.headers.get("retry-after") ?? "", 10);
        const retryAfterSeconds = Number.isFinite(retryRaw) && retryRaw > 0
          ? Math.min(retryRaw, 300)
          : 60;
        return staleFallback(
          url,
          cached,
          err("rate_limited", "Die Vintage ModDB begrenzt aktuell Anfragen (HTTP 429).", { retryAfterSeconds }),
        );
      }
      return staleFallback(url, cached, err(response.status === 404 ? "not_found" : "unavailable", `Vintage ModDB antwortet mit HTTP ${response.status}.`));
    }
    const announcedLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(announcedLength) && announcedLength > maxResponseBytes) {
      return staleFallback(url, cached, err("unavailable", "Die Vintage ModDB-Antwort überschreitet das Größenlimit."));
    }
    const body = await response.text();
    if (new TextEncoder().encode(body).byteLength > maxResponseBytes) {
      return staleFallback(url, cached, err("unavailable", "Die Vintage ModDB-Antwort überschreitet das Größenlimit."));
    }
    try {
      const data = JSON.parse(body) as unknown;
      rememberResponse(url, data);
      return ok(data);
    } catch {
      return staleFallback(url, cached, err("unknown", "Die Vintage ModDB lieferte kein gültiges JSON."));
    }
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "TimeoutError";
    return staleFallback(url, cached, err("unavailable", isTimeout
      ? "Die Vintage ModDB hat innerhalb von 8 Sekunden nicht geantwortet."
      : "Die Vintage ModDB ist gerade nicht erreichbar."));
  }
}

export type VintageListOptions = {
  gameVersionTagId?: number;
  refresh?: boolean;
};

/** Offizielle Vintage-Story-Spielversionen (neueste zuerst). */
export async function listVintageGameVersions(refresh = false): Promise<Result<VintageGameVersion[]>> {
  const response = await getJson(`${API_BASE}/gameversions`, MAX_RESPONSE_BYTES, refresh);
  if (!response.ok) return response;
  const parsed = VintageGameVersionsResponseSchema.safeParse(response.data);
  if (!parsed.success) return err("unknown", "Die Gameversions-Antwort entspricht nicht dem erwarteten Format.");
  if (String(parsed.data.statuscode) !== "200") {
    return err("unavailable", `Die Vintage ModDB meldet Status ${parsed.data.statuscode}.`);
  }
  const versions = [...parsed.data.gameversions]
    .reverse()
    .map((v) => ({ id: v.tagid, name: v.name }));
  return ok(versions);
}

/** Offizielle Mod-Tags (z. B. zur Auflösung von `tagids[]`). */
export async function listVintageModTags(refresh = false): Promise<Result<{ tagid: number; name: string }[]>> {
  const tagsResponse = await getJson(`${API_BASE}/tags`, MAX_RESPONSE_BYTES, refresh);
  if (!tagsResponse.ok) return tagsResponse;
  const parsed = VintageModTagsResponseSchema.safeParse(tagsResponse.data);
  if (!parsed.success) return err("unknown", "Die ModDB-Tag-Antwort entspricht nicht dem erwarteten Format.");
  if (String(parsed.data.statuscode) !== "200") {
    return err("unavailable", `Die Vintage ModDB meldet Status ${parsed.data.statuscode}.`);
  }
  return ok(parsed.data.tags);
}

/** Öffentliche Kommentare zu einer ModDB-Asset-ID (read-only). */
export async function listVintageComments(assetId: number, refresh = false): Promise<Result<VintageComment[]>> {
  if (!Number.isSafeInteger(assetId) || assetId < 1) {
    return err("validation", "Die Asset-ID muss eine positive ganze Zahl sein.");
  }
  const response = await getJson(`${API_BASE}/comments/${assetId}`, MAX_RESPONSE_BYTES, refresh);
  if (!response.ok) return response;
  const parsed = VintageCommentsResponseSchema.safeParse(response.data);
  if (!parsed.success) return err("unknown", "Die Kommentar-Antwort entspricht nicht dem erwarteten Format.");
  if (String(parsed.data.statuscode) !== "200") {
    return err(
      String(parsed.data.statuscode) === "404" ? "not_found" : "unavailable",
      `Die Vintage ModDB meldet Status ${parsed.data.statuscode}.`,
    );
  }
  return ok(
    parsed.data.comments.map((comment) => ({
      commentid: comment.commentid,
      assetid: comment.assetid,
      userid: comment.userid,
      text: comment.text,
      created: comment.created ?? null,
      lastmodified: comment.lastmodified ?? null,
    })),
  );
}

export const getVintageModComments = listVintageComments;

/** Rohe ModDB-Detaildaten für abgeleitete API-Endpunkte (mit gecachtem Upstream-Abruf). */
export async function getVintageModRaw(id: number): Promise<Result<{
  raw: ReturnType<typeof VintageModDetailResponseSchema.parse>["mod"] & {};
  summary: VintageModSummary;
  authors: string[];
}>> {
  if (!Number.isSafeInteger(id) || id < 1) return err("validation", "Die Mod-ID muss eine positive Zahl sein.");

  const response = await getJson(`${API_BASE}/mod/${id}`);
  if (!response.ok) return response;

  const parsed = VintageModDetailResponseSchema.safeParse(response.data);
  if (!parsed.success) return err("unknown", "Die ModDB-Antwort entspricht nicht dem erwarteten Detailformat.");
  if (String(parsed.data.statuscode) !== "200" || !parsed.data.mod) {
    return err(String(parsed.data.statuscode) === "404" ? "not_found" : "unavailable", "Die Mod wurde in der Vintage ModDB nicht gefunden.");
  }

  const raw = parsed.data.mod;
  const summary = normalizeSummary(raw);
  const pageAuthors = summary.originalUrl ? await getModPageAuthors(summary.originalUrl) : [];
  const authors = [...new Set([summary.author, ...pageAuthors].map((name) => name.trim()).filter(Boolean))];
  return ok({ raw, summary, authors });
}

/** Live-Liste der offiziellen ModDB; Scope "player" ohne Server-only-Mods. */
export async function listVintageMods(
  sort: VintageModSort = "trendingpoints",
  sideScope: VintageSideScope = "player",
  options: VintageListOptions = {},
): Promise<Result<VintageModSummary[]>> {
  const url = new URL(`${API_BASE}/mods`);
  url.searchParams.set("orderby", sort);
  url.searchParams.set("orderdirection", "desc");
  if (typeof options.gameVersionTagId === "number" && Number.isSafeInteger(options.gameVersionTagId)) {
    url.searchParams.append("gameversions[]", String(options.gameVersionTagId));
  }
  const response = await getJson(url.toString(), MAX_LIST_RESPONSE_BYTES, Boolean(options.refresh));
  const normalized = normalizeListResponse(response, Number.MAX_SAFE_INTEGER);
  if (!normalized.ok) return normalized;
  // Den ganzen Pool scopen (D-049) und NICHT auf 40 kürzen (D-055): Der
  // Katalog paginiert über alle Treffer eines Scopes, sonst wirkt "Server-Mods"
  // wie eine unvollständige Stichprobe der Top 40.
  return ok(filterBySideScope(normalized.data, sideScope));
}

/** Official ModDB records carrying its live "Modpack" tag. */
export async function listVintageModpacks(
  sort: VintageModSort = "trendingpoints",
  options: VintageListOptions = {},
): Promise<Result<VintageModSummary[]>> {
  return getVintageModpacks(undefined, sort, options);
}

/** Live-Suche über den offiziellen, öffentlichen V1-GET-Endpunkt. */
export async function searchVintageMods(
  query: string,
  sort: VintageModSort = "trendingpoints",
  sideScope: VintageSideScope = "player",
  options: VintageListOptions = {},
): Promise<Result<VintageModSummary[]>> {
  const normalizedQuery = query.trim().replace(/\s+/g, " ");
  if (!isValidSearch(normalizedQuery)) return searchValidationError();

  const url = new URL(`${API_BASE}/mods`);
  url.searchParams.set("text", normalizedQuery);
  url.searchParams.set("orderby", sort);
  url.searchParams.set("orderdirection", "desc");
  if (typeof options.gameVersionTagId === "number" && Number.isSafeInteger(options.gameVersionTagId)) {
    url.searchParams.append("gameversions[]", String(options.gameVersionTagId));
  }
  const response = await getJson(url.toString(), MAX_RESPONSE_BYTES, Boolean(options.refresh));
  const normalized = normalizeListResponse(response, Number.MAX_SAFE_INTEGER);
  if (!normalized.ok) return normalized;
  return ok(filterBySideScope(normalized.data, sideScope));
}

/** Search inside records that the official ModDB itself tags as modpacks. */
export async function searchVintageModpacks(
  query: string,
  sort: VintageModSort = "trendingpoints",
  options: VintageListOptions = {},
): Promise<Result<VintageModSummary[]>> {
  const normalizedQuery = query.trim().replace(/\s+/g, " ");
  if (!isValidSearch(normalizedQuery)) return searchValidationError();
  return getVintageModpacks(normalizedQuery, sort, options);
}

function isValidSearch(query: string): boolean {
  return query.length >= 2 && query.length <= MAX_SEARCH_LENGTH;
}

function searchValidationError(): Result<VintageModSummary[]> {
  return err("validation", "Gib mindestens 2 und höchstens 100 Zeichen für die Suche ein.");
}

async function getVintageModpacks(query: string | undefined, sort: VintageModSort, options: VintageListOptions = {}): Promise<Result<VintageModSummary[]>> {
  const tagsResponse = await getJson(`${API_BASE}/tags`, MAX_RESPONSE_BYTES, Boolean(options.refresh));
  if (!tagsResponse.ok) return tagsResponse;

  const parsedTags = VintageModTagsResponseSchema.safeParse(tagsResponse.data);
  if (!parsedTags.success) return err("unknown", "Die ModDB-Tag-Antwort entspricht nicht dem erwarteten Format.");
  if (String(parsedTags.data.statuscode) !== "200") return err("unavailable", `Die Vintage ModDB meldet Status ${parsedTags.data.statuscode}.`);
  const modpackTag = parsedTags.data.tags.find((tag) => tag.name.toLocaleLowerCase("en-US") === "modpack");
  if (!modpackTag) return err("unavailable", "Die offizielle ModDB führt derzeit keinen Modpack-Tag.");

  const url = new URL(`${API_BASE}/mods`);
  url.searchParams.append("tagids[]", String(modpackTag.tagid));
  if (query) url.searchParams.set("text", query);
  url.searchParams.set("orderby", sort);
  url.searchParams.set("orderdirection", "desc");
  if (typeof options.gameVersionTagId === "number" && Number.isSafeInteger(options.gameVersionTagId)) {
    url.searchParams.append("gameversions[]", String(options.gameVersionTagId));
  }

  const response = await getJson(url.toString(), MAX_RESPONSE_BYTES, Boolean(options.refresh));
  const normalized = normalizeListResponse(response);
  if (!normalized.ok) return normalized;
  // The tag can also be attached to pack managers. Keep actual ModDB content
  // while omitting external tools from a catalog presented as modpacks.
  return ok(normalized.data.filter((mod) => ["mod", "other"].includes(mod.kind.toLocaleLowerCase("en-US"))));
}

function normalizeListResponse(response: Result<unknown>, maxResults = MAX_RESULTS): Result<VintageModSummary[]> {
  if (!response.ok) return response;

  const parsed = VintageModListResponseSchema.safeParse(response.data);
  if (!parsed.success) return err("unknown", "Die ModDB-Antwort entspricht nicht dem erwarteten Listenformat.");
  if (String(parsed.data.statuscode) !== "200") {
    return err("unavailable", `Die Vintage ModDB meldet Status ${parsed.data.statuscode}.`);
  }

  return ok(parsed.data.mods.slice(0, maxResults).map(normalizeSummary));
}

/**
 * Vollständiger normalisierter Pool für abgeleitete Home-Read-Models
 * (Aufsteigend / Neue Releases / Updates, D-032). Nutzt dieselbe gecachte
 * Listen-Antwort wie der Katalog; es entsteht kein zusätzlicher Abruf, wenn
 * derselbe Sort bereits geladen wurde.
 */
export async function listVintageDiscoveryPool(sort: VintageModSort = "trendingpoints"): Promise<Result<VintageModSummary[]>> {
  const url = new URL(`${API_BASE}/mods`);
  url.searchParams.set("orderby", sort);
  url.searchParams.set("orderdirection", "desc");
  const response = await getJson(url.toString(), MAX_LIST_RESPONSE_BYTES);
  return normalizeListResponse(response, Number.MAX_SAFE_INTEGER);
}

/** D-083: installation uses side only. Discovery also uses the explicit tag, never text inference. */
export type CatalogScope = VintageSideScope | "client" | "universal" | "discover" | "specific";

function matchesCatalog(mod: VintageModSummary, scope: CatalogScope) {
  const side = mod.side.trim().toLowerCase();
  const universal = side === "both" || side === "universal";
  switch (scope) {
    case "client": return side === "client";
    case "universal": return universal;
    case "discover": return side === "server" || (universal && hasServerTag(mod.tags));
    case "specific": return hasServerTag(mod.tags);
    case "server": return matchesSideScope(side, "server-only");
    case "installable": return matchesSideScope(side, "server-installable");
    default: return matchesSideScope(side, scope);
  }
}

function filterBySideScope(mods: VintageModSummary[], scope: CatalogScope): VintageModSummary[] {
  return scope === "all" ? mods : mods.filter(mod => matchesCatalog(mod, scope));
}

export type CatalogPlacement = "mods" | "server" | "projects";

/**
 * Owner-Regel (D-088): "Server" als Wort im Mod-Namen → Server-Bereich,
 * unabhängig vom deklarierten `side`. CamelCase wird vor der Prüfung
 * getrennt ("ServerModLoader" zählt); "Observer" hat keine Wortgrenze
 * vor "server" und bleibt unberührt. Bewusste Folge: Auch Client-Tools
 * mit "Server" im Namen (z. B. ein Server-Mod-Downloader) landen im
 * Server-Bereich – Owner-Entscheidung gegen die frühere D-085-Regel
 * "keine Zuordnung anhand von Namen".
 */
export function modNameIndicatesServer(name?: string): boolean {
  if (!name) return false;
  const spaced = name.replace(/([a-zäöüß\d])([A-ZÄÖÜ])/g, "$1 $2");
  return /\bserver/i.test(spaced);
}

/** D-085 + D-088: one destination per listing. A tag does not identify a server owner. */
export function catalogPlacement(mod: Pick<VintageModSummary, "tags" | "side"> & Partial<Pick<VintageModSummary, "name" | "summary">>): CatalogPlacement {
  if (hasServerTag(mod.tags)) return "projects";
  if (modNameIndicatesServer(mod.name)) return "server";
  // Explicit upstream declaration that the mod is needed only on this server (Polish).
  if (/(?:^|[.!?]\s+)potrzebny tylko do gry na tym serwerze(?:[.!?]|$)/iu.test(mod.summary?.trim() ?? "")) return "server";
  return matchesSideScope(mod.side, "server-only") ? "server" : "mods";
}

export function partitionCatalog(mods: VintageModSummary[]) {
  const pools: Record<CatalogPlacement, VintageModSummary[]> = { mods: [], server: [], projects: [] };
  for (const mod of mods) pools[catalogPlacement(mod)].push(mod);
  return pools;
}

/** One normalized response for search, counts and pagination (D-083). */
export function catalogSelection(mods: VintageModSummary[], scope: CatalogScope) {
  const counts = { all: 0, player: 0, client: 0, universal: 0, server: 0, discover: 0, specific: 0, installable: 0 };
  const keys = Object.keys(counts) as CatalogScope[];
  for (const mod of mods) {
    for (const key of keys) if (matchesCatalog(mod, key)) counts[key]++;
  }
  return { items: filterBySideScope(mods, scope), counts };
}

/** Count each facet with the other facet applied, before pagination. */
export function serverSelection(mods: VintageModSummary[], scope: CatalogScope, category?: ServerCategory) {
  const categoryCounts = new Map<ServerCategory, number>();
  const pool: VintageModSummary[] = [];
  let total = 0;
  for (const mod of mods) {
    const inScope = matchesCatalog(mod, scope);
    if (!inScope && !category) continue;
    const evidence = classifyServerMod(mod);
    if (inScope) {
      total++;
      for (const hit of evidence) categoryCounts.set(hit.category, (categoryCounts.get(hit.category) ?? 0) + 1);
    }
    if (category && evidence.some(hit => hit.category === category)) pool.push(mod);
  }
  return { ...catalogSelection(category ? pool : mods, scope), categoryCounts, total };
}

export interface VintageSideCounts {
  /** Alle Einträge der Live-ModDB. */
  all: number;
  /** Client-only + Universal (Spielerkatalog). */
  player: number;
  /** Deklariert server-only. */
  server: number;
  /** Server + Universal (auf einem Server installierbar). */
  installable: number;
}

/**
 * Zahl der Einträge je Scope aus demselben gecachten Pool (D-055). Damit kann
 * die Oberfläche ihre Filter mit echten Zahlen beschriften, statt „Top 40“ zu
 * suggerieren. Es entsteht kein zusätzlicher Abruf, wenn der gleiche Sort
 * bereits geladen wurde.
 */
export async function getVintageSideCounts(sort: VintageModSort = "trendingpoints"): Promise<Result<VintageSideCounts>> {
  const pool = await listVintageDiscoveryPool(sort);
  if (!pool.ok) return pool;
  const { all, player, server, installable } = catalogSelection(pool.data, "all").counts;
  return ok({ all, player, server, installable });
}

/** Live-Moddetails; Beschreibung bleibt auf der Originalseite, Releases werden normalisiert. */
export async function getVintageMod(id: number): Promise<Result<VintageModDetail>> {
  if (!Number.isSafeInteger(id) || id < 1) return err("validation", "Die Mod-ID muss eine positive Zahl sein.");

  const response = await getJson(`${API_BASE}/mod/${id}`);
  if (!response.ok) return response;

  const parsed = VintageModDetailResponseSchema.safeParse(response.data);
  if (!parsed.success) return err("unknown", "Die ModDB-Antwort entspricht nicht dem erwarteten Detailformat.");
  if (String(parsed.data.statuscode) !== "200" || !parsed.data.mod) {
    return err(String(parsed.data.statuscode) === "404" ? "not_found" : "unavailable", "Die Mod wurde in der Vintage ModDB nicht gefunden.");
  }

  const raw = parsed.data.mod;
  const summary = normalizeSummary(raw);
  const pageAuthors = summary.originalUrl ? await getModPageAuthors(summary.originalUrl) : [];
  const authors = [...new Set([summary.author, ...pageAuthors].map((name) => name.trim()).filter(Boolean))];
  // Bereinigtes Roh-HTML fuer die Detailseite (D-056). Die Plaintext-Variante
  // bleibt fuer Analyse, Kurzbeschreibung und Fallback.
  const { html: descriptionHtml, text } = compileContent(raw.text, "mod:" + raw.modid);
  const descriptionText = text.slice(0, MAX_DESCRIPTION_CHARS);
  if (!summary.summary && descriptionText) {
    summary.summary = descriptionText.slice(0, 280).trim();
  }
  const links: VintageModDetail["links"] = [];
  addSafeLink(links, "Projektseite", raw.homepageurl);
  addSafeLink(links, "Quellcode", raw.sourcecodeurl);
  addSafeLink(links, "Issue-Tracker", raw.issuetrackerurl);
  addSafeLink(links, "Wiki", raw.wikiurl);

  return ok({
    ...summary,
    authors,
    screenshotCount: raw.screenshots.length,
    screenshots: raw.screenshots.map((shot) => ({
      id: shot.fileid,
      url: safeLogoUrl(shot.mainfile ?? null),
      thumbnailUrl: safeLogoUrl(shot.thumbnailfilename ?? null),
      fileName: shot.filename ?? null,
      createdAt: shot.created ?? null,
    })),
    descriptionText,
    descriptionHtml,
    releases: [...raw.releases]
      .sort((a, b) => b.releaseid - a.releaseid)
      .map((release) => ({
        id: release.releaseid,
        version: release.modversion,
        compatibleVersions: release.tags,
        createdAt: release.created ?? null,
        fileUrl: safeReleaseFileUrl(release.mainfile ?? null, release.fileid ?? null),
        fileName: release.filename ?? null,
        changelog: release.changelog ?? null,
      })),
    links,
    originalDescriptionAvailable: descriptionHtml.length > 0 || descriptionText.length > 0,
  });
}
