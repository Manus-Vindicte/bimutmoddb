import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import {
  getVintageSideCounts,
  listVintageModpacks,
  listVintageMods,
  searchVintageModpacks,
  searchVintageMods,
  type VintageModSort,
  type VintageSideScope,
} from "@/services/vintage-moddb";
import { groupModsByServerRequirement } from "@/services/mod-quality";
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import { Card, SectionHeading, cx } from "@/ui/primitives";
import { LiveModCard } from "@/ui/domain/live-mod-card";

const SORTS: { value: VintageModSort; label: string }[] = [
  { value: "trendingpoints", label: "Gerade im Trend" },
  { value: "downloads", label: "Meiste Downloads" },
  { value: "lastreleased", label: "Neueste Releases" },
];
const PAGE_SIZE = 12;

export async function LiveModCatalog({
  basePath = "/",
  title = "ModDB-Katalog",
  mode = "mods",
  showHeading = true,
  query,
}: {
  basePath?: string;
  title?: string;
  mode?: "mods" | "modpacks";
  showHeading?: boolean;
  query: { q?: string; sort?: string; page?: string; side?: string; view?: string };
}) {
  const isModpackCatalog = mode === "modpacks";
  const search = (query.q ?? "").trim();
  const sort = SORTS.some((option) => option.value === query.sort)
    ? query.sort as VintageModSort
    : "trendingpoints";
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  // Ansicht: 4 Karten (Standard), 8 Karten oder Liste.
  const view = query.view === "8" ? "8" : query.view === "list" ? "list" : "4";
  // Scope kommt ausschliesslich aus dem offiziellen ModDB-`side`-Feld (D-055).
  // "player" = Client-only + Universal (bisher „Mods“), "server" = Server-only,
  // "installable" = Server + Universal, "all" = wirklich alle Einträge.
  const sideScope: VintageSideScope = query.side === "all"
    ? "all"
    : query.side === "server"
      ? "server"
      : query.side === "installable"
        ? "installable"
        : "player";
  // Liste und Scope-Zahlen parallel laden; der Pool-Abruf wird intern geteilt
  // (in-flight-Dedupe), es entsteht kein zweiter Request.
  const [result, countResult] = await Promise.all([
    isModpackCatalog
      ? (search.length > 0 ? searchVintageModpacks(search, sort) : listVintageModpacks(sort))
      : (search.length > 0 ? searchVintageMods(search, sort, sideScope) : listVintageMods(sort, sideScope)),
    isModpackCatalog ? Promise.resolve(null) : getVintageSideCounts(sort),
  ]);
  const counts = countResult && countResult.ok ? countResult.data : null;

  return (
    <div>
      {showHeading && (
        <SectionHeading
          eyebrow={isModpackCatalog ? "Vintage ModDB · Tag „Modpack“" : "Vintage Story · echte Live-Mods"}
          title={title}
          sub={isModpackCatalog
            ? "Offizielle Vintage-ModDB-Projekte, die den Tag „Modpack“ tragen. Diese Einträge sind keine Bismut-Packmanifeste."
            : "Mod-Namen, Autoren, Logos und Kennzahlen kommen direkt aus der offiziellen Vintage Story ModDB. Die Liste wird fünf Minuten zwischengespeichert."}
        />
      )}

      {isModpackCatalog && (
        <Card className="mb-gap-card flex flex-wrap items-center justify-between gap-row-md border-accent/30 p-pad-sm">
          <p className="text-fluid-xs text-ink-secondary">Diese externe Tag-Liste ist eine Referenz. Bismut-Modpacks werden separat mit Versionen, Abhängigkeiten und Manifesten kuratiert.</p>
          <Link href="/modpacks" className="shrink-0 text-fluid-xs font-semibold text-accent hover:underline">Zu Bismut-Modpacks</Link>
        </Card>
      )}

      {/* Filter-Sidebar erst ab 2xl (D-076): Bei 1536 bleibt der Container
          mit Sidebar 1248 px – die Spaltenzahl faellt nie durch die Sidebar. */}
      <div className="grid items-start gap-gap-card 2xl:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]">
        <aside aria-label="Filter und Suche">
          {/* Gestapelte Filterleiste kompakt (Befund 1143×640): ab 880 px
              zweispaltiges Innenlayout statt voller Breite je Gruppe (D-078). */}
          <Card className="grid content-start gap-row-md p-pad-md min-[880px]:grid-cols-2 2xl:grid-cols-1 2xl:sticky 2xl:top-row-lg">
            <form action={basePath} method="get" className="flex items-center gap-2 min-[880px]:col-span-2 min-[880px]:max-w-2xl 2xl:col-span-1">
              <label htmlFor="live-mod-search" className="sr-only">{isModpackCatalog ? "Modpacks durchsuchen" : "Mods durchsuchen"}</label>
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
                <input id="live-mod-search" name="q" type="search" minLength={2} maxLength={100} defaultValue={search}
                  placeholder={isModpackCatalog ? "Modpacks suchen …" : "Mods suchen …"} className="w-full rounded-lg border border-border-strong bg-surface-raised py-2.5 pl-10 pr-3 text-fluid-sm outline-none focus:border-accent" />
                <input type="hidden" name="sort" value={sort} />
                {sideScope !== "player" && <input type="hidden" name="side" value={sideScope} />}
              </div>
              <button type="submit" className="shrink-0 rounded-lg bg-accent px-3 py-2.5 text-fluid-2xs font-semibold text-accent-ink hover:brightness-105">Suchen</button>
            </form>

            {!isModpackCatalog && (
              <div role="group" aria-labelledby="filter-side-label" className="border-t border-border pt-row-md min-[880px]:col-span-2 min-[880px]:flex min-[880px]:flex-wrap min-[880px]:items-center min-[880px]:gap-x-3 min-[880px]:gap-y-1.5 2xl:col-span-1 2xl:block">
                <p id="filter-side-label" className="mb-1.5 shrink-0 text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted min-[880px]:mb-0 min-[880px]:sr-only 2xl:not-sr-only 2xl:mb-1.5">Bereich</p>
                <div className="grid grid-cols-2 gap-1.5 min-[880px]:flex-1 min-[880px]:grid-cols-4 2xl:grid-cols-2">
                  {([
                    ["Alle", "all", "Alle Mods aus der Live-ModDB"],
                    ["Client & Universal", "player", "Client-only und Universal, ohne Server-only"],
                    ["Nur Server", "server", "Nur Einträge mit dem offiziellen Feld side=\"server\""],
                    ["Für Server", "installable", "Server-only und Universal – auf einem Server installierbar"],
                  ] as const).map(([label, value, hint]) => {
                    const active = sideScope === value;
                    const count = counts?.[value];
                    return (
                      <Link key={value} href={makeHref(basePath, query, { side: value, page: undefined })}
                        aria-current={active ? "page" : undefined}
                        title={count === undefined ? hint : `${hint} · ${count.toLocaleString("de-DE")} Einträge`}
                        className={cx("inline-flex flex-col items-center justify-center gap-0.5 rounded-full border px-2 py-1.5 text-fluid-2xs font-semibold transition-colors min-[880px]:flex-row min-[880px]:gap-1.5 2xl:flex-col 2xl:gap-0.5", active ? "border-transparent bg-accent text-accent-ink" : "border-border-strong text-ink-secondary hover:bg-surface-raised")}>
                        <span className="min-[880px]:whitespace-nowrap 2xl:whitespace-normal">{label}</span>
                        <span className={cx("tabular-nums font-normal", active ? "text-accent-ink/80" : "text-ink-muted")}>
                          {count === undefined ? "–" : count.toLocaleString("de-DE")}
                        </span>
                      </Link>
                    );
                  })}
                </div>
                <p className="mt-row-sm text-fluid-2xs leading-relaxed text-ink-muted min-[880px]:mt-0 min-[880px]:basis-full min-[880px]:hidden 2xl:block">
                  Gezählt wird ausschließlich das offizielle ModDB-Feld <code className="font-mono">side</code> – keine Textdeutung.
                </p>
              </div>
            )}

            <div role="group" aria-labelledby="filter-sort-label" className="border-t border-border pt-row-md min-[880px]:flex min-[880px]:flex-wrap min-[880px]:items-center min-[880px]:gap-x-3 2xl:block">
              <p id="filter-sort-label" className="mb-1.5 shrink-0 text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted min-[880px]:mb-0 min-[880px]:sr-only 2xl:not-sr-only 2xl:mb-1.5">Sortierung</p>
              <div className="grid grid-cols-3 gap-1.5 min-[880px]:flex-1">
                {SORTS.map((option) => (
                  <Link key={option.value} href={makeHref(basePath, query, { sort: option.value, page: undefined })}
                    aria-current={sort === option.value ? "page" : undefined}
                    title={option.label}
                    className={cx("inline-flex justify-center rounded-full border px-2 py-1.5 text-fluid-2xs transition-colors", sort === option.value ? "border-transparent bg-accent text-accent-ink" : "border-border-strong text-ink-secondary hover:bg-surface-raised")}>
                    {option.value === "trendingpoints" ? "Trend" : option.value === "downloads" ? "Downloads" : "Neu"}
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-row-sm min-[880px]:col-span-2 min-[880px]:order-5 min-[880px]:flex-row min-[880px]:flex-wrap min-[880px]:items-baseline min-[880px]:gap-x-3 2xl:col-span-1 2xl:order-none 2xl:flex-col">
              <p className="text-fluid-xs text-ink-muted min-[880px]:hidden 2xl:block">{isModpackCatalog ? "Vintage ModDB · offizieller Modpack-Tag · read-only" : "Offizieller Read-only-Katalog · keine erfundenen Community-Wertungen"}</p>
              <Link href={isModpackCatalog ? "/modpacks" : "/player-choice"} className="text-fluid-xs text-ink-muted underline-offset-2 hover:text-accent hover:underline">
                {isModpackCatalog ? "Bismut-Modpacks ansehen" : "Player Choice ansehen"}
              </Link>
            </div>

            <div role="group" aria-labelledby="filter-view-label" className="border-t border-border pt-row-md min-[880px]:order-4 min-[880px]:flex min-[880px]:flex-wrap min-[880px]:items-center min-[880px]:gap-x-3 2xl:block 2xl:order-none">
              <p id="filter-view-label" className="mb-1.5 shrink-0 text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted min-[880px]:mb-0 min-[880px]:sr-only 2xl:not-sr-only 2xl:mb-1.5">Ansicht</p>
              <div className="inline-flex w-full rounded-md border border-border-strong p-0.5 min-[880px]:flex-1">
                {([["4", "4er"], ["8", "Kompakt"], ["list", "Liste"]] as const).map(([value, label]) => (
                  <Link key={value} href={makeHref(basePath, query, { view: value === "4" ? undefined : value, page: undefined })}
                    aria-current={view === value ? "page" : undefined}
                    className={cx("flex-1 rounded py-1 text-center text-fluid-2xs transition-colors", view === value ? "bg-accent text-accent-ink" : "text-ink-secondary hover:text-ink")}>
                    {label}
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
              <p className="mt-row-sm text-fluid-xs text-ink-muted">{isModpackCatalog ? "Es werden keine Bismut-Demo-Packs als Vintage-ModDB-Einträge ausgegeben." : "Wir zeigen hier absichtlich keine Demo-Projekte als echte Mods an."}</p>
              <a href="https://mods.vintagestory.at/mods" target="_blank" rel="noreferrer" className="mt-row-md inline-flex items-center gap-1 text-fluid-sm font-semibold text-accent hover:underline">Offizielle ModDB öffnen <ArrowUpRight className="size-4" aria-hidden /></a>
            </Card>
          ) : result.data.length === 0 ? (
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
            <LiveResults mods={result.data} search={search} basePath={basePath} query={query} page={page} isModpackCatalog={isModpackCatalog} sideScope={sideScope} view={view} />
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
  query: { q?: string; sort?: string; page?: string; side?: string; view?: string };
  page: number;
  isModpackCatalog: boolean;
  sideScope: VintageSideScope;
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
      : sideScope === "all"
        ? "Alle echten Mods entdecken"
        : sideScope === "server"
          ? "Echte Server-only-Mods entdecken"
          : sideScope === "installable"
            ? "Für Server installierbare Mods entdecken"
            : "Client- und Universal-Mods entdecken";

  // Server-Ansichten gruppieren pro Server-Anforderung (D-073, Owner
  // 2026-12-15): Server-only zuerst, dann Universal, dann ohne Angabe.
  // Gruppiert wird die aktuelle Seite; die Seitennummerierung bleibt stabil.
  const grouped = !isModpackCatalog && (sideScope === "server" || sideScope === "installable");
  const groups = grouped ? groupModsByServerRequirement(visible) : [];

  return (
    <section aria-label={resultsLabel} className={view === "list" ? undefined : "catalog-scope"}>
      {grouped && (
        <Card className="mb-gap-card flex flex-wrap items-center justify-between gap-row-md border-accent/30 p-pad-sm">
          <div className="min-w-0">
            <h2 className="text-fluid-sm font-semibold">Server-Mods als Kollektion führen</h2>
            <p className="mt-row-sm text-fluid-xs text-ink-secondary">
              Die Mods sind nach Server-Anforderung gruppiert (offizielles <code className="font-mono">side</code>-Feld).
              Passende Kollektionen bündeln Server-Stacks für den nächsten Start.
            </p>
          </div>
          <Link href="/collections" className="shrink-0 rounded-full border border-accent/50 px-pad-sm py-row-sm text-fluid-xs font-semibold text-accent hover:bg-accent-soft">Kollektionen ansehen</Link>
        </Card>
      )}
      {grouped ? (
        <div className="flex flex-col gap-section">
          {groups.map((group) => (
            <section key={group.key} aria-labelledby={`server-group-${group.key}`}>
              <div className="mb-gap-card flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 id={`server-group-${group.key}`} className="display-title text-fluid-lg font-bold leading-[var(--lh-tight)]">{group.label}</h3>
                <span className="text-fluid-xs tabular-nums text-ink-muted">{group.mods.length.toLocaleString("de-DE")} auf dieser Seite</span>
                <p className="w-full text-fluid-xs text-ink-secondary">{group.hint}</p>
              </div>
              <ul className={gridClass}>
                {group.mods.map((mod) => <LiveModCard key={mod.id} mod={mod} variant={view === "list" ? "row" : "default"} />)}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <ul className={gridClass}>
          {visible.map((mod) => <LiveModCard key={mod.id} mod={mod} variant={view === "list" ? "row" : "default"} />)}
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

function makeHref(basePath: string, query: { q?: string; sort?: string; page?: string; side?: string; view?: string }, patch: { q?: string; sort?: string; page?: string | undefined; side?: string | undefined; view?: string | undefined }) {
  const values = { ...query, ...patch };
  const params = new URLSearchParams();
  if (values.q) params.set("q", values.q);
  if (values.sort) params.set("sort", values.sort);
  if (values.page && values.page !== "1") params.set("page", values.page);
  if (values.side === "all" || values.side === "server" || values.side === "installable") params.set("side", values.side);
  if (values.view === "8" || values.view === "list") params.set("view", values.view);
  const search = params.toString();
  return search ? `${basePath}?${search}` : basePath;
}

