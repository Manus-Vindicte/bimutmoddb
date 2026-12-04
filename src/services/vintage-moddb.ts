import { err, ok, type Result } from "@/contracts/common";
import {
  VintageModDetailResponseSchema,
  VintageModListResponseSchema,
  type VintageModDetail,
  type VintageModSummary,
} from "@/contracts/vintage-moddb";

const API_BASE = "https://mods.vintagestory.at/api";
const OFFICIAL_BASE = "https://mods.vintagestory.at";
const REQUEST_TIMEOUT_MS = 8_000;
const CACHE_SECONDS = 300;
const MAX_RESPONSE_BYTES = 2_000_000;
const MAX_DESCRIPTION_CHARS = 12_000;
const MAX_SEARCH_LENGTH = 100;
const MAX_RESULTS = 40;

function officialModUrl(alias: string | null, id: number): string {
  const safeAlias = alias && /^[a-zA-Z0-9._-]+$/.test(alias) ? alias : String(id);
  return `${OFFICIAL_BASE}/show/mod/${encodeURIComponent(safeAlias)}`;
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
    logoUrl: raw.logo ?? null,
    downloads: raw.downloads,
    follows: raw.follows,
    trendingPoints: raw.trendingpoints,
    commentCount: raw.comments,
    tags: raw.tags,
    lastReleased: raw.lastreleased ?? null,
    originalUrl: officialModUrl(raw.urlalias ?? null, raw.modid),
  };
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

/** Entfernt Upstream-Markup und liefert nur begrenzten, escaped React-Text. */
function htmlToPlainText(html: string): string {
  const text = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<\/(?:p|div|li|ul|ol|h[1-6]|blockquote|tr)\s*>/gi, "\n")
    .replace(/<(?:br|hr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&#(x[\da-f]+|\d+);?/gi, (_entity, code: string) => {
      const point = code[0]?.toLowerCase() === "x"
        ? Number.parseInt(code.slice(1), 16)
        : Number.parseInt(code, 10);
      return Number.isInteger(point) && point >= 0 && point <= 0x10ffff
        ? String.fromCodePoint(point)
        : "";
    })
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\u00a0/g, " ")
    .replace(/[\t\f\v ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text.slice(0, MAX_DESCRIPTION_CHARS);
}

async function getJson(url: string): Promise<Result<unknown>> {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "force-cache",
      next: { revalidate: CACHE_SECONDS },
    });

    if (!response.ok) {
      return err(response.status === 404 ? "not_found" : "unavailable", `Vintage ModDB antwortet mit HTTP ${response.status}.`);
    }
    const announcedLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(announcedLength) && announcedLength > MAX_RESPONSE_BYTES) {
      return err("unavailable", "Die Vintage ModDB-Antwort überschreitet das Größenlimit.");
    }
    const body = await response.text();
    if (new TextEncoder().encode(body).byteLength > MAX_RESPONSE_BYTES) {
      return err("unavailable", "Die Vintage ModDB-Antwort überschreitet das Größenlimit.");
    }
    try {
      return ok(JSON.parse(body) as unknown);
    } catch {
      return err("unknown", "Die Vintage ModDB lieferte kein gültiges JSON.");
    }
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "TimeoutError";
    return err("unavailable", isTimeout
      ? "Die Vintage ModDB hat innerhalb von 8 Sekunden nicht geantwortet."
      : "Die Vintage ModDB ist gerade nicht erreichbar.");
  }
}

/** Live-Suche über den offiziellen, öffentlichen V1-GET-Endpunkt. */
export async function searchVintageMods(query: string): Promise<Result<VintageModSummary[]>> {
  const normalizedQuery = query.trim().replace(/\s+/g, " ");
  if (normalizedQuery.length < 2 || normalizedQuery.length > MAX_SEARCH_LENGTH) {
    return err("validation", "Gib mindestens 2 und höchstens 100 Zeichen für die Suche ein.");
  }

  const url = new URL(`${API_BASE}/mods`);
  url.searchParams.set("text", normalizedQuery);
  url.searchParams.set("orderby", "trendingpoints");
  url.searchParams.set("orderdirection", "desc");
  const response = await getJson(url.toString());
  if (!response.ok) return response;

  const parsed = VintageModListResponseSchema.safeParse(response.data);
  if (!parsed.success) return err("unknown", "Die ModDB-Antwort entspricht nicht dem erwarteten Listenformat.");
  if (String(parsed.data.statuscode) !== "200") {
    return err("unavailable", `Die Vintage ModDB meldet Status ${parsed.data.statuscode}.`);
  }

  return ok(parsed.data.mods.slice(0, MAX_RESULTS).map(normalizeSummary));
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
  const descriptionText = htmlToPlainText(raw.text);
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
    descriptionText,
    releases: [...raw.releases]
      .sort((a, b) => b.releaseid - a.releaseid)
      .slice(0, 8)
      .map((release) => ({
        id: release.releaseid,
        version: release.modversion,
        compatibleVersions: release.tags,
        createdAt: release.created ?? null,
      })),
    links,
    originalDescriptionAvailable: descriptionText.length > 0,
  });
}
