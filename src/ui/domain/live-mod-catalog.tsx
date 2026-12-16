import Link from "next/link";
import {
  listVintageGameVersions,
  listVintageModpacks,
  listVintageMods,
  partitionCatalog,
  searchVintageModpacks,
  type VintageModSort,
} from "@/services/vintage-moddb";
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import {
  buildServerDirectory,
  listVintagePublicServers,
  type ServerDirectoryEntry,
} from "@/services/vintage-servers";
import { Card, SectionHeading } from "@/ui/primitives";
import { parseCategory } from "@/services/server-categories";
import { ServerProjects } from "@/ui/domain/server-projects";
import {
  LauncherModBrowser,
  type LauncherMode,
  type LauncherSide,
  type LauncherSort,
  type LauncherView,
} from "@/ui/domain/launcher-mod-browser";
import { getServerLocale, translate } from "@/i18n/translate";

const API_SORTS = new Set<VintageModSort>(["trendingpoints", "downloads", "lastreleased"]);
const ALL_SORTS = new Set<LauncherSort>(["trendingpoints", "downloads", "lastreleased", "follows", "comments", "name"]);
const ALL_SIDES = new Set<LauncherSide>(["all", "client", "universal", "server", "installable", "discover", "specific", "player"]);

export type LiveQuery = {
  category?: string;
  q?: string;
  sort?: string;
  page?: string;
  perPage?: string;
  side?: string;
  filter?: string;
  view?: string;
  gv?: string;
  tags?: string;
  server?: string;
  fresh?: string;
};

function parsePerPage(raw?: string): 12 | 24 | 48 | 96 {
  const parsed = Number.parseInt(raw ?? "", 10);
  return parsed === 12 || parsed === 48 || parsed === 96 ? parsed : 24;
}

export async function LiveModCatalog({
  basePath = "/",
  title = "ModDB-Katalog",
  mode = "mods",
  showHeading = true,
  query,
}: {
  basePath?: string;
  title?: string;
  mode?: LauncherMode;
  showHeading?: boolean;
  query: LiveQuery;
}) {
  const locale = await getServerLocale();
  const isModpackCatalog = mode === "modpacks";
  const search = (query.q ?? "").trim();

  const sort: LauncherSort = query.sort && ALL_SORTS.has(query.sort as LauncherSort)
    ? (query.sort as LauncherSort)
    : "trendingpoints";
  const apiSort: VintageModSort = API_SORTS.has(sort as VintageModSort)
    ? (sort as VintageModSort)
    : "trendingpoints";

  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const perPage = parsePerPage(query.perPage);
  const view: LauncherView = query.view === "8" ? "8" : query.view === "list" ? "list" : "4";
  const side: LauncherSide = query.side && ALL_SIDES.has(query.side as LauncherSide)
    ? (query.side as LauncherSide)
    : "all";

  const server = mode === "server" || mode === "projects";
  const category = server && query.category !== "content" ? parseCategory(query.category) : undefined;
  const tags = (query.tags ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  const gvRaw = (query.gv ?? "").trim();
  const parsedGvId = gvRaw && /^-?\d+$/.test(gvRaw) ? Number.parseInt(gvRaw, 10) : undefined;
  const serverSlug = server ? (query.server ?? "").trim().toLowerCase() : "";
  const refresh = Boolean(query.fresh);

  const listOptions = {
    ...(parsedGvId !== undefined && Number.isSafeInteger(parsedGvId) ? { gameVersionTagId: parsedGvId } : {}),
    refresh,
  };

  const [result, versionsResult, serversResult] = await Promise.all([
    isModpackCatalog
      ? (search ? searchVintageModpacks(search, apiSort, listOptions) : listVintageModpacks(apiSort, listOptions))
      : listVintageMods(apiSort, "all", listOptions),
    listVintageGameVersions(refresh),
    server ? listVintagePublicServers(refresh) : Promise.resolve(null),
  ]);

  const gameVersions = versionsResult.ok ? versionsResult.data : [];

  let scopedMods: VintageModSummary[] = [];
  let pools: ReturnType<typeof partitionCatalog> | null = null;
  let serverDirectory: ServerDirectoryEntry[] = [];
  if (result.ok) {
    if (isModpackCatalog) {
      scopedMods = result.data;
    } else {
      pools = partitionCatalog(result.data);
      if (server) {
        const publicServers = serversResult && serversResult.ok ? serversResult.data : [];
        serverDirectory = buildServerDirectory(publicServers, result.data);
      }
      const selectedServer = serverSlug
        ? serverDirectory.find((entry) => entry.slug === serverSlug)
        : undefined;
      if (selectedServer) {
        const allowedIds = new Set(selectedServer.modIds);
        scopedMods = result.data.filter((mod) => allowedIds.has(mod.id));
      } else {
        // /mods zeigt standardmaessig Spieler-Mods; sobald ein Server-/Alle-Filter
        // aktiv ist, bleibt auch der Gesamtbestand durchsuchbar (wie Launcher).
        scopedMods = side === "server" || side === "installable" || side === "discover" || side === "specific"
          ? result.data
          : pools[mode];
      }
    }
  }

  const areaCounts = pools
    ? { mods: pools.mods.length, server: pools.server.length, projects: pools.projects.length }
    : null;

  return (
    <div>
      {showHeading ? (
        <SectionHeading
          as="h1"
          eyebrow={isModpackCatalog ? "Vintage ModDB · Tag „Modpack“" : "Vintage Story"}
          title={title}
        />
      ) : mode === "mods" ? (
        <h1 className="sr-only">{title}</h1>
      ) : null}

      {isModpackCatalog && (
        <Card className="mb-gap-card flex flex-wrap items-center justify-between gap-row-md border-accent/30 p-pad-sm">
          <p className="text-fluid-xs text-ink-secondary">Projekte mit dem Tag „Modpack“</p>
          <Link href="/modpacks" className="shrink-0 text-fluid-xs font-semibold text-accent hover:underline">Zu Bismut-Modpacks</Link>
        </Card>
      )}

      {mode === "projects" && pools && !search && !category && side === "all" && page === 1 && !gvRaw && !serverSlug && (
        <ServerProjects mods={pools.projects} />
      )}
      {mode === "projects" && (
        <h2 id="einzelmods" className="mb-row-md scroll-mt-24 text-fluid-lg font-bold">
          {translate(locale, "catalog.singleMods")}
        </h2>
      )}

      <LauncherModBrowser
        mods={scopedMods}
        gameVersions={gameVersions}
        serverDirectory={serverDirectory}
        mode={mode}
        basePath={basePath}
        isModpackCatalog={isModpackCatalog}
        initialQuery={{
          q: search,
          sort,
          page,
          perPage,
          side,
          view,
          gv: parsedGvId !== undefined ? String(parsedGvId) : "",
          category,
          tags,
          server: serverSlug,
        }}
        locale={locale}
        areaCounts={areaCounts}
        fetchError={!result.ok ? result.error.message : undefined}
      />
    </div>
  );
}
