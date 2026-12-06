/**
 * Git-Preflight für Quellcode-Links (D-038): Ein schneller, read-only Blick auf
 * das öffentliche Repository statt eines Klons. Beschränkt auf GitHub, GitLab
 * und Codeberg über deren öffentliche APIs, mit Timeout, Größenlimit und
 * kurzem Prozess-Cache. Die Analyse selbst bleibt rein (mod-quality.ts); diese
 * Datei liefert ihr nur das Ergebnis.
 */
import { err, ok, type Result } from "@/contracts/common";

export type GitHost = "github" | "gitlab" | "codeberg";
export type GitActivityState = "active" | "quiet" | "inactive" | "archived" | "unreachable";

export interface GitRepoRef {
  host: GitHost;
  /** owner/repo (GitHub/Codeberg) bzw. Gruppe/Untergruppe/Repo (GitLab). */
  repo: string;
}

export interface GitPreflightResult {
  host: GitHost;
  repo: string;
  state: GitActivityState;
  /** Letzte öffentliche Aktivität (Push/Update) als ISO-Zeitpunkt. */
  lastActivity: string | null;
  stars: number | null;
  archived: boolean;
}

const ALLOWED_HOSTS: Record<string, GitHost> = {
  "github.com": "github",
  "gitlab.com": "gitlab",
  "codeberg.org": "codeberg",
};
const REQUEST_TIMEOUT_MS = 6_000;
const MAX_RESPONSE_BYTES = 300_000;
const CACHE_SECONDS = 300;
export const ACTIVE_DAYS = 90;
export const QUIET_DAYS = 365;

const cache = new Map<string, { expiresAt: number; data: GitPreflightResult }>();

/** Erkennt nur öffentliche Repo-URLs der drei erlaubten Hoster. */
export function parseGitRepoUrl(raw: string | null | undefined): GitRepoRef | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    const host = ALLOWED_HOSTS[hostname];
    if (!host) return null;
    const parts = url.pathname.split("/").filter(Boolean).map((part) => decodeURIComponent(part));
    if (parts.length < 2) return null;
    const last = parts.length - 1;
    parts[last] = parts[last].replace(/\.git$/i, "");
    if (!parts[last]) return null;
    // GitHub/Codeberg: owner/repo. GitLab erlaubt verschachtelte Gruppen.
    const repo = host === "gitlab" ? parts.join("/") : `${parts[0]}/${parts[1]}`;
    return { host, repo };
  } catch {
    return null;
  }
}

/** Aktivitätsstufe aus dem letzten öffentlichen Lebenszeichen. */
export function activityState(lastActivity: string | null, archived: boolean, now: Date = new Date()): GitActivityState {
  if (archived) return "archived";
  if (!lastActivity) return "inactive";
  const time = Date.parse(lastActivity);
  if (Number.isNaN(time)) return "inactive";
  const days = (now.getTime() - time) / 86_400_000;
  if (days <= ACTIVE_DAYS) return "active";
  if (days <= QUIET_DAYS) return "quiet";
  return "inactive";
}

function apiUrl({ host, repo }: GitRepoRef): string {
  if (host === "github") return `https://api.github.com/repos/${repo}`;
  if (host === "gitlab") return `https://gitlab.com/api/v4/projects/${encodeURIComponent(repo)}`;
  return `https://codeberg.org/api/v1/repos/${repo}`;
}

interface ApiPayload {
  lastActivity?: unknown;
  stars?: unknown;
  archived?: unknown;
}

function readPayload(host: GitHost, payload: Record<string, unknown>): ApiPayload {
  if (host === "github") {
    return { lastActivity: payload.pushed_at ?? payload.updated_at, stars: payload.stargazers_count, archived: payload.archived };
  }
  if (host === "gitlab") {
    return { lastActivity: payload.last_activity_at ?? payload.updated_at, stars: payload.star_count, archived: payload.archived };
  }
  return { lastActivity: payload.updated_at, stars: payload.stars_count, archived: payload.archived };
}

/**
 * Fragt das öffentliche Repo ab. Netzwerkfehler sind ein Ergebnis
 * ("unreachable"), keine Ausnahme; nur Nicht-Git-Links sind ein Fehler.
 */
export async function gitPreflight(
  rawUrl: string | null | undefined,
  fetchImpl: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<Result<GitPreflightResult>> {
  const ref = parseGitRepoUrl(rawUrl);
  if (!ref) return err("validation", "Kein unterstützter Git-Repository-Link (GitHub, GitLab oder Codeberg).");

  const url = apiUrl(ref);
  const cached = cache.get(url);
  if (cached && cached.expiresAt > Date.now()) return ok(cached.data);

  const unreachable: GitPreflightResult = {
    host: ref.host, repo: ref.repo, state: "unreachable", lastActivity: null, stars: null, archived: false,
  };

  try {
    const response = await fetchImpl(url, {
      headers: { Accept: "application/json", "User-Agent": "Bismut-ModDB-Preflight" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) return ok(unreachable);
    const body = await response.text();
    if (new TextEncoder().encode(body).byteLength > MAX_RESPONSE_BYTES) return ok(unreachable);

    const payload = JSON.parse(body) as Record<string, unknown>;
    const fields = readPayload(ref.host, payload);
    const lastActivity = typeof fields.lastActivity === "string" ? fields.lastActivity : null;
    const archived = fields.archived === true;
    const result: GitPreflightResult = {
      host: ref.host,
      repo: ref.repo,
      state: activityState(lastActivity, archived, now),
      lastActivity,
      stars: typeof fields.stars === "number" ? fields.stars : null,
      archived,
    };
    cache.set(url, { expiresAt: Date.now() + CACHE_SECONDS * 1000, data: result });
    while (cache.size > 200) {
      const oldest = cache.keys().next().value;
      if (oldest === undefined) break;
      cache.delete(oldest);
    }
    return ok(result);
  } catch {
    return ok(unreachable);
  }
}
