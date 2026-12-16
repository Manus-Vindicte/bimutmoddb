/**
 * Read-only Adapter für die öffentliche Vintage-Story-Serverliste
 * (`masterserver.vintagestory.at/api/v1/servers/list`), kombiniert mit
 * erkannten Server-Projekten aus der ModDB (`proposeProjects`).
 *
 * Es werden ausschließlich öffentliche Servernamen, Spielerzahlen,
 * Spielversionen und installierte Mod-Identifier gelesen — niemals
 * IP-Adressen oder private Zugangsdaten.
 */
import { z } from "zod";
import { err, ok, type Result } from "@/contracts/common";
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import { proposeProjects } from "@/services/server-projects";

const MASTERSERVER_URL = "https://masterserver.vintagestory.at/api/v1/servers/list";
const REQUEST_TIMEOUT_MS = 6_000;
const CACHE_SECONDS = 300;
const STALE_SECONDS = 12 * 60 * 60;
const MAX_RESPONSE_BYTES = 5_000_000;
const MAX_DIRECTORY_ENTRIES = 150;

const MasterServerModSchema = z.object({
  id: z.string().trim().min(1),
  version: z.string().optional().default(""),
}).passthrough();

const MasterServerEntrySchema = z.object({
  serverName: z.string().optional().default(""),
  mods: z.array(MasterServerModSchema).optional().default([]),
  players: z.union([z.number(), z.string()]).optional().default(0),
  maxPlayers: z.union([z.number(), z.string()]).optional().default(0),
  gameVersion: z.string().optional().default(""),
}).passthrough();

const MasterServerResponseSchema = z.object({
  status: z.union([z.string(), z.number()]).optional(),
  data: z.array(MasterServerEntrySchema).optional().default([]),
}).passthrough();

export type VintagePublicServer = {
  name: string;
  players: number;
  maxPlayers: number;
  gameVersion: string;
  modIdentifiers: string[];
};

export type ServerDirectoryEntry = {
  slug: string;
  name: string;
  players: number;
  maxPlayers: number;
  gameVersion: string;
  modIds: number[];
  source: "live" | "moddb";
};

const GENERIC_SERVER_NAME = /^(?:vintage\s*story\s*server|my\s*server|dedicated\s*server|unnamed(?:\s*server)?|test\s*server|localhost|server)$/i;

let cacheEntry: { expiresAt: number; staleUntil: number; data: VintagePublicServer[] } | null = null;
let inFlightRequest: Promise<Result<VintagePublicServer[]>> | null = null;

export function resetVintageServersCacheForTests() {
  cacheEntry = null;
  inFlightRequest = null;
}

function toCount(raw: number | string): number {
  const n = typeof raw === "number" ? raw : Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function slugifyServer(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cleanServerName(raw: string): string {
  // Entferne evtl. eingebettete VS-Color-/Font-Tags und reduziere Whitespace.
  return raw
    .replace(/<\/?(?:font|strong|em|b|i|br)[^>]*>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function listVintagePublicServers(refresh = false): Promise<Result<VintagePublicServer[]>> {
  if (!refresh && cacheEntry && cacheEntry.expiresAt > Date.now()) {
    return ok(cacheEntry.data);
  }
  if (inFlightRequest) return inFlightRequest;

  const job = (async (): Promise<Result<VintagePublicServer[]>> => {
    try {
      const response = await fetch(MASTERSERVER_URL, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: "no-store",
      });
      if (!response.ok) {
        return staleOrEmpty(err("unavailable", `Masterserver antwortet mit HTTP ${response.status}.`));
      }
      const text = await response.text();
      if (new TextEncoder().encode(text).byteLength > MAX_RESPONSE_BYTES) {
        return staleOrEmpty(err("unavailable", "Serverliste überschreitet Größenlimit."));
      }
      const json = JSON.parse(text) as unknown;
      const parsed = MasterServerResponseSchema.safeParse(json);
      if (!parsed.success) {
        return staleOrEmpty(err("unknown", "Unerwartetes Format der Serverliste."));
      }

      const servers: VintagePublicServer[] = [];
      for (const entry of parsed.data.data) {
        const name = cleanServerName(entry.serverName);
        if (name.length < 3 || GENERIC_SERVER_NAME.test(name)) continue;
        const modIdentifiers = [...new Set(entry.mods.map((m) => m.id.trim().toLowerCase()).filter(Boolean))];
        servers.push({
          name,
          players: toCount(entry.players),
          maxPlayers: toCount(entry.maxPlayers),
          gameVersion: entry.gameVersion.trim(),
          modIdentifiers,
        });
      }

      cacheEntry = {
        expiresAt: Date.now() + CACHE_SECONDS * 1000,
        staleUntil: Date.now() + (CACHE_SECONDS + STALE_SECONDS) * 1000,
        data: servers,
      };
      return ok(servers);
    } catch {
      return staleOrEmpty(err("unavailable", "Die Vintage-Story-Serverliste ist derzeit nicht erreichbar."));
    }
  })();

  inFlightRequest = job;
  try {
    return await job;
  } finally {
    inFlightRequest = null;
  }
}

function staleOrEmpty(failure: Result<VintagePublicServer[]>): Result<VintagePublicServer[]> {
  if (cacheEntry && cacheEntry.staleUntil > Date.now()) {
    return ok(cacheEntry.data);
  }
  return failure;
}

/**
 * Verknüpft Live-Servernamen und ModDB-Servergruppen (`proposeProjects`) mit
 * den passenden Mod-IDs aus dem übergebenen Pool.
 */
export function buildServerDirectory(
  liveServers: VintagePublicServer[],
  modsPool: VintageModSummary[],
): ServerDirectoryEntry[] {
  const modIdsByIdentifier = new Map<string, number[]>();
  for (const mod of modsPool) {
    for (const rawId of mod.identifiers) {
      const id = rawId.trim().toLowerCase();
      if (!id) continue;
      const list = modIdsByIdentifier.get(id);
      if (list) list.push(mod.id);
      else modIdsByIdentifier.set(id, [mod.id]);
    }
  }

  const bySlug = new Map<string, ServerDirectoryEntry>();

  // 1. ModDB-Projektvorschläge (kuratiert aus Server-Tags & Titeln)
  for (const project of proposeProjects(modsPool)) {
    const slug = project.slug || slugifyServer(project.name);
    if (!slug) continue;
    bySlug.set(slug, {
      slug,
      name: project.name,
      players: 0,
      maxPlayers: 0,
      gameVersion: "",
      modIds: project.members.map((m) => m.mod.id),
      source: "moddb",
    });
  }

  // 2. Öffentliche Live-Server (installierte Mod-Identifier + Namensabgleich)
  for (const server of liveServers) {
    const slug = slugifyServer(server.name);
    if (!slug || slug.length < 3) continue;

    const matchedIds = new Set<number>();
    for (const ident of server.modIdentifiers) {
      const hits = modIdsByIdentifier.get(ident);
      if (hits) for (const modId of hits) matchedIds.add(modId);
    }

    if (matchedIds.size === 0 && server.players === 0) continue;

    const existing = bySlug.get(slug);
    if (existing) {
      const mergedIds = new Set([...existing.modIds, ...matchedIds]);
      existing.players = Math.max(existing.players, server.players);
      existing.maxPlayers = Math.max(existing.maxPlayers, server.maxPlayers);
      if (!existing.gameVersion && server.gameVersion) existing.gameVersion = server.gameVersion;
      existing.modIds = [...mergedIds];
      if (server.modIdentifiers.length > 0) existing.source = "live";
    } else if (matchedIds.size > 0) {
      bySlug.set(slug, {
        slug,
        name: server.name,
        players: server.players,
        maxPlayers: server.maxPlayers,
        gameVersion: server.gameVersion,
        modIds: [...matchedIds],
        source: "live",
      });
    }
  }

  return [...bySlug.values()]
    .filter((entry) => entry.modIds.length > 0)
    .sort((a, b) =>
      b.players - a.players ||
      b.modIds.length - a.modIds.length ||
      a.name.localeCompare(b.name, "de"),
    )
    .slice(0, MAX_DIRECTORY_ENTRIES);
}
