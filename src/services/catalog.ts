/** Katalog- und Such-Lesezugriffe. Rein funktional über Fixtures (SSR-tauglich). */
import type { Paginated } from "@/contracts/common";
import type {
  CatalogFilters, Facets, ProjectDetail, ProjectKind, ProjectSummary, SortKey,
} from "@/contracts/project";
import { FIXTURE_LOADERS, FIXTURE_PROJECTS } from "@/fixtures/registry";
import { err, ok, type Result } from "@/contracts/common";

const DEFAULT_PAGE_SIZE = 12;

function summaries(): ProjectSummary[] {
  return FIXTURE_PROJECTS;
}

function matchesQuery(p: ProjectSummary, q: string): boolean {
  const needle = q.toLowerCase();
  return (
    p.name.toLowerCase().includes(needle) ||
    p.summary.toLowerCase().includes(needle) ||
    p.slug.includes(needle)
  );
}

export function listCatalog(filters: CatalogFilters = {}): Result<Paginated<ProjectSummary>> {
  const {
    kinds, categories, tags, loaders, gameVersions, include, exclude,
    sort = "popularity", query, page = 1, pageSize = DEFAULT_PAGE_SIZE,
  } = filters;

  let items = summaries().filter((p) => p.status === "published");

  if (kinds?.length) items = items.filter((p) => kinds.includes(p.kind));
  if (categories?.length) items = items.filter((p) => p.categories.some((c) => categories.includes(c)));
  if (tags?.length) items = items.filter((p) => p.tags.some((t) => tags.includes(t)));
  if (loaders?.length) items = items.filter((p) => p.loaders.some((l) => loaders.includes(l)));
  if (gameVersions?.length) items = items.filter((p) => p.gameVersions.some((g) => gameVersions.includes(g)));
  if (include?.length) items = items.filter((p) => include.every((id) => [...p.categories, ...p.tags].includes(id)));
  if (exclude?.length) items = items.filter((p) => !exclude.some((id) => [...p.categories, ...p.tags].includes(id)));
  if (query) items = items.filter((p) => matchesQuery(p, query));

  const sorted = [...items].sort((a, b) => {
    switch (sort as SortKey) {
      case "downloads": return b.downloads - a.downloads;
      case "reviews": return b.reviewCount - a.reviewCount;
      case "recent": return b.createdAt.localeCompare(a.createdAt);
      case "updated": return b.updatedAt.localeCompare(a.updatedAt);
      case "alphabetical": return a.name.localeCompare(b.name, "de");
      case "popularity":
      default: return b.popularity - a.popularity;
    }
  });

  const start = (page - 1) * pageSize;
  return ok({
    items: sorted.slice(start, start + pageSize),
    page, pageSize, total: sorted.length,
  });
}

export function facetCounts(base: CatalogFilters = {}): Result<Facets> {
  const res = listCatalog({ ...base, kinds: undefined, page: 1, pageSize: 9999 });
  if (!res.ok) return res;
  const items = res.data.items;
  const count = <V>(key: (p: ProjectSummary) => V[]): Map<V, number> => {
    const m = new Map<V, number>();
    for (const p of items) for (const v of key(p)) m.set(v, (m.get(v) ?? 0) + 1);
    return m;
  };
  const toFacet = <V>(m: Map<V, number>) => [...m.entries()].map(([value, c]) => ({ value, count: c })).sort((a, b) => b.count - a.count);
  return ok({
    kinds: toFacet(count((p) => [p.kind])) as Facets["kinds"],
    categories: toFacet(count((p) => p.categories)),
    loaders: toFacet(count((p) => p.loaders)),
    gameVersions: toFacet(count((p) => p.gameVersions)),
    tags: toFacet(count((p) => p.tags)),
  });
}

export function getProjectDetail(slug: string, kind?: ProjectKind): Result<ProjectDetail> {
  const p = FIXTURE_PROJECTS.find((x) => x.slug === slug && (kind ? x.kind === kind : true));
  if (!p) return err("not_found", `Projekt '${slug}' nicht in Fixtures (Demo).`);
  return ok(p);
}

export function listProjectsByIds(ids: string[]): ProjectSummary[] {
  const set = new Set(ids);
  return summaries().filter((p) => set.has(p.id));
}

export function relatedProjects(projectId: string, limit = 3): ProjectSummary[] {
  const base = summaries().find((p) => p.id === projectId);
  if (!base) return [];
  return summaries()
    .filter((p) => p.id !== projectId && p.status === "published")
    .map((p) => ({
      p, score:
        p.categories.filter((c) => base.categories.includes(c)).length * 2 +
        p.tags.filter((t) => base.tags.includes(t)).length +
        (p.ownerId === base.ownerId ? 2 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.p.popularity - a.p.popularity)
    .slice(0, limit)
    .map((x) => x.p);
}

/** Home-Read-Models: Featured (kuratiert), Frisch, Beliebt, Player Choice. */
export function homeReadModels() {
  const all = summaries().filter((p) => p.status === "published");
  const featuredIds = ["m1", "m6", "m9", "p1"];
  return {
    featured: all.filter((p) => featuredIds.includes(p.id)),
    fresh: [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
    popular: [...all].sort((a, b) => b.popularity - a.popularity).slice(0, 8),
    playerChoice: all.filter((p) => ["m1", "m2", "m4", "m9", "m6", "m16"].includes(p.id)),
    loaderOptions: [...FIXTURE_LOADERS],
  };
}

/** Player Choice: unabhängige Empfehlungen (kein Ranking als Autorität). */
export function playerChoice() {
  const all = summaries().filter((p) => p.status === "published");
  const pick = (ids: string[], rationale: string) => ({
    rationale, items: listProjectsByIds(ids),
  });
  return [
    pick(["m1", "m6"], "Stabile Basis: Licht und Wetter, breit getestet."),
    pick(["m4", "m9"], "Erkundung: Adern und handgebaute Ruinen."),
    pick(["m2", "m8"], "Landwirtschafts-Duo mit gutem Support."),
    pick(["m16", "m3"], "Bauen ohne Maschinenlast."),
  ];
}
