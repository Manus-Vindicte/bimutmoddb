/**
 * Katalog-Engine (PT Wave 2.1): Filter, Include/Exclude, Sortierung,
 * Grid/List, Pagination — alles über teilbare URL-Parameter, server-rendered.
 * Motion-Fluid Portfolio Layer (D-015).
 */
import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { facetCounts, listCatalog } from "@/services/catalog";
import {
  FIXTURE_CATEGORIES, FIXTURE_GAME_VERSIONS, FIXTURE_LOADERS, FIXTURE_TAGS,
} from "@/fixtures/registry";
import type { ProjectKind, SortKey } from "@/contracts/project";
import { Badge, buttonClass, Card, EmptyState, Pagination, cx } from "@/ui/primitives";
import { FluidAurora, FluidReveal } from "@/ui/motion";
import { ProjectCard } from "@/ui/domain/project-card";
import { CatalogFilterLink } from "@/ui/domain/catalog-filter-link";
import { WeightingPopover } from "@/ui/domain/weighting-popover";
import { LayoutGrid, List, SearchX } from "lucide-react";

export interface CatalogQuery {
  q?: string;
  category?: string; // kommagetrennte Slugs
  tag?: string;
  loader?: string;
  gv?: string;
  include?: string; // Taxonomy-Slugs
  exclude?: string;
  sort?: string;
  page?: string;
  view?: string;
  source?: string;
}

const SORTS: { key: SortKey; label: string }[] = [
  { key: "popularity", label: "Beliebtheit (50/50)" },
  { key: "downloads", label: "Downloads" },
  { key: "reviews", label: "Reviews" },
  { key: "recent", label: "Neu" },
  { key: "updated", label: "Aktualisiert" },
  { key: "alphabetical", label: "A–Z" },
];

function parseList(v?: string): string[] {
  return v ? v.split(",").filter(Boolean) : [];
}

function slugsToIds(v?: string): string[] {
  const slugs = parseList(v);
  const all = [...FIXTURE_CATEGORIES, ...FIXTURE_TAGS];
  return slugs.map((s) => all.find((t) => t.slug === s)?.id ?? s);
}

export function buildHref(basePath: string, query: CatalogQuery, patch: Partial<CatalogQuery>): string {
  const merged: CatalogQuery = { ...query, ...patch };
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v) sp.set(k, v);
  }
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function toggleIn(list: string[], slug: string): string {
  return list.includes(slug) ? list.filter((x) => x !== slug).join(",") : [...list, slug].join(",");
}

export function catalogMetadata(kind: ProjectKind | "all"): Metadata {
  const title = kind === "mod" ? "Mod-Katalog" : kind === "modpack" ? "Modpacks" : kind === "collection" ? "Kollektionen" : "Katalog";
  return { title };
}

export function CatalogView({
  basePath, query, kind, title, subtitle, showHeader = true, headerAction,
}: {
  basePath: string;
  query: CatalogQuery;
  kind?: ProjectKind;
  title: string;
  subtitle: string;
  showHeader?: boolean;
  headerAction?: ReactNode;
}) {
  const page = Math.max(1, Number(query.page ?? "1") || 1);
  const view = query.view === "list" ? "list" : "grid";
  const sort = (query.sort ?? "popularity") as SortKey;

  const res = listCatalog({
    kinds: kind ? [kind] : undefined,
    categories: slugsToIds(query.category).filter((x) => x.startsWith("cat-")),
    tags: slugsToIds(query.tag).filter((x) => x.startsWith("tag-")),
    loaders: parseList(query.loader),
    gameVersions: parseList(query.gv),
    include: slugsToIds(query.include),
    exclude: slugsToIds(query.exclude),
    sort, query: query.q, page, pageSize: 9,
  });
  if (!res.ok) return <EmptyState title="Katalogfehler" hint={res.error.message} />;

  const facets = facetCounts({ kinds: kind ? [kind] : undefined });
  if (!facets.ok) return <EmptyState title="Katalogfehler" hint={facets.error.message} />;

  // Persönliche Gewichtung (PT-BMD-004-A1): bezieht sich auf den gesamten
  // Katalogbereich, nicht nur auf die aktuelle Trefferseite.
  const weightingBase = listCatalog({ kinds: kind ? [kind] : undefined, page: 1, pageSize: 9999 });

  const { items, total } = res.data;
  const pages = Math.max(1, Math.ceil(total / 9));
  const catSlugs = parseList(query.category);
  const tagSlugs = parseList(query.tag);
  const loaders = parseList(query.loader);
  const gvs = parseList(query.gv);
  const inc = parseList(query.include);
  const exc = parseList(query.exclude);
  const activeFilters =
    catSlugs.length + tagSlugs.length + loaders.length + gvs.length + inc.length + exc.length + (query.q ? 1 : 0);

  return (
    <div>
      {(kind === "modpack" || kind === "collection") && (
        <div className="mb-row-lg rounded-lg border border-warning/30 bg-warning-soft/30 p-pad-sm text-fluid-xs text-ink-secondary">
          Bismut-Konzeptansicht: Die Einträge und Kennzahlen sind Beispieldaten. Bismut-Modpacks und Kollektionen sind eigene Inhaltstypen, keine Vintage-ModDB-Tag-Auswertung.
        </div>
      )}
      {!showHeader && <h1 className="sr-only">{title}</h1>}
      {showHeader && (
        <header className={cx("animate-reveal relative mb-gap-card overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-card)]", kind ? "p-pad-sm" : "p-pad-md")}>
          <FluidAurora tone="area" />
          <div className="relative flex flex-wrap items-end justify-between gap-row-sm">
            <div>
              <div className="mb-0.5 inline-flex items-center gap-2 text-fluid-2xs font-semibold uppercase tracking-[0.12em] text-accent">
                <span aria-hidden className="inline-block h-px w-4 bg-accent" />
                Entdecken & Filtern
              </div>
              <h1 className={cx("display-title font-bold", kind ? "text-fluid-2xl" : "text-fluid-3xl")}>{title}</h1>
              <p className="mt-0.5 max-w-prose text-fluid-xs text-ink-secondary">{subtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <WeightingPopover projects={weightingBase.ok ? weightingBase.data.items : []} />
              <Badge tone="accent">{total} Projekte</Badge>
              {activeFilters > 0 && <Badge tone="ore">{activeFilters} Filter aktiv</Badge>}
              {headerAction}
            </div>
          </div>
        </header>
      )}

      <div className="glass-surface mb-gap-card flex flex-wrap items-center justify-start gap-row-md rounded-xl border border-border bg-surface/85 px-pad-sm py-row-md backdrop-blur-sm">
        <p className="shrink-0 tabular-nums text-fluid-sm text-ink-secondary">{total} Treffer{query.q ? <> für „<strong>{query.q}</strong>“</> : ""} · Seite {page}/{pages}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {SORTS.map((s) => (
            <Link key={s.key} aria-pressed={sort === s.key} href={buildHref(basePath, query, { sort: s.key })}
              className={cx("fluid-press rounded-full border px-3 py-1 text-fluid-2xs", sort === s.key ? "border-transparent bg-accent text-accent-ink shadow-sm" : "border-border-strong text-ink-secondary hover:bg-surface-raised")}>
              {s.label}
            </Link>
          ))}
          <span aria-hidden className="mx-1 h-5 w-px bg-border" />
          <Link aria-pressed={view === "grid"} title="Raster" href={buildHref(basePath, query, { view: "grid" })}
            className={cx("fluid-press rounded-md border p-1.5", view === "grid" ? "border-accent bg-accent-soft text-accent" : "border-border text-ink-muted hover:text-ink")}><LayoutGrid className="size-4" /></Link>
          <Link aria-pressed={view === "list"} title="Liste" href={buildHref(basePath, query, { view: "list" })}
            className={cx("fluid-press rounded-md border p-1.5", view === "list" ? "border-accent bg-accent-soft text-accent" : "border-border text-ink-muted hover:text-ink")}><List className="size-4" /></Link>
        </div>
      </div>

      <div className="grid gap-gap-page lg:grid-cols-[252px_1fr]">
        {/* Filter-Sidebar */}
        <aside aria-label="Filter" className="lg:sticky lg:top-20 lg:self-start">
          <FilterGroup label="Kategorien">
            {FIXTURE_CATEGORIES.filter((c) => c.state === "active").map((c) => {
              const active = catSlugs.includes(c.slug);
              return (
                <CatalogFilterLink key={c.id} pressed={active} href={buildHref(basePath, query, { category: toggleIn(catSlugs, c.slug), page: undefined })}
                  clearHref={buildHref(basePath, query, { category: catSlugs.filter((slug) => slug !== c.slug).join(",") || undefined, page: undefined })}
                  className={cx("fluid-press flex items-center justify-between rounded-md px-2.5 py-1.5 text-fluid-sm", active ? "bg-accent-soft font-semibold text-accent" : "hover:bg-surface-raised text-ink-secondary")}>
                  <span>{c.label}</span>
                  <span className="tabular-nums text-fluid-2xs text-ink-muted">{facets.data.categories.find((x) => x.value === c.id)?.count ?? 0}</span>
                </CatalogFilterLink>
              );
            })}
          </FilterGroup>

          <FilterGroup label="Tags">
            {FIXTURE_TAGS.filter((t) => t.state === "active").map((t) => {
              const active = tagSlugs.includes(t.slug);
              return (
                <CatalogFilterLink key={t.id} pressed={active} href={buildHref(basePath, query, { tag: toggleIn(tagSlugs, t.slug), page: undefined })}
                  clearHref={buildHref(basePath, query, { tag: tagSlugs.filter((slug) => slug !== t.slug).join(",") || undefined, page: undefined })}
                  className={cx("fluid-press flex items-center justify-between rounded-md px-2.5 py-1.5 text-fluid-sm", active ? "bg-accent-soft font-semibold text-accent" : "hover:bg-surface-raised text-ink-secondary")}>
                  <span>{t.label}</span>
                  <span className="tabular-nums text-fluid-2xs text-ink-muted">{facets.data.tags.find((x) => x.value === t.id)?.count ?? 0}</span>
                </CatalogFilterLink>
              );
            })}
          </FilterGroup>

          <FilterGroup label="Loader">
            {FIXTURE_LOADERS.map((l) => {
              const active = loaders.includes(l);
              return (
                <CatalogFilterLink key={l} pressed={active} href={buildHref(basePath, query, { loader: toggleIn(loaders, l), page: undefined })}
                  clearHref={buildHref(basePath, query, { loader: loaders.filter((slug) => slug !== l).join(",") || undefined, page: undefined })}
                  className={cx("fluid-press flex items-center justify-between rounded-md px-2.5 py-1.5 text-fluid-sm", active ? "bg-accent-soft font-semibold text-accent" : "hover:bg-surface-raised text-ink-secondary")}>
                  <span>{l}</span>
                  <span className="tabular-nums text-fluid-2xs text-ink-muted">{facets.data.loaders.find((x) => x.value === l)?.count ?? 0}</span>
                </CatalogFilterLink>
              );
            })}
          </FilterGroup>

          <FilterGroup label="Spielversion">
            <div className="flex flex-wrap gap-1.5">
              {FIXTURE_GAME_VERSIONS.map((g) => (
                <CatalogFilterLink key={g} pressed={gvs.includes(g)} href={buildHref(basePath, query, { gv: toggleIn(gvs, g), page: undefined })}
                  clearHref={buildHref(basePath, query, { gv: gvs.filter((version) => version !== g).join(",") || undefined, page: undefined })}
                  className={cx("fluid-press rounded-full border px-2.5 py-0.5 text-fluid-2xs", gvs.includes(g) ? "border-transparent bg-accent text-accent-ink shadow-sm" : "border-border-strong text-ink-secondary hover:bg-surface-raised")}>
                  {g}
                </CatalogFilterLink>
              ))}
            </div>
          </FilterGroup>

          <details className="mt-row-md rounded-lg border border-border bg-surface-raised/60 px-3 py-2">
            <summary className="cursor-pointer text-fluid-xs font-semibold text-ink-secondary">Weitere Einschränkungen</summary>
            <div className="pt-row-md">
          <FilterGroup label="Nur einschließen oder ausblenden">
            {FIXTURE_TAGS.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-1 py-0.5 text-fluid-sm">
                <span className="text-ink-secondary">{t.label}</span>
                <span className="flex gap-1">
                  <CatalogFilterLink pressed={inc.includes(t.slug)} href={buildHref(basePath, query, { include: toggleIn(inc, t.slug), exclude: exc.filter((x) => x !== t.slug).join(","), page: undefined })}
                    clearHref={buildHref(basePath, query, { include: inc.filter((slug) => slug !== t.slug).join(",") || undefined, page: undefined })}
                    className={cx("fluid-press rounded border px-1.5 text-fluid-2xs", inc.includes(t.slug) ? "border-transparent bg-accent text-accent-ink" : "border-border text-ink-muted hover:bg-surface-raised")}>+ nur</CatalogFilterLink>
                  <CatalogFilterLink pressed={exc.includes(t.slug)} href={buildHref(basePath, query, { exclude: toggleIn(exc, t.slug), include: inc.filter((x) => x !== t.slug).join(","), page: undefined })}
                    clearHref={buildHref(basePath, query, { exclude: exc.filter((slug) => slug !== t.slug).join(",") || undefined, page: undefined })}
                    className={cx("fluid-press rounded border px-1.5 text-fluid-2xs", exc.includes(t.slug) ? "border-transparent bg-danger text-white" : "border-border text-ink-muted hover:bg-surface-raised")}>− ohne</CatalogFilterLink>
                </span>
              </div>
            ))}
          </FilterGroup>
            </div>
          </details>
        </aside>

        {/* Ergebnisbereich */}
        <div>
          {items.length === 0 ? (
            <EmptyState
              title="Keine Treffer"
              hint="Passe die Suche oder deine Filter an; diese Kombination liefert keine Treffer."
              action={<Link href={basePath} className={buttonClass("secondary", "sm")}>Filter zurücksetzen</Link>}
            />
          ) : view === "grid" ? (
            <FluidReveal immediate>
              <ul className="grid gap-gap-card sm:grid-cols-2 xl:grid-cols-3">
                {items.map((p) => <ProjectCard key={p.id} p={p} />)}
              </ul>
            </FluidReveal>
          ) : (
            <FluidReveal immediate>
              <ul className="space-y-row-md">
                {items.map((p) => <ProjectCard key={p.id} p={p} variant="list" />)}
              </ul>
            </FluidReveal>
          )}

          <Pagination
            page={page}
            pages={pages}
            makeHref={(p) => buildHref(basePath, query, { page: p > 1 ? String(p) : undefined })}
          />
        </div>
      </div>
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Card className="mb-row-lg p-pad-sm">
      <h2 className="mb-row-md text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">{label}</h2>
      {children}
    </Card>
  );
}

export function CatalogSearchNote({ q }: { q?: string }) {
  if (!q) return null;
  return <p className="text-fluid-xs text-ink-muted"><SearchX className="mr-1 inline size-3" /> Suchbegriff als Katalog-Filter: „{q}“</p>;
}
