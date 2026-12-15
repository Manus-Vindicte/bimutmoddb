import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Download, LayoutGrid, List, Rows3, Search, Sparkles, TrendingUp, Trophy } from "lucide-react";
import {
  catalogSelection,
  partitionCatalog,
  serverSelection,
  listVintageModpacks,
  listVintageMods,
  searchVintageModpacks,
  searchVintageMods,
  type VintageModSort,
  type CatalogScope,
} from "@/services/vintage-moddb";
import { groupModsByPlayerRequirement, groupModsByServerRequirement } from "@/services/mod-quality";
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import { Card, SectionHeading, cx } from "@/ui/primitives";
import { categoryKeys, parseCategory, serverCategories } from "@/services/server-categories";
import { ServerProjects } from "@/ui/domain/server-projects";
import { LiveModCard } from "@/ui/domain/live-mod-card";

const SORTS: { value: VintageModSort; label: string }[] = [
  { value: "trendingpoints", label: "Gerade im Trend" },
  { value: "downloads", label: "Meiste Downloads" },
  { value: "lastreleased", label: "Neueste Releases" },
];
const PAGE_SIZE = 12;

export type LiveQuery = { category?: string; q?: string; sort?: string; page?: string; side?: string; filter?: string; view?: string };
type Option = [label: string, value: string, scope: CatalogScope, hint: string];
const globalOptions: Option[] = [
  ["Alle", "all", "all", "Alle Mods"],
  ["Client", "client", "client", "Nur auf dem Client"],
  ["Universal", "universal", "universal", "Server und Client"],
];
const projectOptions: Option[] = [...globalOptions, ["Server", "server", "server", "Nur auf dem Server"]];
const destinations = [
  ["mods", "/mods", "Mods"],
  ["server", "/server-mods", "Server-Mods"],
  ["projects", "/server-projects", "Server-Projekte"],
] as const;

export async function LiveModCatalog({
  basePath = "/",
  title = "ModDB-Katalog",
  mode = "mods",
  showHeading = true,
  query,
}: {
  basePath?: string;
  title?: string;
  mode?: "mods" | "modpacks" | "server" | "projects";
  showHeading?: boolean;
  query: LiveQuery;
}) {
  const isModpackCatalog = mode === "modpacks";
  const search = (query.q ?? "").trim();
  const sort = SORTS.some((option) => option.value === query.sort)
    ? query.sort as VintageModSort
    : "trendingpoints";
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  // Ansicht: 4 Karten (Standard), 8 Karten oder Liste.
  const view = query.view === "8" ? "8" : query.view === "list" ? "list" : "4";
  const server = mode === "server" || mode === "projects";
  const options = mode === "projects" ? projectOptions : globalOptions;
  // Nur die Server-Projekte filtern nach Seite; Mods/Server/Modpacks zeigen
  // immer den Gesamtbestand (Owner: Bereichs-Pills in /mods komplett weg, D-090).
  const sideScope = mode === "projects" ? options.find(option => option[1] === query.side)?.[2] ?? "all" : "all";

  // Preserve searches from older links while moving each listing to one destination.
  if (mode === "mods" && (query.side === "server" || query.side === "installable")) {
    redirect(makeHref("/server-mods", query, { side: undefined, page: undefined }));
  }
  if (mode === "server" && (query.filter === "specific" || query.category === "content")) {
    redirect(makeHref("/server-projects", query, { filter: undefined, category: query.category === "content" ? undefined : query.category }));
  }
  const result = isModpackCatalog
    ? await (search ? searchVintageModpacks(search, sort) : listVintageModpacks(sort))
    : await (search ? searchVintageMods(search, sort, "all") : listVintageMods(sort, "all"));
  const category = server && query.category !== "content" ? parseCategory(query.category) : undefined;
  const pools = result.ok && !isModpackCatalog ? partitionCatalog(result.data) : null;
  const facets = server && pools ? serverSelection(pools[mode], sideScope, category) : null;
  const selection = facets ?? (pools ? catalogSelection(pools.mods, sideScope) : null);
  const counts = selection?.counts;

  return (
    <div>
      {showHeading && (
        <SectionHeading
          eyebrow={isModpackCatalog ? "Vintage ModDB · Tag „Modpack“" : "Vintage Story"}
          title={title}
        />
      )}

      {isModpackCatalog && (
        <Card className="mb-gap-card flex flex-wrap items-center justify-between gap-row-md border-accent/30 p-pad-sm">
          <p className="text-fluid-xs text-ink-secondary">Projekte mit dem Tag „Modpack“</p>
          <Link href="/modpacks" className="shrink-0 text-fluid-xs font-semibold text-accent hover:underline">Zu Bismut-Modpacks</Link>
        </Card>
      )}

      {mode === "projects" && pools && !search && !category && sideScope === "all" && page === 1 && (
        <ServerProjects mods={pools.projects} />
      )}
      {mode === "projects" && <h2 id="einzelmods" className="mb-row-md scroll-mt-24 text-fluid-lg font-bold">Einzelmods</h2>}

      {/* Filter-Sidebar erst ab 2xl (D-076): Bei 1536 bleibt der Container
          mit Sidebar 1248 px – die Spaltenzahl faellt nie durch die Sidebar. */}
      <div className="grid grid-cols-1 items-start gap-gap-card 2xl:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]">
        <aside aria-label="Filter und Suche">
          {/* Gestapelte Filterleiste kompakt (Befund 1143×640): ab 880 px
              zweispaltiges Innenlayout statt voller Breite je Gruppe (D-078). */}
          <Card className="mod-tools grid content-start gap-row-md p-pad-md min-[880px]:max-[1535px]:flex min-[880px]:max-[1535px]:flex-wrap min-[880px]:max-[1535px]:items-center 2xl:grid-cols-1 2xl:sticky 2xl:top-row-lg">
            <form action={basePath} method="get" className="flex items-center gap-2 min-w-0 min-[880px]:max-w-2xl min-[880px]:max-[1535px]:flex-1">
              <label htmlFor="live-mod-search" className="sr-only">{isModpackCatalog ? "Modpacks durchsuchen" : "Mods durchsuchen"}</label>
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
                <input id="live-mod-search" name="q" type="search" minLength={2} maxLength={100} defaultValue={search}
                  placeholder={isModpackCatalog ? "Modpacks suchen …" : "Mods suchen …"} className="w-full rounded-lg border border-border-strong bg-surface-raised py-2.5 pl-10 pr-3 text-fluid-sm outline-none focus:border-accent" />
                <input type="hidden" name="sort" value={sort} />
                {sideScope !== "all" && <input type="hidden" name="side" value={sideScope} />}
                {category && <input type="hidden" name="category" value={category} />}
                {view !== "4" && <input type="hidden" name="view" value={view} />}
              </div>
              <button type="submit" aria-label="Suchen" title="Suchen" className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-ink hover:brightness-105"><Search className="size-4" aria-hidden /></button>
            </form>

            {pools && search && (
              <nav aria-label="Suchbereiche" className="flex flex-wrap gap-2 text-fluid-xs min-[880px]:col-span-2 min-[880px]:max-[1535px]:basis-full 2xl:col-span-1">
                {destinations.map(([key, path, label]) => (
                  <Link key={key} href={makeHref(path, { q: search, sort, view }, {})}
                    className={key === mode ? "font-bold text-accent" : "text-ink-secondary hover:underline"}
                    aria-current={key === mode ? "page" : undefined}>{label} · {pools[key].length.toLocaleString("de-DE")}</Link>
                ))}
              </nav>
            )}
            {mode === "projects" && (
              <div role="group" aria-labelledby="filter-side-label" className="border-t border-border pt-row-md min-[880px]:max-[1535px]:border-t-0 min-[880px]:max-[1535px]:pt-0 min-[880px]:col-span-2 min-[880px]:flex min-[880px]:flex-wrap min-[880px]:items-center min-[880px]:gap-x-3 min-[880px]:gap-y-1.5 2xl:col-span-1 2xl:block">
                <p id="filter-side-label" className="mb-1.5 shrink-0 text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted min-[880px]:mb-0 min-[880px]:sr-only 2xl:not-sr-only 2xl:mb-1.5">Bereich</p>
                <div className={cx("grid gap-1.5 min-[880px]:flex min-[880px]:flex-wrap 2xl:grid", mode === "projects" ? "grid-cols-2 2xl:grid-cols-2" : "grid-cols-3 2xl:grid-cols-1")}>
                  {options.map(([label, value, scope, hint]) => {
                    const active = sideScope === scope;
                    const count = counts?.[scope];
                    return (
                      <Link key={value} href={makeHref(basePath, query, { side: value, page: undefined })}
                        aria-current={active ? "page" : undefined}
                        title={count === undefined ? hint : `${hint} · ${count.toLocaleString("de-DE")} Einträge`}
                        className={cx("inline-flex flex-col items-center justify-center gap-0.5 rounded-full border px-2 py-1.5 text-fluid-2xs font-semibold transition-colors min-[880px]:shrink-0 min-[880px]:flex-row min-[880px]:gap-1.5 2xl:flex-col 2xl:gap-0.5", active ? "border-transparent bg-accent text-accent-ink" : "border-border-strong text-ink-secondary hover:bg-surface-raised")}>
                        <span className="min-[880px]:whitespace-nowrap 2xl:whitespace-normal">{label}</span>
                        <span className={cx("tabular-nums font-normal", active ? "text-accent-ink/80" : "text-ink-muted")}>
                          {count === undefined ? "–" : count.toLocaleString("de-DE")}
                        </span>
                      </Link>
                    );
                  })}
                </div>

              </div>
            )}

            {facets && (
              <details className="min-w-0 border-t border-border pt-row-md min-[880px]:max-[1535px]:border-t-0 min-[880px]:max-[1535px]:pt-0 min-[880px]:col-span-2 min-[880px]:max-[1535px]:basis-full 2xl:col-span-1">
                <summary className="cursor-pointer text-fluid-sm font-semibold text-accent">
                  {category ? serverCategories[category] : "Kategorien"} · {facets.items.length.toLocaleString("de-DE")}
                </summary>
                <nav aria-label="Server-Kategorien" className="mt-row-sm flex flex-wrap gap-2">
                  {[undefined, ...categoryKeys.filter(key => key !== "content")].map(key => (
                    <Link key={key ?? "all"} href={makeHref(basePath, query, { category: key, page: undefined })}
                      prefetch={false} aria-current={key === category ? "page" : undefined}
                      className={cx("inline-flex min-w-0 items-center gap-2 rounded-full border px-3 py-2 text-fluid-xs",
                        key === category ? "border-accent bg-accent-soft text-accent" : "border-border hover:bg-surface-raised")}>
                      {key ? serverCategories[key] : "Alle"}
                      <span className="tabular-nums">{(key ? facets.categoryCounts.get(key) ?? 0 : facets.total).toLocaleString("de-DE")}</span>
                    </Link>
                  ))}
                </nav>
              </details>
            )}

            <div role="group" aria-labelledby="filter-sort-label" className="border-t border-border pt-row-md min-[880px]:max-[1535px]:border-t-0 min-[880px]:max-[1535px]:pt-0 min-[880px]:flex min-[880px]:flex-wrap min-[880px]:items-center min-[880px]:gap-x-3 2xl:block">
              <p id="filter-sort-label" className="mb-1.5 shrink-0 text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted min-[880px]:mb-0 min-[880px]:sr-only 2xl:not-sr-only 2xl:mb-1.5">Sortierung</p>
              <div className="grid grid-cols-3 gap-1.5 min-[880px]:flex min-[880px]:flex-wrap 2xl:grid">
                {SORTS.map((option) => {
                  const Icon = option.value === "trendingpoints" ? TrendingUp : option.value === "downloads" ? Download : Sparkles;
                  const short = option.value === "trendingpoints" ? "Trend" : option.value === "downloads" ? "Downloads" : "Neu";
                  return (
                    <Link key={option.value} href={makeHref(basePath, query, { sort: option.value, page: undefined })}
                      aria-current={sort === option.value ? "page" : undefined}
                      aria-label={option.label}
                      title={option.label}
                      className={cx("inline-flex min-h-9 items-center justify-center rounded-full border px-2.5 py-1.5 text-fluid-2xs transition-colors min-[880px]:shrink-0", sort === option.value ? "border-transparent bg-accent text-accent-ink" : "border-border-strong text-ink-secondary hover:bg-surface-raised")}>
                      <Icon className="size-4" aria-hidden />
                      <span className="sr-only">{short}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center min-[880px]:col-start-2 min-[880px]:row-start-1 min-[880px]:justify-end 2xl:col-auto 2xl:row-auto 2xl:justify-start">

              {isModpackCatalog ? (
                <Link href="/modpacks" className="inline-flex items-center gap-1 text-fluid-xs font-semibold text-accent hover:underline">
                  Bismut-Modpacks ansehen <ArrowUpRight aria-hidden className="size-4" />
                </Link>
              ) : (
                <Link href="/player-choice" aria-label="Player Choice" title="Player Choice" className="inline-flex items-center rounded-full p-2 text-accent transition-colors hover:bg-accent-soft">
                  <Trophy className="size-4" aria-hidden />
                </Link>
              )}
            </div>

            <div role="group" aria-labelledby="filter-view-label" className="border-t border-border pt-row-md min-[880px]:max-[1535px]:border-t-0 min-[880px]:max-[1535px]:pt-0 min-[880px]:order-4 min-[880px]:flex min-[880px]:flex-wrap min-[880px]:items-center min-[880px]:gap-x-3 2xl:block 2xl:order-none">
              <p id="filter-view-label" className="mb-1.5 shrink-0 text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted min-[880px]:mb-0 min-[880px]:sr-only 2xl:not-sr-only 2xl:mb-1.5">Ansicht</p>
              <div className="inline-flex w-full rounded-md border border-border-strong p-0.5 min-[880px]:w-auto 2xl:w-full">
                {([["4", "Raster", LayoutGrid, "Rasteransicht"], ["8", "Kompakt", Rows3, "Kompakte Ansicht"], ["list", "Liste", List, "Listenansicht"]] as const).map(([value, label, Icon, fullLabel]) => (
                  <Link key={value} href={makeHref(basePath, query, { view: value === "4" ? undefined : value, page: undefined })}
                    aria-current={view === value ? "page" : undefined}
                    aria-label={fullLabel}
                    title={label}
                    className={cx("flex flex-1 items-center justify-center rounded px-2.5 py-1.5 text-fluid-2xs transition-colors min-[880px]:flex-none 2xl:flex-1", view === value ? "bg-accent text-accent-ink" : "text-ink-secondary hover:text-ink")}>
                    <Icon className="size-4" aria-hidden />
                    <span className="sr-only">{label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </Card>
        </aside>

        <div className="min-w-0">
          {!result.ok ? (
            <Card className="border-warning/40 p-pad-md">
              <h2 className="text-fluid-lg font-semibold">{isModpackCatalog ? "Live-Modpacks gerade nicht erreichbar" : "Live-Mods gerade nicht erreichbar"}</h2>
              <p className="mt-row-sm text-fluid-sm text-ink-secondary">{result.error.message}</p>

              <a href="https://mods.vintagestory.at/mods" target="_blank" rel="noreferrer" className="mt-row-md inline-flex items-center gap-1 text-fluid-sm font-semibold text-accent hover:underline">Offizielle ModDB öffnen <ArrowUpRight className="size-4" aria-hidden /></a>
            </Card>
          ) : (selection?.items ?? result.data).length === 0 ? (
            <Card className="p-pad-md">
              <h2 className="text-fluid-lg font-semibold">Keine Live-Treffer</h2>
              <p className="mt-row-sm text-fluid-sm text-ink-secondary">
                {search
                  ? `Für „${search}“ wurden keine ${isModpackCatalog ? "Modpack-Einträge" : sideScope === "server" ? "Server-only-Mods" : sideScope === "installable" ? "für Server installierbaren Mods" : "Mods"} gefunden.`
                  : sideScope === "server"
                    ? "Keine Server-only-Mods im Live-Bestand."
                    : sideScope === "installable"
                      ? "Keine für Server installierbaren Mods im Live-Bestand."
                      : "Es wurden keine Mods gefunden."}
              </p>
            </Card>
          ) : (
            <LiveResults mods={selection?.items ?? result.data} search={search} basePath={basePath} query={query} page={page} isModpackCatalog={isModpackCatalog} sideScope={sideScope} view={view} />
          )}
        </div>
      </div>
    </div>
  );
}

function LiveResults({ mods, search, basePath, query, page, isModpackCatalog, sideScope, view }: {
  mods: VintageModSummary[];
  search: string;
  basePath: string;
  query: LiveQuery;
  page: number;
  isModpackCatalog: boolean;
  sideScope: CatalogScope;
  view: "4" | "8" | "list";
}) {
  const pages = Math.max(1, Math.ceil(mods.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const visible = mods.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  // Raster mit Container-Stufen statt auto-fill (D-075, siehe globals.css).
  const gridClass = view === "list"
    ? "grid grid-cols-1 gap-gap-card"
    : view === "8"
      ? "catalog-grid catalog-grid-8"
      : "catalog-grid catalog-grid-4";
  const resultsLabel = search
    ? `Treffer für „${search}“`
    : isModpackCatalog
      ? "Echte Modpacks entdecken"
      : "Mods entdecken";

  // Server-Ansichten gruppieren pro Server-Anforderung (D-073, Owner
  // 2026-12-15): Server-only zuerst, dann Universal, dann ohne Angabe.
  // Der Spieler-Katalog (Alle) gruppiert analog in Client-only und
  // Universal (D-089, Owner). Gruppiert wird die aktuelle Seite; die
  // Seitennummerierung bleibt stabil.
  const serverGrouped = !isModpackCatalog && (basePath === "/server-mods" || basePath === "/server-projects" || sideScope === "server" || sideScope === "installable");
  const playerGrouped = !isModpackCatalog && !serverGrouped && sideScope === "all";
  const grouped = serverGrouped || playerGrouped;
  const groups = serverGrouped
    ? groupModsByServerRequirement(visible)
    : playerGrouped
      ? groupModsByPlayerRequirement(visible)
      : [];

  return (
    <section aria-label={resultsLabel} className={view === "list" ? undefined : "catalog-scope"}>
      {grouped ? (
        <div className="flex flex-col gap-section">
          {groups.map((group, index) => (
            <section key={group.key} aria-labelledby={`${serverGrouped ? "server" : "player"}-group-${group.key}`}>
              <div className="mb-gap-card flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 id={`${serverGrouped ? "server" : "player"}-group-${group.key}`} className="display-title text-fluid-lg font-bold leading-[var(--lh-tight)]">{group.label}</h3>
                <span className="text-fluid-xs tabular-nums text-ink-muted">{group.mods.length.toLocaleString("de-DE")}</span>
                {index === 0 && serverGrouped && <Link href="/collections" className="ml-auto text-fluid-xs font-semibold text-accent hover:underline">Kollektionen ↗</Link>}
              </div>
              <ul className={gridClass}>
                {group.mods.map((mod) => <LiveModCard serverContext={basePath === "/server-mods" || basePath === "/server-projects"} activeCategory={query.category === "content" ? undefined : parseCategory(query.category)} key={mod.id} mod={mod} variant={view === "list" ? "row" : view === "8" ? "compact" : "default"} />)}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <ul className={gridClass}>
          {visible.map((mod) => <LiveModCard key={mod.id} mod={mod} variant={view === "list" ? "row" : view === "8" ? "compact" : "default"} />)}
        </ul>
      )}

      {pages > 1 && (
        <nav className="mt-gap-card flex flex-wrap items-center justify-center gap-row-md" aria-label="Live-Mod-Seiten">
          {safePage > 1 && <Link className="rounded-lg border border-border px-3 py-2 text-fluid-sm hover:bg-surface-raised" href={makeHref(basePath, query, { page: "1" })}>Erste</Link>}
          {safePage > 1 && <Link className="rounded-lg border border-border px-3 py-2 text-fluid-sm hover:bg-surface-raised" href={makeHref(basePath, query, { page: String(safePage - 1) })}>Zurück</Link>}
          <span className="text-fluid-xs text-ink-muted">Seite {safePage} von {pages} · {mods.length.toLocaleString("de-DE")} Ergebnisse</span>
          {safePage < pages && <Link className="rounded-lg border border-border px-3 py-2 text-fluid-sm hover:bg-surface-raised" href={makeHref(basePath, query, { page: String(safePage + 1) })}>Weiter</Link>}
          {safePage < pages && <Link className="rounded-lg border border-border px-3 py-2 text-fluid-sm hover:bg-surface-raised" href={makeHref(basePath, query, { page: String(pages) })}>Letzte</Link>}
        </nav>
      )}
    </section>
  );
}

function makeHref(basePath: string, query: LiveQuery, patch: LiveQuery) {
  const values = { ...query, ...patch };
  const params = new URLSearchParams();
  if (values.q) params.set("q", values.q);
  if (values.sort) params.set("sort", values.sort);
  if (values.page && values.page !== "1") params.set("page", values.page);
  if (basePath === "/server-mods" || basePath === "/server-projects") {
    const category = parseCategory(values.category);
    if (category && category !== "content") params.set("category", category);
  }
  if (basePath !== "/server-mods" && values.side && projectOptions.some(option => option[1] === values.side)) {
    params.set("side", values.side);
  }
  if (values.view === "8" || values.view === "list") params.set("view", values.view);
  const search = params.toString();
  return search ? `${basePath}?${search}` : basePath;
}
