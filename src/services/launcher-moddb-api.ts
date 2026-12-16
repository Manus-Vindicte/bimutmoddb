/**
 * Read-only JSON API Adapter für den Bismut Launcher (moddb:list, moddb:search,
 * moddb:details, moddb:comments, moddb:versions).
 *
 * Quelle: Live-Vintage-ModDB-Proxy (ohne Demo-Fixtures), mit Validierung,
 * TTL-Caching, Rate-Limit-Schutz (429 + Retry-After) sowie strikt absoluten
 * HTTPS-Medien- und Download-URLs ohne interne Serverpfade oder Secrets.
 */
import { NextResponse } from "next/server";
import { err, ok, type ApiError, type Result } from "@/contracts/common";
import type { VintageComment, VintageModSummary } from "@/contracts/vintage-moddb";
import { compileContent } from "@/services/content-engine";
import { sanitizeDescriptionHtml } from "@/services/html-description";
import {
  getVintageModRaw,
  listVintageComments,
  listVintageGameVersions,
  listVintageModTags,
  listVintageMods,
  safeReleaseFileUrl,
  searchVintageMods,
  type VintageModSort,
} from "@/services/vintage-moddb";

export const ALLOWED_LAUNCHER_CDN_HOSTS = [
  "moddbcdn.vintagestory.at",
  "mods.vintagestory.at",
] as const;

export const LAUNCHER_ORDER_BYS = [
  "trendingpoints",
  "downloads",
  "follows",
  "comments",
  "lastreleased",
  "asset.created",
] as const;

export type LauncherOrderBy = (typeof LAUNCHER_ORDER_BYS)[number];
export type LauncherOrderDirection = "asc" | "desc";

export interface LauncherModSummary {
  modid: number;
  id: number;
  assetid: number;
  name: string;
  author: string;
  authorname: string;
  summary: string;
  modidstrs: string[];
  version: string | null;
  latestVersion: string | null;
  gameversions: string[];
  supportedVersions: string[];
  lastreleased: string | null;
  updatedAt: string | null;
  created: string | null;
  lastmodified: string | null;
  logo: string | null;
  tags: string[];
  downloads: number;
  follows: number;
  comments: number;
  trendingpoints: number;
  side: string;
  type: string;
  urlalias: string | null;
  originalUrl: string | null;
  contentKind: "mod" | "modpack" | "theme" | "other";
  formatId: "vs-mod" | "vs-modpack-manifest";
}

export interface LauncherModsResponse {
  mods: LauncherModSummary[];
  total: number;
  count: number;
  page: number;
  pageSize: number;
}

export interface LauncherModRelease {
  releaseid: number;
  id: number;
  modversion: string;
  version: string;
  tags: string[];
  gameversions: string[];
  created: string | null;
  mainfile: string | null;
  filename: string | null;
  fileid: number | null;
  downloads: number;
  modidstr: string | null;
  changelog: string | null;
  sha256: string | null;
}

export interface LauncherModScreenshot {
  fileid: number;
  id: number;
  mainfile: string | null;
  url: string | null;
  filename: string | null;
  thumbnailfilename: string | null;
  thumbnailUrl: string | null;
  created: string | null;
}

export interface LauncherModDetail extends LauncherModSummary {
  authors: string[];
  text: string;
  description: string;
  releases: LauncherModRelease[];
  screenshots: LauncherModScreenshot[];
  dependencies: unknown[];
  homepageurl: string | null;
  sourcecodeurl: string | null;
  issuetrackerurl: string | null;
  wikiurl: string | null;
}

const VALID_SIDES = new Set(["all", "player", "client", "server", "both", "universal", "installable"]);
const VALID_TYPES = new Set(["mod", "modpack", "theme", "other"]);

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 180;
const rateBuckets = new Map<string, { resetAt: number; count: number }>();

export function resetLauncherRateLimitForTests() {
  rateBuckets.clear();
}

function clientKey(request: Request, routeKey: string): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return `${routeKey}:${forwarded || realIp || "local"}`;
}

export function checkLauncherRateLimit(request: Request, routeKey: string): Result<void> {
  const now = Date.now();
  const key = clientKey(request, routeKey);
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { resetAt: now + RATE_WINDOW_MS, count: 1 });
    while (rateBuckets.size > 1000) {
      const oldest = rateBuckets.keys().next().value;
      if (oldest === undefined) break;
      rateBuckets.delete(oldest);
    }
    return ok(undefined);
  }
  if (existing.count >= RATE_MAX_REQUESTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return err("rate_limited", "Zu viele Anfragen an die ModDB-API.", { retryAfterSeconds });
  }
  existing.count += 1;
  return ok(undefined);
}

function safeCdnHttpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    return (ALLOWED_LAUNCHER_CDN_HOSTS as readonly string[]).includes(url.hostname.toLowerCase())
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function safeExternalHttpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function classifyContentKind(kind: string, tags: string[]): "mod" | "modpack" | "theme" | "other" {
  const normalizedTags = new Set(tags.map((t) => t.trim().toLowerCase()));
  if (normalizedTags.has("modpack")) return "modpack";
  const normalized = kind.trim().toLowerCase();
  if (normalized === "theme") return "theme";
  if (normalized === "other" || normalized === "tool") return "other";
  return "mod";
}

function serializeLauncherSummary(mod: VintageModSummary): LauncherModSummary {
  const contentKind = classifyContentKind(mod.kind, mod.tags);
  return {
    modid: mod.id,
    id: mod.id,
    assetid: mod.assetId,
    name: mod.name,
    author: mod.author,
    authorname: mod.author,
    summary: mod.summary,
    modidstrs: mod.identifiers,
    version: null,
    latestVersion: null,
    gameversions: [],
    supportedVersions: [],
    lastreleased: mod.lastReleased,
    updatedAt: mod.lastReleased,
    created: null,
    lastmodified: null,
    logo: safeCdnHttpsUrl(mod.logoUrl),
    tags: mod.tags,
    downloads: mod.downloads,
    follows: mod.follows,
    comments: mod.commentCount,
    trendingpoints: mod.trendingPoints,
    side: mod.side,
    type: mod.kind,
    urlalias: mod.alias,
    originalUrl: mod.originalUrl,
    contentKind,
    formatId: contentKind === "modpack" ? "vs-modpack-manifest" : "vs-mod",
  };
}

function parseTimestamp(value: string | null): number {
  if (!value) return 0;
  const parsed = Date.parse(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function parseIntegerParam(raw: string | null, fallback: number, min: number, max: number, name: string): Result<number> {
  if (raw === null || raw.trim() === "") return ok(fallback);
  if (!/^-?\d+$/.test(raw.trim())) {
    return err("validation", `Parameter '${name}' muss eine ganze Zahl sein.`);
  }
  const value = Number.parseInt(raw.trim(), 10);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    return err("validation", `Parameter '${name}' muss zwischen ${min} und ${max} liegen.`);
  }
  return ok(value);
}

function sortMods(mods: VintageModSummary[], orderby: LauncherOrderBy, direction: LauncherOrderDirection): VintageModSummary[] {
  const factor = direction === "asc" ? 1 : -1;
  return [...mods].sort((a, b) => {
    let cmp = 0;
    switch (orderby) {
      case "downloads":
        cmp = a.downloads - b.downloads;
        break;
      case "follows":
        cmp = a.follows - b.follows;
        break;
      case "comments":
        cmp = a.commentCount - b.commentCount;
        break;
      case "lastreleased":
        cmp = parseTimestamp(a.lastReleased) - parseTimestamp(b.lastReleased);
        break;
      case "asset.created":
        cmp = (a.assetId - b.assetId) || (a.id - b.id);
        break;
      case "trendingpoints":
      default:
        cmp = a.trendingPoints - b.trendingPoints;
        break;
    }
    if (cmp !== 0) return cmp * factor;
    return (b.downloads - a.downloads) || (a.id - b.id);
  });
}

function matchesTextLocally(mod: VintageModSummary, query: string): boolean {
  const q = query.toLocaleLowerCase("en-US");
  return (
    mod.name.toLocaleLowerCase("en-US").includes(q)
    || mod.summary.toLocaleLowerCase("en-US").includes(q)
    || mod.author.toLocaleLowerCase("en-US").includes(q)
    || mod.identifiers.some((id) => id.toLocaleLowerCase("en-US").includes(q))
    || mod.tags.some((tag) => tag.toLocaleLowerCase("en-US").includes(q))
  );
}

export async function queryLauncherMods(searchParams: URLSearchParams): Promise<Result<LauncherModsResponse>> {
  const pageResult = parseIntegerParam(searchParams.get("page"), 1, 1, 10_000, "page");
  if (!pageResult.ok) return pageResult;
  const pageSizeResult = parseIntegerParam(searchParams.get("pageSize"), 24, 1, 100, "pageSize");
  if (!pageSizeResult.ok) return pageSizeResult;

  const rawOrderBy = (searchParams.get("orderby") ?? "trendingpoints").trim();
  if (!(LAUNCHER_ORDER_BYS as readonly string[]).includes(rawOrderBy)) {
    return err("validation", `Ungültiger Parameter 'orderby': ${rawOrderBy}.`);
  }
  const orderby = rawOrderBy as LauncherOrderBy;

  const rawDirection = (searchParams.get("orderdirection") ?? "desc").trim().toLowerCase();
  if (rawDirection !== "asc" && rawDirection !== "desc") {
    return err("validation", `Ungültiger Parameter 'orderdirection': ${rawDirection}.`);
  }
  const orderdirection = rawDirection as LauncherOrderDirection;

  const rawText = (searchParams.get("text") ?? "").trim().replace(/\s+/g, " ");
  if (rawText.length > 100) {
    return err("validation", "Suchbegriff 'text' darf höchstens 100 Zeichen lang sein.");
  }

  const rawSide = searchParams.get("side")?.trim().toLowerCase() ?? "";
  if (rawSide && !VALID_SIDES.has(rawSide)) {
    return err("validation", `Ungültiger Parameter 'side': ${rawSide}.`);
  }

  const rawType = searchParams.get("type")?.trim().toLowerCase() ?? "";
  if (rawType && !VALID_TYPES.has(rawType)) {
    return err("validation", `Ungültiger Parameter 'type': ${rawType}.`);
  }

  const rawGameVersion = searchParams.get("gameversion")?.trim() ?? "";
  if (rawGameVersion.length > 64) {
    return err("validation", "Parameter 'gameversion' ist ungültig.");
  }

  let gameVersionTagId: number | undefined;
  if (rawGameVersion) {
    if (/^-?\d+$/.test(rawGameVersion)) {
      gameVersionTagId = Number.parseInt(rawGameVersion, 10);
    } else {
      const versions = await listVintageGameVersions();
      if (!versions.ok) return versions;
      const found = versions.data.find((v) => v.name.toLowerCase() === rawGameVersion.toLowerCase());
      if (!found) {
        return ok({
          mods: [],
          total: 0,
          count: 0,
          page: pageResult.data,
          pageSize: pageSizeResult.data,
        });
      }
      gameVersionTagId = found.id;
    }
  }

  const rawTagIds = [
    ...searchParams.getAll("tagids[]"),
    ...searchParams.getAll("tagids"),
  ]
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim())
    .filter(Boolean);

  const rawTags = searchParams.getAll("tags")
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  if (rawTagIds.length > 0) {
    for (const entry of rawTagIds) {
      if (!/^\d+$/.test(entry)) {
        return err("validation", `Ungültige Tag-ID '${entry}'.`);
      }
    }
    const tagsResult = await listVintageModTags();
    if (!tagsResult.ok) return tagsResult;
    const byId = new Map(tagsResult.data.map((t) => [t.tagid, t.name.toLowerCase()]));
    for (const idStr of rawTagIds) {
      const resolved = byId.get(Number.parseInt(idStr, 10));
      if (!resolved) {
        return ok({
          mods: [],
          total: 0,
          count: 0,
          page: pageResult.data,
          pageSize: pageSizeResult.data,
        });
      }
      rawTags.push(resolved);
    }
  }

  const upstreamSort: VintageModSort =
    orderby === "downloads"
      ? "downloads"
      : orderby === "lastreleased"
        ? "lastreleased"
        : "trendingpoints";

  let listResult: Result<VintageModSummary[]>;
  if (rawText.length >= 2) {
    listResult = await searchVintageMods(rawText, upstreamSort, "all", { gameVersionTagId });
  } else {
    listResult = await listVintageMods(upstreamSort, "all", { gameVersionTagId });
    if (listResult.ok && rawText.length === 1) {
      listResult = ok(listResult.data.filter((mod) => matchesTextLocally(mod, rawText)));
    }
  }
  if (!listResult.ok) return listResult;

  let filtered = listResult.data;

  if (rawSide && rawSide !== "all") {
    filtered = filtered.filter((mod) => {
      const side = mod.side.trim().toLowerCase();
      if (rawSide === "player") return side === "client" || side === "both" || side === "universal";
      if (rawSide === "installable") return side === "server" || side === "both" || side === "universal";
      if (rawSide === "both" || rawSide === "universal") return side === "both" || side === "universal";
      return side === rawSide;
    });
  }

  if (rawType) {
    filtered = filtered.filter((mod) => classifyContentKind(mod.kind, mod.tags) === rawType);
  }

  if (rawTags.length > 0) {
    const required = new Set(rawTags);
    filtered = filtered.filter((mod) => {
      const modTags = new Set(mod.tags.map((t) => t.toLowerCase()));
      for (const req of required) {
        if (!modTags.has(req)) return false;
      }
      return true;
    });
  }

  const sorted = sortMods(filtered, orderby, orderdirection);
  const total = sorted.length;
  const page = pageResult.data;
  const pageSize = pageSizeResult.data;
  const start = (page - 1) * pageSize;
  const mods = sorted.slice(start, start + pageSize).map(serializeLauncherSummary);

  return ok({ mods, total, count: total, page, pageSize });
}

export async function getLauncherModDetail(rawId: string): Promise<Result<{ mod: LauncherModDetail }>> {
  if (!/^\d+$/.test(rawId)) {
    return err("validation", "Ungültige Mod-ID.");
  }
  const id = Number.parseInt(rawId, 10);
  if (!Number.isSafeInteger(id) || id < 1) {
    return err("validation", "Die Mod-ID muss eine positive Zahl sein.");
  }

  const rawResult = await getVintageModRaw(id);
  if (!rawResult.ok) return rawResult;

  const { raw, summary, authors } = rawResult.data;
  const baseSummary = serializeLauncherSummary(summary);
  const releases: LauncherModRelease[] = [...raw.releases]
    .sort((a, b) => b.releaseid - a.releaseid)
    .map((release) => {
      const record = release as Record<string, unknown>;
      const fileid = typeof release.fileid === "number"
        ? release.fileid
        : typeof record.fileid === "number"
          ? record.fileid
          : null;
      return {
        releaseid: release.releaseid,
        id: release.releaseid,
        modversion: release.modversion,
        version: release.modversion,
        tags: release.tags,
        gameversions: release.tags,
        created: release.created ?? null,
        mainfile: safeReleaseFileUrl(release.mainfile ?? null, fileid),
        filename: release.filename ?? null,
        fileid,
        downloads: typeof record.downloads === "number" ? record.downloads : 0,
        modidstr: typeof record.modidstr === "string" ? record.modidstr : null,
        changelog: release.changelog ? sanitizeDescriptionHtml(release.changelog, { proxyMedia: false }) : null,
        sha256: null,
      };
    });

  const latestRelease = releases[0];
  const gameversions = [...new Set(releases.flatMap((r) => r.tags))];
  const screenshots: LauncherModScreenshot[] = raw.screenshots.map((shot) => {
    const mainfile = safeCdnHttpsUrl(shot.mainfile ?? null);
    const thumbnail = safeCdnHttpsUrl(shot.thumbnailfilename ?? null);
    return {
      fileid: shot.fileid,
      id: shot.fileid,
      mainfile,
      url: mainfile,
      filename: shot.filename ?? null,
      thumbnailfilename: thumbnail,
      thumbnailUrl: thumbnail,
      created: shot.created ?? null,
    };
  });

  const externalHtml = sanitizeDescriptionHtml(raw.text, { proxyMedia: false });
  const plainDescription = compileContent(raw.text, `launcher-mod:${raw.modid}`).text.slice(0, 12_000);
  const summaryText = baseSummary.summary || plainDescription.slice(0, 280).trim();

  const detail: LauncherModDetail = {
    ...baseSummary,
    summary: summaryText,
    version: latestRelease?.modversion ?? null,
    latestVersion: latestRelease?.modversion ?? null,
    gameversions,
    supportedVersions: gameversions,
    created: raw.created ?? null,
    lastmodified: raw.lastmodified ?? null,
    authors,
    text: externalHtml,
    description: plainDescription,
    releases,
    screenshots,
    dependencies: Array.isArray(raw.dependencies) ? raw.dependencies : [],
    homepageurl: safeExternalHttpsUrl(raw.homepageurl),
    sourcecodeurl: safeExternalHttpsUrl(raw.sourcecodeurl),
    issuetrackerurl: safeExternalHttpsUrl(raw.issuetrackerurl),
    wikiurl: safeExternalHttpsUrl(raw.wikiurl),
  };

  return ok({ mod: detail });
}

export async function getLauncherGameVersions(): Promise<Result<{ gameversions: { tagid: number; id: number; name: string }[] }>> {
  const result = await listVintageGameVersions();
  if (!result.ok) return result;
  return ok({
    gameversions: result.data.map((version) => ({
      tagid: version.id,
      id: version.id,
      name: version.name,
    })),
  });
}

export async function getLauncherComments(rawAssetId: string): Promise<Result<{ comments: VintageComment[] }>> {
  if (!/^\d+$/.test(rawAssetId)) {
    return err("validation", "Ungültige Asset-ID.");
  }
  const assetId = Number.parseInt(rawAssetId, 10);
  const result = await listVintageComments(assetId);
  if (!result.ok) return result;
  return ok({ comments: result.data });
}

export function launcherErrorResponse(error: ApiError): NextResponse {
  if (error.code === "rate_limited") {
    const retryAfter = String(error.retryAfterSeconds ?? 60);
    return NextResponse.json(
      { error: error.message },
      { status: 429, headers: { "Retry-After": retryAfter, "Cache-Control": "no-store" } },
    );
  }
  const status = error.code === "validation"
    ? 400
    : error.code === "not_found"
      ? 404
      : 503;
  return NextResponse.json({ error: error.message }, { status, headers: { "Cache-Control": "no-store" } });
}

export function launcherSuccessResponse<T>(data: T, cacheControl = "public, max-age=120"): NextResponse {
  return NextResponse.json(data, { status: 200, headers: { "Cache-Control": cacheControl } });
}
