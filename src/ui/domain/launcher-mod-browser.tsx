"use client";
/**
 * Interaktive Katalog-Toolbar & Ergebnisansicht nach Bismut-Launcher-Muster:
 * Live-Suche, Spielversion, Kompatibilität, Live-Server-Namen-Filter, Refresh,
 * Mehrfachauswahl, klappbares Filter-Panel, Sortierung, Meta/Autor/Tags-Ebenen,
 * Liste/Grid und konfigurierbare Seitengröße.
 */
import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Download,
  History,
  LayoutGrid,
  List,
  ListChecks,
  Monitor,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  X,
} from "lucide-react";
import type { VintageGameVersion, VintageModSummary } from "@/contracts/vintage-moddb";
import type { ServerDirectoryEntry } from "@/services/vintage-servers";
import { analyzeVintageMod, groupModsByServerRequirement, hasServerTag, matchesSideScope } from "@/services/mod-quality";
import { classifyServerMod, categoryKeys, serverCategories, type ServerCategory } from "@/services/server-categories";
import { LiveModCard } from "@/ui/domain/live-mod-card";
import { Card, cx } from "@/ui/primitives";

export type LauncherSort = "trendingpoints" | "downloads" | "lastreleased" | "follows" | "comments" | "name";
export type LauncherSide = "all" | "client" | "universal" | "server" | "installable" | "discover" | "specific" | "player";
export type LauncherView = "4" | "8" | "list";
export type LauncherMode = "mods" | "modpacks" | "server" | "projects";

export type LauncherInitialQuery = {
  q: string;
  sort: LauncherSort;
  page: number;
  perPage: 12 | 24 | 48 | 96;
  side: LauncherSide;
  view: LauncherView;
  gv: string;
  category?: ServerCategory;
  tags: string[];
  server: string;
};

const BOOKMARK_STORAGE_KEY = "bismut-moddb/bookmarks";
const LAYER_STORAGE_KEY = "bismut-moddb/card-layers";
const PAGE_SIZES = [12, 24, 48, 96] as const;

const DESTINATIONS = [
  ["mods", "/mods", "Mods"],
  ["server", "/server-mods", "Server-Mods"],
  ["projects", "/server-projects", "Server-Projekte"],
] as const;

function matchesSide(mod: VintageModSummary, sideFilter: LauncherSide): boolean {
  const side = mod.side.trim().toLowerCase();
  const universal = side === "both" || side === "universal";
  switch (sideFilter) {
    case "all":
      return true;
    case "client":
      return side === "client";
    case "universal":
      return universal;
    case "server":
      return matchesSideScope(side, "server-only");
    case "installable":
      return matchesSideScope(side, "server-installable");
    case "discover":
      return side === "server" || (universal && hasServerTag(mod.tags));
    case "specific":
      return hasServerTag(mod.tags);
    case "player":
      return matchesSideScope(side, "player");
  }
}

export function LauncherModBrowser({
  mods,
  gameVersions,
  serverDirectory = [],
  mode,
  basePath,
  isModpackCatalog,
  initialQuery,
  areaCounts,
  fetchError,
}: {
  mods: VintageModSummary[];
  gameVersions: VintageGameVersion[];
  serverDirectory?: ServerDirectoryEntry[];
  mode: LauncherMode;
  basePath: string;
  isModpackCatalog: boolean;
  initialQuery: LauncherInitialQuery;
  areaCounts: { mods: number; server: number; projects: number } | null;
  fetchError?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialQuery.q);
  const [side, setSide] = useState<LauncherSide>(initialQuery.side);
  const [sort, setSort] = useState<LauncherSort>(initialQuery.sort);
  const [view, setView] = useState<LauncherView>(initialQuery.view);
  const [pageSize, setPageSize] = useState<12 | 24 | 48 | 96>(initialQuery.perPage);
  const [page, setPage] = useState(initialQuery.page);
  const [gv, setGv] = useState(initialQuery.gv);
  const [serverSlug, setServerSlug] = useState(initialQuery.server);
  const [serverSearch, setServerSearch] = useState("");

  const [filterOpen, setFilterOpen] = useState(
    Boolean(initialQuery.category || initialQuery.tags.length > 0),
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(initialQuery.tags);
  const [serverCategory, setServerCategory] = useState<ServerCategory | undefined>(initialQuery.category);
  const [modKind, setModKind] = useState<"all" | "mod" | "theme" | "other">("all");
  const [qualityFilter, setQualityFilter] = useState<"all" | "with-logo" | "high">("all");
  const [savedOnly, setSavedOnly] = useState(false);

  const [layers, setLayers] = useState<{ meta: boolean; author: boolean; tags: boolean }>({
    meta: true,
    author: true,
    tags: true,
  });

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  const num = (n: number) => n.toLocaleString("de-DE");
  const serverContext = mode === "server" || mode === "projects";

  useEffect(() => {
    try {
      const rawBookmarks = window.localStorage.getItem(BOOKMARK_STORAGE_KEY);
      if (rawBookmarks) {
        const parsed = JSON.parse(rawBookmarks);
        if (Array.isArray(parsed)) {
          setBookmarks(parsed.filter((id): id is number => typeof id === "number"));
        }
      }
      const rawLayers = window.localStorage.getItem(LAYER_STORAGE_KEY);
      if (rawLayers) {
        const parsed = JSON.parse(rawLayers);
        if (parsed && typeof parsed === "object") {
          setLayers({
            meta: parsed.meta !== false,
            author: parsed.author !== false,
            tags: parsed.tags !== false,
          });
        }
      }
    } catch {
      // Speicherfehler still ignorieren.
    }
  }, []);

  const persistBookmarks = (next: number[]) => {
    setBookmarks(next);
    try {
      window.localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Speicher-Quota still ignorieren.
    }
  };

  const toggleLayer = (key: "meta" | "author" | "tags") => {
    setLayers((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(LAYER_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Speicherfehler still ignorieren.
      }
      return next;
    });
  };

  const buildUrl = (overrides: Partial<{
    q: string;
    sort: LauncherSort;
    page: number;
    perPage: number;
    side: LauncherSide;
    view: LauncherView;
    gv: string;
    category: ServerCategory | undefined;
    tags: string[];
    server: string;
    fresh: string;
  }> = {}) => {
    const params = new URLSearchParams();
    const qVal = (overrides.q ?? search).trim();
    const sortVal = overrides.sort ?? sort;
    const pageVal = overrides.page ?? page;
    const perPageVal = overrides.perPage ?? pageSize;
    const sideVal = overrides.side ?? side;
    const viewVal = overrides.view ?? view;
    const gvVal = overrides.gv ?? gv;
    const catVal = "category" in overrides ? overrides.category : serverCategory;
    const tagsVal = overrides.tags ?? selectedTags;
    const serverVal = overrides.server ?? serverSlug;

    if (qVal) params.set("q", qVal);
    if (sortVal && sortVal !== "trendingpoints") params.set("sort", sortVal);
    if (pageVal > 1) params.set("page", String(pageVal));
    if (perPageVal !== 24) params.set("perPage", String(perPageVal));
    if (sideVal !== "all") params.set("side", sideVal);
    if (viewVal === "list" || viewVal === "8") params.set("view", viewVal);
    if (gvVal) params.set("gv", gvVal);
    if (serverContext && catVal) params.set("category", catVal);
    if (tagsVal.length > 0) params.set("tags", tagsVal.join(","));
    if (serverContext && serverVal) params.set("server", serverVal);
    if (overrides.fresh) params.set("fresh", overrides.fresh);

    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const syncUrlClient = (overrides: Parameters<typeof buildUrl>[0] = {}) => {
    if (typeof window === "undefined") return;
    window.history.replaceState(null, "", buildUrl(overrides));
  };

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const mod of mods) {
      for (const raw of mod.tags) {
        const tag = raw.trim();
        if (tag) counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 16);
  }, [mods]);

  const categoryCounts = useMemo(() => {
    if (!serverContext) return new Map<ServerCategory, number>();
    const map = new Map<ServerCategory, number>();
    for (const mod of mods) {
      for (const hit of classifyServerMod(mod)) {
        map.set(hit.category, (map.get(hit.category) ?? 0) + 1);
      }
    }
    return map;
  }, [mods, serverContext]);

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const filteredMods = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = mods.filter((mod) => {
      if (!matchesSide(mod, side)) return false;

      if (modKind !== "all") {
        const kind = mod.kind.trim().toLowerCase();
        if (modKind === "mod" && kind !== "mod") return false;
        if (modKind === "theme" && kind !== "theme") return false;
        if (modKind === "other" && (kind === "mod" || kind === "theme")) return false;
      }

      if (serverContext && serverCategory) {
        const evidence = classifyServerMod(mod);
        if (!evidence.some((hit) => hit.category === serverCategory)) return false;
      }

      if (selectedTags.length > 0) {
        const lowerTags = new Set(mod.tags.map((tag) => tag.trim().toLowerCase()));
        if (!selectedTags.every((tag) => lowerTags.has(tag.toLowerCase()))) return false;
      }

      if (qualityFilter === "with-logo" && !mod.logoUrl) return false;
      if (qualityFilter === "high" && analyzeVintageMod(mod).publicationQuality.score < 75) return false;
      if (savedOnly && !bookmarkSet.has(mod.id)) return false;

      if (needle) {
        const hay = `${mod.name}\n${mod.author}\n${mod.summary}\n${mod.tags.join(" ")}\n${mod.identifiers.join(" ")}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sort) {
      case "downloads":
        sorted.sort((a, b) => b.downloads - a.downloads || b.trendingPoints - a.trendingPoints);
        break;
      case "follows":
        sorted.sort((a, b) => b.follows - a.follows || b.downloads - a.downloads);
        break;
      case "comments":
        sorted.sort((a, b) => b.commentCount - a.commentCount || b.downloads - a.downloads);
        break;
      case "lastreleased":
        sorted.sort((a, b) => (b.lastReleased ?? "").localeCompare(a.lastReleased ?? "") || b.id - a.id);
        break;
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name, "de-DE"));
        break;
      case "trendingpoints":
      default:
        sorted.sort((a, b) => b.trendingPoints - a.trendingPoints || b.downloads - a.downloads);
        break;
    }
    return sorted;
  }, [mods, search, side, modKind, serverContext, serverCategory, selectedTags, qualityFilter, savedOnly, bookmarkSet, sort]);

  const pages = Math.max(1, Math.ceil(filteredMods.length / pageSize));
  const safePage = Math.min(page, pages);
  const visibleMods = useMemo(
    () => filteredMods.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredMods, safePage, pageSize],
  );

  const activeFilterCount =
    (gv ? 1 : 0) +
    (serverSlug ? 1 : 0) +
    (side !== "all" ? 1 : 0) +
    (serverCategory ? 1 : 0) +
    selectedTags.length +
    (modKind !== "all" ? 1 : 0) +
    (qualityFilter !== "all" ? 1 : 0) +
    (savedOnly ? 1 : 0);

  const resetAllFilters = () => {
    const needsServerReload =
      gv !== "" || serverSlug !== "" || (mode === "mods" && (side === "server" || side === "installable"));
    setSearch("");
    setSide("all");
    setSelectedTags([]);
    setServerCategory(undefined);
    setModKind("all");
    setQualityFilter("all");
    setSavedOnly(false);
    setServerSearch("");
    setPage(1);
    if (needsServerReload) {
      setGv("");
      setServerSlug("");
      startTransition(() => {
        router.replace(buildUrl({ q: "", side: "all", gv: "", server: "", category: undefined, tags: [], page: 1 }), { scroll: false });
      });
    } else {
      syncUrlClient({ q: "", side: "all", category: undefined, tags: [], page: 1 });
    }
  };

  const handleServerChange = (nextSlug: string) => {
    setServerSlug(nextSlug);
    setPage(1);
    startTransition(() => {
      router.replace(buildUrl({ server: nextSlug, page: 1 }), { scroll: false });
    });
  };

  const activeServerEntry = useMemo(
    () => serverDirectory.find((entry) => entry.slug === serverSlug) ?? null,
    [serverDirectory, serverSlug],
  );

  const filteredServers = useMemo(() => {
    const q = serverSearch.trim().toLowerCase();
    if (!q) return serverDirectory;
    return serverDirectory.filter((entry) => entry.name.toLowerCase().includes(q));
  }, [serverDirectory, serverSearch]);

  const handleVersionChange = (nextGv: string) => {
    setGv(nextGv);
    setPage(1);
    startTransition(() => {
      router.replace(buildUrl({ gv: nextGv, page: 1 }), { scroll: false });
    });
  };

  const handleRefresh = () => {
    startTransition(() => {
      router.replace(buildUrl({ fresh: String(Date.now()) }), { scroll: false });
      router.refresh();
    });
  };

  const toggleSelectMod = (modId: number) => {
    setSelectedIds((prev) => (prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]));
  };

  const selectedMods = useMemo(
    () => mods.filter((mod) => selectedSet.has(mod.id)),
    [mods, selectedSet],
  );

  const allSelectedBookmarked =
    selectedIds.length > 0 && selectedIds.every((id) => bookmarkSet.has(id));

  const toggleSaveSelected = () => {
    if (selectedIds.length === 0) return;
    if (allSelectedBookmarked) {
      persistBookmarks(bookmarks.filter((id) => !selectedSet.has(id)));
    } else {
      persistBookmarks([...new Set([...bookmarks, ...selectedIds])]);
    }
  };

  const copySelectedIds = async () => {
    if (selectedMods.length === 0) return;
    const text = selectedMods
      .map((mod) => mod.identifiers[0] || mod.alias || String(mod.id))
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 1800);
    } catch {
      // Clipboard in eingeschränkter Umgebung blockiert.
    }
  };

  const exportSelectedJson = () => {
    if (selectedMods.length === 0) return;
    const payload = {
      schema: "bismut.modlist/1",
      exportedAt: new Date().toISOString(),
      gameVersion: gameVersions.find((v) => String(v.id) === gv)?.name ?? "all",
      mods: selectedMods.map((mod) => ({
        id: mod.id,
        assetId: mod.assetId,
        name: mod.name,
        author: mod.author,
        side: mod.side,
        identifiers: mod.identifiers,
        originalUrl: mod.originalUrl,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bismut-modlist.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const toggleTag = (tag: string) => {
    const next = selectedTags.includes(tag)
      ? selectedTags.filter((item) => item !== tag)
      : [...selectedTags, tag];
    setSelectedTags(next);
    setPage(1);
    syncUrlClient({ tags: next, page: 1 });
  };

  const toolbarControlClass =
    "inline-flex h-8 shrink-0 items-center gap-row-sm rounded-md border border-border-strong bg-surface-raised px-row-md text-fluid-xs font-medium text-ink whitespace-nowrap transition-colors hover:border-border-glow hover:bg-surface";
  const activeControlClass =
    "border-accent/55 bg-accent-soft text-accent font-semibold";

  const gridClass = view === "list"
    ? "grid grid-cols-1 gap-gap-card"
    : view === "8"
      ? "catalog-grid catalog-grid-8"
      : "catalog-grid catalog-grid-4";

  const resultsLabel = search.trim()
    ? `Treffer für „${search.trim()}“`
    : isModpackCatalog
      ? "Echte Modpacks entdecken"
      : "Mods entdecken";

  const serverGrouped = !isModpackCatalog && (
    basePath === "/server-mods" ||
    basePath === "/server-projects" ||
    side === "server" ||
    side === "installable"
  );
  const groups = serverGrouped ? groupModsByServerRequirement(visibleMods) : [];
  const GroupHeading = mode === "projects" ? "h3" : "h2";

  return (
    <div className="flex flex-col gap-gap-card">
      {/* Bismut Launcher Toolbar direkt auf Hintergrund */}
      <section aria-label="Filter und Suche" className="flex flex-col gap-row-md">
        <div className="flex flex-wrap items-center justify-between gap-space-15 lg:flex-nowrap">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-space-15 lg:flex-nowrap">
            <form
              action={basePath}
              method="get"
              onSubmit={(event) => {
                event.preventDefault();
                setPage(1);
                syncUrlClient({ q: search, page: 1 });
              }}
              className="relative flex h-8 min-w-[120px] flex-1 basis-36 items-center rounded-md border border-border-strong bg-surface-raised focus-within:border-accent sm:max-w-xs lg:basis-auto lg:max-w-[180px] xl:max-w-[216px]"
            >
              <Search className="pointer-events-none ml-2.5 size-3.5 shrink-0 text-ink-muted" aria-hidden />
              <label htmlFor="launcher-mod-search" className="sr-only">
                {isModpackCatalog ? "Modpacks durchsuchen" : "Mods durchsuchen"}
              </label>
              <input
                id="launcher-mod-search"
                name="q"
                type="search"
                value={search}
                onChange={(event) => {
                  const next = event.target.value;
                  setSearch(next);
                  setPage(1);
                  syncUrlClient({ q: next, page: 1 });
                }}
                placeholder="Mods suchen ..."
                className="min-w-0 flex-1 bg-transparent px-row-md py-row-sm text-fluid-xs text-ink outline-none placeholder:text-ink-muted"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Suche leeren"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                    syncUrlClient({ q: "", page: 1 });
                  }}
                  className="mr-row-sm grid size-5 shrink-0 place-items-center rounded text-ink-muted hover:bg-surface hover:text-ink"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              )}
            </form>

            <span aria-hidden className="hidden h-4 w-px shrink-0 bg-border-strong lg:block" />

            {/* Version */}
            <div className={cx("relative inline-flex h-8 shrink-0 items-center rounded-md border bg-surface-raised", gv ? activeControlClass : "border-border-strong text-ink hover:border-border-glow")}>
              <History className="pointer-events-none ml-2 size-3.5 shrink-0 text-current opacity-80" aria-hidden />
              <select
                aria-label="Spielversion wählen"
                value={gv}
                onChange={(event) => handleVersionChange(event.target.value)}
                className="h-8 max-w-[110px] appearance-none bg-transparent py-row-sm pl-space-15 pr-6 text-fluid-xs font-medium text-current outline-none"
              >
                <option value="">Version</option>
                {gameVersions.map((version) => (
                  <option key={version.id} value={String(version.id)}>
                    {version.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 size-3.5 opacity-75" aria-hidden />
            </div>

            {/* Kompatibilität */}
            <div className={cx("relative inline-flex h-8 shrink-0 items-center rounded-md border bg-surface-raised", side !== "all" ? activeControlClass : "border-border-strong text-ink hover:border-border-glow")}>
              <Monitor className="pointer-events-none ml-2 size-3.5 shrink-0 text-current opacity-80" aria-hidden />
              <select
                aria-label="Kompatibilität filtern"
                value={side}
                onChange={(event) => {
                  const next = event.target.value as LauncherSide;
                  const needsPoolReload =
                    mode === "mods" &&
                    (next === "server" || next === "installable" || side === "server" || side === "installable");
                  setSide(next);
                  setPage(1);
                  if (needsPoolReload) {
                    startTransition(() => {
                      router.replace(buildUrl({ side: next, page: 1 }), { scroll: false });
                    });
                  } else {
                    syncUrlClient({ side: next, page: 1 });
                  }
                }}
                className="h-8 max-w-[144px] appearance-none bg-transparent py-row-sm pl-space-15 pr-6 text-fluid-xs font-medium text-current outline-none"
              >
                <option value="all">Kompatibilität</option>
                <option value="client">Client</option>
                <option value="universal">Universal</option>
                <option value="server">Server</option>
                <option value="installable">Server-installierbar</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 size-3.5 opacity-75" aria-hidden />
            </div>

            {/* Refresh */}
            <button
              type="button"
              aria-label="Live-Daten aktualisieren"
              title="Live-Daten aktualisieren"
              onClick={handleRefresh}
              disabled={isPending}
              className={cx(toolbarControlClass, "w-8 justify-center px-0 text-ink-secondary hover:text-ink disabled:opacity-60")}
            >
              <RefreshCw className={cx("size-3.5", isPending && "animate-spin")} aria-hidden />
            </button>

            {/* Auswählen */}
            <button
              type="button"
              aria-pressed={selectMode}
              onClick={() => {
                setSelectMode((prev) => {
                  const next = !prev;
                  if (!next) setSelectedIds([]);
                  return next;
                });
              }}
              className={cx(toolbarControlClass, selectMode && activeControlClass)}
            >
              <ListChecks className="size-3.5 shrink-0" aria-hidden />
              <span>Auswählen</span>
            </button>

            {/* Filter Drawer Toggle */}
            <button
              type="button"
              aria-expanded={filterOpen}
              aria-pressed={filterOpen || activeFilterCount > 0}
              onClick={() => setFilterOpen((prev) => !prev)}
              className={cx(toolbarControlClass, (filterOpen || activeFilterCount > 0) && activeControlClass)}
            >
              <ChevronDown className={cx("size-3.5 shrink-0 transition-transform", filterOpen && "rotate-180")} aria-hidden />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-accent px-space-15 py-row-xs text-[10px] font-bold leading-none text-accent-ink tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Rechter Block */}
          <div className="flex min-w-0 w-full flex-wrap items-center gap-space-15 lg:w-auto lg:shrink-0 lg:flex-nowrap">
            {/* Sortierung */}
            <div className="relative inline-flex h-8 shrink-0 items-center rounded-md border border-border-strong bg-surface-raised text-ink hover:border-border-glow">
              <ArrowUpDown className="pointer-events-none ml-2 size-3.5 shrink-0 text-ink-muted" aria-hidden />
              <select
                aria-label="Sortierung wählen"
                value={sort}
                onChange={(event) => {
                  const next = event.target.value as LauncherSort;
                  setSort(next);
                  setPage(1);
                  syncUrlClient({ sort: next, page: 1 });
                }}
                className="h-8 max-w-[116px] appearance-none bg-transparent py-row-sm pl-space-15 pr-6 text-fluid-xs font-medium text-ink outline-none"
              >
                <option value="trendingpoints">Trend</option>
                <option value="downloads">Downloads</option>
                <option value="lastreleased">Neueste</option>
                <option value="follows">Follows</option>
                <option value="comments">Kommentare</option>
                <option value="name">Name A–Z</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 size-3.5 text-ink-muted" aria-hidden />
            </div>

            {/* Meta | Autor | Tags */}
            <div
              role="group"
              aria-label="Sichtbare Karten-Ebenen"
              className="inline-flex h-8 shrink-0 items-center rounded-md border border-border-strong bg-surface-raised p-row-xs"
            >
              {([
                ["meta", "Meta"],
                ["author", "Autor"],
                ["tags", "Tags"],
              ] as const).map(([key, label]) => {
                const active = layers[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleLayer(key)}
                    className={cx(
                      "inline-flex h-7 items-center rounded-sm border px-row-md text-fluid-xs whitespace-nowrap transition-colors",
                      active ? activeControlClass : "border-transparent text-ink-secondary hover:text-ink",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Liste | Grid */}
            <div
              role="group"
              aria-label="Ansicht"
              className="inline-flex h-8 shrink-0 items-center rounded-md border border-border-strong bg-surface-raised p-row-xs"
            >
              <button
                type="button"
                aria-pressed={view === "list"}
                aria-label="Listenansicht"
                onClick={() => {
                  setView("list");
                  syncUrlClient({ view: "list" });
                }}
                className={cx(
                  "inline-flex h-7 items-center gap-row-sm rounded-sm border px-row-md text-fluid-xs whitespace-nowrap transition-colors",
                  view === "list" ? activeControlClass : "border-transparent text-ink-secondary hover:text-ink",
                )}
              >
                <List className="size-3.5 shrink-0" aria-hidden />
                <span className="hidden min-[460px]:inline lg:hidden min-[1100px]:inline">Liste</span>
              </button>
              <button
                type="button"
                aria-pressed={view !== "list"}
                aria-label="Rasteransicht"
                onClick={() => {
                  setView("4");
                  syncUrlClient({ view: "4" });
                }}
                className={cx(
                  "inline-flex h-7 items-center gap-row-sm rounded-sm border px-row-md text-fluid-xs whitespace-nowrap transition-colors",
                  view !== "list" ? activeControlClass : "border-transparent text-ink-secondary hover:text-ink",
                )}
              >
                <LayoutGrid className="size-3.5 shrink-0" aria-hidden />
                <span className="hidden min-[460px]:inline lg:hidden min-[1100px]:inline">Grid</span>
              </button>
            </div>

            {/* Seite 24 */}
            <div className="relative inline-flex h-8 shrink-0 items-center rounded-md border border-border-strong bg-surface-raised text-ink hover:border-border-glow">
              <span className="pointer-events-none pl-row-md text-fluid-2xs text-ink-muted whitespace-nowrap">
                Seite
              </span>
              <select
                aria-label="Einträge pro Seite"
                value={String(pageSize)}
                onChange={(event) => {
                  const next = Number.parseInt(event.target.value, 10) as 12 | 24 | 48 | 96;
                  setPageSize(next);
                  setPage(1);
                  syncUrlClient({ perPage: next, page: 1 });
                }}
                className="h-8 appearance-none bg-transparent py-row-sm pl-row-sm pr-6 text-fluid-xs font-semibold tabular-nums text-ink outline-none"
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={String(size)}>
                    {size}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 size-3.5 text-ink-muted" aria-hidden />
            </div>
          </div>
        </div>

        {/* Suchbereich-Querverweise */}
        {areaCounts && search.trim() && (
          <nav aria-label="Suchbereiche" className="flex flex-wrap gap-component text-fluid-xs">
            {DESTINATIONS.map(([key, path, label]) => (
              <Link
                key={key}
                href={`${path}?q=${encodeURIComponent(search.trim())}${sort !== "trendingpoints" ? `&sort=${sort}` : ""}`}
                className={key === mode ? "font-bold text-accent" : "text-ink-secondary hover:underline"}
                aria-current={key === mode ? "page" : undefined}
              >
                {label} · {num(areaCounts[key])}
              </Link>
            ))}
          </nav>
        )}

        {/* Live-Server-Namen-Filter (auf /server-mods & /server-projects) */}
        {serverContext && serverDirectory.length > 0 && (
          <div className="flex flex-col gap-row-md rounded-xl border border-border bg-surface p-pad-sm shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center gap-row-md">
              <span className="inline-flex items-center gap-space-15 text-fluid-xs font-semibold text-accent whitespace-nowrap">
                <Server className="size-4 shrink-0" aria-hidden />
                Server-Filter
              </span>

              <div className="relative flex h-8 min-w-[180px] flex-1 items-center rounded-md border border-border-strong bg-surface-raised focus-within:border-accent sm:max-w-xs">
                <Search className="pointer-events-none ml-2.5 size-3.5 shrink-0 text-ink-muted" aria-hidden />
                <input
                  type="search"
                  aria-label="Server-Name suchen (z. B. Fragments, Evenfall)..."
                  value={serverSearch}
                  onChange={(event) => setServerSearch(event.target.value)}
                  placeholder="Server-Name suchen (z. B. Fragments, Evenfall)..."
                  className="min-w-0 flex-1 bg-transparent px-row-md py-row-sm text-fluid-xs text-ink outline-none placeholder:text-ink-muted"
                />
                {serverSearch && (
                  <button
                    type="button"
                    aria-label="Suche leeren"
                    onClick={() => setServerSearch("")}
                    className="mr-row-sm grid size-5 shrink-0 place-items-center rounded text-ink-muted hover:bg-surface hover:text-ink"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                )}
              </div>

              <div className={cx("relative inline-flex h-8 min-w-[180px] max-w-full flex-1 sm:max-w-sm items-center rounded-md border bg-surface-raised", serverSlug ? activeControlClass : "border-border-strong text-ink hover:border-border-glow")}>
                <select
                  aria-label="Nach Server-Namen filtern"
                  value={serverSlug}
                  onChange={(event) => handleServerChange(event.target.value)}
                  className="h-8 w-full appearance-none bg-transparent py-row-sm pl-row-md pr-7 text-fluid-xs font-medium text-current outline-none"
                >
                  <option value="">Alle Live-Server ({serverDirectory.length})</option>
                  {filteredServers.map((entry) => (
                    <option key={entry.slug} value={entry.slug}>
                      {entry.name}
                      {entry.players > 0 ? ` · ${entry.players} Spieler` : ""}
                      {` · ${entry.modIds.length} Mods`}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 size-3.5 opacity-75" aria-hidden />
              </div>

              {activeServerEntry && (
                <button
                  type="button"
                  onClick={() => handleServerChange("")}
                  className="inline-flex h-8 items-center gap-row-sm rounded-md border border-accent/55 bg-accent-soft px-row-md text-fluid-xs font-semibold text-accent hover:brightness-105"
                >
                  <span>{activeServerEntry.name}</span>
                  {activeServerEntry.gameVersion && <span className="opacity-80">· v{activeServerEntry.gameVersion}</span>}
                  <X className="size-3.5" aria-hidden />
                  <span className="sr-only">Server-Filter lösen</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-space-15">
              {filteredServers.slice(0, 8).map((entry) => {
                const active = serverSlug === entry.slug;
                return (
                  <button
                    key={entry.slug}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleServerChange(active ? "" : entry.slug)}
                    className={cx(
                      "inline-flex min-h-7 items-center gap-space-15 rounded-full border px-2.5 py-row-xs text-fluid-2xs transition-colors",
                      active ? activeControlClass : "border-border-strong text-ink-secondary hover:bg-surface-raised hover:text-ink",
                    )}
                  >
                    <span className="font-medium">{entry.name}</span>
                    {entry.players > 0 && <span className="tabular-nums opacity-75">· {entry.players}</span>}
                    <span className="tabular-nums opacity-70">({entry.modIds.length})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Ausklappbares Filter-Panel */}
        {filterOpen && (
          <Card className="grid gap-gap-card border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
            {serverContext && (
              <div className="flex flex-col gap-row-md">
                <span className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">
                  Server-Kategorien
                </span>
                <div className="flex flex-wrap gap-space-15">
                  <button
                    type="button"
                    aria-pressed={!serverCategory}
                    onClick={() => {
                      setServerCategory(undefined);
                      setPage(1);
                      syncUrlClient({ category: undefined, page: 1 });
                    }}
                    className={cx(
                      "inline-flex min-h-8 items-center gap-space-15 rounded-full border px-pad-sm text-fluid-xs transition-colors",
                      !serverCategory ? activeControlClass : "border-border-strong text-ink-secondary hover:bg-surface-raised",
                    )}
                  >
                    Alle
                  </button>
                  {categoryKeys.filter((k) => k !== "content").map((catKey) => {
                    const count = categoryCounts.get(catKey) ?? 0;
                    const active = serverCategory === catKey;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          const next = active ? undefined : catKey;
                          setServerCategory(next);
                          setPage(1);
                          syncUrlClient({ category: next, page: 1 });
                        }}
                        className={cx(
                          "inline-flex min-h-8 items-center gap-space-15 rounded-full border px-pad-sm text-fluid-xs transition-colors",
                          active ? activeControlClass : "border-border-strong text-ink-secondary hover:bg-surface-raised",
                        )}
                      >
                        <span>{serverCategories[catKey]}</span>
                        <span className="tabular-nums opacity-75">{num(count)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid gap-gap-card lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <div className="flex flex-col gap-row-md">
                <span className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">
                  Beliebte Tags
                </span>
                <div className="flex flex-wrap gap-space-15">
                  {topTags.map(([tag, count]) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(tag)}
                        className={cx(
                          "inline-flex min-h-8 items-center gap-space-15 rounded-full border px-pad-sm text-fluid-xs transition-colors",
                          active ? activeControlClass : "border-border-strong text-ink-secondary hover:bg-surface-raised",
                        )}
                      >
                        <span>{tag}</span>
                        <span className="tabular-nums opacity-75">{num(count)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-component">
                <div className="flex flex-col gap-space-15">
                  <span className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">
                    Typ
                  </span>
                  <div className="flex flex-wrap gap-space-15">
                    {([
                      ["all", "Alle Typen"],
                      ["mod", "Mods"],
                      ["theme", "Themes"],
                      ["other", "Tools & Sonstiges"],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={modKind === key}
                        onClick={() => {
                          setModKind(key);
                          setPage(1);
                        }}
                        className={cx(
                          "inline-flex min-h-8 items-center rounded-full border px-pad-sm text-fluid-xs transition-colors",
                          modKind === key ? activeControlClass : "border-border-strong text-ink-secondary hover:bg-surface-raised",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-space-15">
                  <span className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">
                    Qualität & Merkliste
                  </span>
                  <div className="flex flex-wrap gap-space-15">
                    {([
                      ["all", "Alle"],
                      ["with-logo", "Mit Titelbild"],
                      ["high", "Qualität ≥ 75"],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={qualityFilter === key && !savedOnly}
                        onClick={() => {
                          setQualityFilter(key);
                          setSavedOnly(false);
                          setPage(1);
                        }}
                        className={cx(
                          "inline-flex min-h-8 items-center rounded-full border px-pad-sm text-fluid-xs transition-colors",
                          qualityFilter === key && !savedOnly ? activeControlClass : "border-border-strong text-ink-secondary hover:bg-surface-raised",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={savedOnly}
                      onClick={() => {
                        setSavedOnly((prev) => !prev);
                        setPage(1);
                      }}
                      className={cx(
                        "inline-flex min-h-8 items-center gap-row-sm rounded-full border px-pad-sm text-fluid-xs transition-colors",
                        savedOnly ? activeControlClass : "border-border-strong text-ink-secondary hover:bg-surface-raised",
                      )}
                    >
                      <Bookmark className="size-3.5" aria-hidden />
                      Merkliste ({bookmarks.length})
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-row-md border-t border-border pt-component text-fluid-xs text-ink-muted">
              <span className="tabular-nums">{num(filteredMods.length)} Ergebnisse</span>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex min-h-8 items-center gap-space-15 rounded-lg border border-border-strong px-pad-sm font-medium text-ink hover:bg-surface-raised"
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                  <span>Filter zurücksetzen</span>
                </button>
              )}
            </div>
          </Card>
        )}

        {/* Mehrfachauswahl-Aktionsleiste */}
        {selectMode && (
          <Card className="flex flex-wrap items-center justify-between gap-row-md border-accent/45 bg-accent-soft/20 px-pad-md py-row-md shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center gap-row-md text-fluid-xs font-semibold text-ink">
              <span className="inline-flex items-center gap-space-15 text-accent">
                <Check className="size-4" aria-hidden />
                {selectedIds.length} ausgewählt
              </span>
              <button
                type="button"
                onClick={() => {
                  const pageIds = visibleMods.map((mod) => mod.id);
                  setSelectedIds((prev) => [...new Set([...prev, ...pageIds])]);
                }}
                className="min-h-8 rounded-md border border-border-strong bg-surface px-row-md font-medium text-ink hover:bg-surface-raised"
              >
                Seite auswählen
              </button>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="min-h-8 rounded-md border border-border-strong bg-surface px-row-md font-medium text-ink-secondary hover:text-ink"
                >
                  Auswahl aufheben
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-row-md text-fluid-xs">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={toggleSaveSelected}
                className="inline-flex min-h-8 items-center gap-space-15 rounded-md border border-border-strong bg-surface px-pad-sm font-medium text-ink hover:bg-surface-raised disabled:opacity-50"
              >
                <Bookmark className="size-3.5" aria-hidden />
                <span>{allSelectedBookmarked ? "Aus Merkliste entfernen" : "Merken"}</span>
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={copySelectedIds}
                className="inline-flex min-h-8 items-center gap-space-15 rounded-md border border-border-strong bg-surface px-pad-sm font-medium text-ink hover:bg-surface-raised disabled:opacity-50"
              >
                <Copy className="size-3.5" aria-hidden />
                <span>{copiedFeedback ? "Kopiert" : "Mod-IDs kopieren"}</span>
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={exportSelectedJson}
                className="inline-flex min-h-8 items-center gap-space-15 rounded-md bg-accent px-pad-sm font-semibold text-accent-ink hover:brightness-105 disabled:opacity-50"
              >
                <Download className="size-3.5" aria-hidden />
                <span>Modlist JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectMode(false);
                  setSelectedIds([]);
                }}
                className="min-h-8 rounded-md px-row-md text-ink-secondary hover:bg-surface hover:text-ink"
              >
                Auswahl beenden
              </button>
            </div>
          </Card>
        )}
      </section>

      {/* Ergebnisse / Fehler / Leer */}
      {fetchError ? (
        <Card className="border-warning/40 p-pad-md">
          <h2 className="text-fluid-lg font-semibold">
            {isModpackCatalog ? "Live-Modpacks gerade nicht erreichbar" : "Live-Mods gerade nicht erreichbar"}
          </h2>
          <p className="mt-row-sm text-fluid-sm text-ink-secondary">{fetchError}</p>
          <p className="mt-row-sm text-fluid-xs text-ink-muted">
            {isModpackCatalog
              ? "Bismut-Demo-Modpacks werden nicht als Vintage-ModDB-Einträge ausgegeben."
              : "Hier werden bewusst keine Demo-Projekte als echte Mods angezeigt."}
          </p>
          <a
            href="https://mods.vintagestory.at/mods"
            target="_blank"
            rel="noreferrer"
            className="mt-row-md inline-flex items-center gap-row-sm text-fluid-sm font-semibold text-accent hover:underline"
          >
            Offizielle ModDB öffnen <ArrowUpRight className="size-4" aria-hidden />
          </a>
        </Card>
      ) : filteredMods.length === 0 ? (
        <Card className="p-pad-md">
          <h2 className="text-fluid-lg font-semibold">Keine Live-Treffer</h2>
          <p className="mt-row-sm text-fluid-sm text-ink-secondary">
            {search.trim()
              ? `Für „${search.trim()}“ wurden keine Mods gefunden.`
              : side === "server"
                ? "Keine Server-only-Mods im Live-Bestand."
                : side === "installable"
                  ? "Keine für Server installierbaren Mods im Live-Bestand."
                  : "Es wurden keine Mods gefunden."}
          </p>
          {(activeFilterCount > 0 || search.trim()) && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-row-md inline-flex min-h-9 items-center gap-space-15 rounded-lg border border-border-strong px-pad-sm text-fluid-xs font-semibold text-ink hover:bg-surface-raised"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              <span>Filter zurücksetzen</span>
            </button>
          )}
        </Card>
      ) : (
        <section aria-label={resultsLabel} className={view === "list" ? undefined : "catalog-scope"}>
          {serverGrouped ? (
            <div className="flex flex-col gap-section">
              {groups.map((group, index) => (
                <section key={group.key} aria-labelledby={`server-group-${group.key}`}>
                  <div className="mb-gap-card flex flex-wrap items-baseline gap-x-component gap-y-row-sm">
                    <GroupHeading id={`server-group-${group.key}`} className="display-title text-fluid-lg font-bold leading-[var(--lh-tight)]">
                      {group.label}
                    </GroupHeading>
                    <span className="text-fluid-xs tabular-nums text-ink-muted">{num(group.mods.length)}</span>
                    {index === 0 && (
                      <Link href="/collections" className="ml-auto text-fluid-xs font-semibold text-accent hover:underline">
                        Kollektionen ↗
                      </Link>
                    )}
                  </div>
                  <ul className={gridClass}>
                    {group.mods.map((mod) => (
                      <LiveModCard
                        key={mod.id}
                        mod={mod}
                        serverContext={serverContext}
                        activeCategory={serverCategory}
                        variant={view === "list" ? "row" : view === "8" ? "compact" : "default"}
                        showMeta={layers.meta}
                        showAuthor={layers.author}
                        showTags={layers.tags}
                        selectable={selectMode}
                        selected={selectedSet.has(mod.id)}
                        onToggleSelect={toggleSelectMod}
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <>
              <h2 className="sr-only">{resultsLabel}</h2>
              <ul className={gridClass}>
                {visibleMods.map((mod) => (
                  <LiveModCard
                    key={mod.id}
                    mod={mod}
                    variant={view === "list" ? "row" : view === "8" ? "compact" : "default"}
                    showMeta={layers.meta}
                    showAuthor={layers.author}
                    showTags={layers.tags}
                    selectable={selectMode}
                    selected={selectedSet.has(mod.id)}
                    onToggleSelect={toggleSelectMod}
                  />
                ))}
              </ul>
            </>
          )}

          {pages > 1 && (
            <nav className="mt-gap-card flex flex-wrap items-center justify-center gap-row-md" aria-label="Live-Mod-Seiten">
              {safePage > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setPage(1);
                    syncUrlClient({ page: 1 });
                  }}
                  className="rounded-lg border border-border px-pad-sm py-row-md text-fluid-sm hover:bg-surface-raised"
                >
                  Erste
                </button>
              )}
              {safePage > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const prev = safePage - 1;
                    setPage(prev);
                    syncUrlClient({ page: prev });
                  }}
                  className="rounded-lg border border-border px-pad-sm py-row-md text-fluid-sm hover:bg-surface-raised"
                >
                  Zurück
                </button>
              )}
              <span className="text-fluid-xs tabular-nums text-ink-muted">
                Seite {safePage} von {pages} · {num(filteredMods.length)} Ergebnisse
              </span>
              {safePage < pages && (
                <button
                  type="button"
                  onClick={() => {
                    const next = safePage + 1;
                    setPage(next);
                    syncUrlClient({ page: next });
                  }}
                  className="rounded-lg border border-border px-pad-sm py-row-md text-fluid-sm hover:bg-surface-raised"
                >
                  Nächste
                </button>
              )}
              {safePage < pages && (
                <button
                  type="button"
                  onClick={() => {
                    setPage(pages);
                    syncUrlClient({ page: pages });
                  }}
                  className="rounded-lg border border-border px-pad-sm py-row-md text-fluid-sm hover:bg-surface-raised"
                >
                  Letzte
                </button>
              )}
            </nav>
          )}
        </section>
      )}
    </div>
  );
}
