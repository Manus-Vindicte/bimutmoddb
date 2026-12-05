import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, Download, MessageSquare, Search, UsersRound } from "lucide-react";
import {
  listVintageModpacks,
  listVintageMods,
  searchVintageModpacks,
  searchVintageMods,
  type VintageModSort,
  type VintageSideScope,
} from "@/services/vintage-moddb";
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import { analyzeVintageMod } from "@/services/mod-quality";
import { Badge, Card, SectionHeading, cx } from "@/ui/primitives";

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
  query: { q?: string; sort?: string; page?: string; side?: string };
}) {
  const isModpackCatalog = mode === "modpacks";
  const search = (query.q ?? "").trim();
  const sort = SORTS.some((option) => option.value === query.sort)
    ? query.sort as VintageModSort
    : "trendingpoints";
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  // Server-Mods leben im eigenen Scope; der Hauptkatalog zeigt sie nicht.
  // "installable" = alles, was ein Server tatsächlich installieren kann
  // (server-only + both) — für Server-Betreiber die praktisch relevante Liste.
  const sideScope: VintageSideScope = query.side === "server" ? "server" : query.side === "installable" ? "installable" : "player";
  const result = isModpackCatalog
    ? search.length > 0 ? await searchVintageModpacks(search, sort) : await listVintageModpacks(sort)
    : search.length > 0 ? await searchVintageMods(search, sort, sideScope) : await listVintageMods(sort, sideScope);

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

      <Card className="mb-gap-card p-pad-md">
        <form action={basePath} method="get" className="flex flex-col gap-row-md sm:flex-row">
            <label htmlFor="live-mod-search" className="sr-only">{isModpackCatalog ? "Modpacks durchsuchen" : "Mods durchsuchen"}</label>
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input id="live-mod-search" name="q" type="search" minLength={2} maxLength={100} defaultValue={search}
              placeholder={isModpackCatalog ? "Echte Modpacks suchen …" : "Echte Mods suchen …"} className="w-full rounded-lg border border-border-strong bg-surface-raised py-2.5 pl-10 pr-3 text-fluid-sm outline-none focus:border-accent" />
            <input type="hidden" name="sort" value={sort} />
            {sideScope !== "player" && <input type="hidden" name="side" value={sideScope} />}
          </div>
          <button type="submit" className="rounded-lg bg-accent px-4 py-2.5 text-fluid-sm font-semibold text-accent-ink hover:brightness-105">Live suchen</button>
        </form>
        <div className="mt-row-md flex flex-wrap items-center justify-between gap-row-md">
          <p className="text-fluid-xs text-ink-muted">{isModpackCatalog ? "Vintage ModDB · offizieller Modpack-Tag · read-only" : "Offizieller Read-only-Katalog · keine erfundenen Community-Wertungen"}</p>
          <Link href={isModpackCatalog ? "/modpacks" : "/mods?source=community"} className="text-fluid-xs text-ink-muted underline-offset-2 hover:text-accent hover:underline">
            {isModpackCatalog ? "Bismut-Modpacks ansehen" : "Bismut-Community-Demo ansehen"}
          </Link>
        </div>
      </Card>

      <div className="mb-row-lg flex flex-wrap items-center gap-row-sm" aria-label="Katalog-Bereich">
        {!isModpackCatalog && (
          <>
            <Link href={makeHref(basePath, query, { side: undefined, page: undefined })}
              aria-current={sideScope === "player" ? "page" : undefined}
              className={cx("rounded-full border px-3 py-1.5 text-fluid-xs font-semibold transition-colors", sideScope === "player" ? "border-transparent bg-accent text-accent-ink" : "border-border-strong text-ink-secondary hover:bg-surface-raised")}>
              Mods
            </Link>
            <Link href={makeHref(basePath, query, { side: "server", page: undefined })}
              aria-current={sideScope === "server" ? "page" : undefined}
              className={cx("rounded-full border px-3 py-1.5 text-fluid-xs font-semibold transition-colors", sideScope === "server" ? "border-transparent bg-accent text-accent-ink" : "border-border-strong text-ink-secondary hover:bg-surface-raised")}>
              Nur Server-Mods
            </Link>
            <Link href={makeHref(basePath, query, { side: "installable", page: undefined })}
              aria-current={sideScope === "installable" ? "page" : undefined}
              className={cx("rounded-full border px-3 py-1.5 text-fluid-xs font-semibold transition-colors", sideScope === "installable" ? "border-transparent bg-accent text-accent-ink" : "border-border-strong text-ink-secondary hover:bg-surface-raised")}>
              Für Server installierbar
            </Link>
            <span aria-hidden className="hidden h-5 w-px bg-border sm:block" />
          </>
        )}
        {SORTS.map((option) => (
          <Link key={option.value} href={makeHref(basePath, query, { sort: option.value, page: undefined })}
            aria-current={sort === option.value ? "page" : undefined}
            className={cx("rounded-full border px-3 py-1.5 text-fluid-xs transition-colors", sort === option.value ? "border-transparent bg-accent text-accent-ink" : "border-border-strong text-ink-secondary hover:bg-surface-raised")}>
            {option.label}
          </Link>
        ))}
      </div>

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
              ? `Für „${search}“ wurden keine ${isModpackCatalog ? "Modpack-Einträge" : sideScope === "server" ? "Server-Mods" : "Mods"} gefunden.`
              : sideScope === "server"
                ? "In den aktuellen Top-Ergebnissen sind keine Server-Mods gelistet."
                : "Es wurden keine Mods gefunden."}
          </p>
        </Card>
      ) : (
        <LiveResults mods={result.data} search={search} sort={sort} basePath={basePath} query={query} page={page} isModpackCatalog={isModpackCatalog} sideScope={sideScope} />
      )}
    </div>
  );
}

function LiveResults({ mods, search, sort, basePath, query, page, isModpackCatalog, sideScope }: {
  mods: VintageModSummary[];
  search: string;
  sort: VintageModSort;
  basePath: string;
  query: { q?: string; sort?: string; page?: string; side?: string };
  page: number;
  isModpackCatalog: boolean;
  sideScope: VintageSideScope;
}) {
  const pages = Math.max(1, Math.ceil(mods.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const visible = mods.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const sortLabel = SORTS.find((option) => option.value === sort)?.label ?? SORTS[0].label;

  return (
    <section aria-labelledby="live-mod-results">
      <div className="mb-row-lg flex flex-wrap items-end justify-between gap-row-md">
        <div>
          <p className="eyebrow">Quelle: Vintage Story ModDB · Live</p>
          <h2 id="live-mod-results" className="display-title text-fluid-2xl font-bold">
            {search ? `Treffer für „${search}“` : isModpackCatalog ? "Echte Modpacks entdecken" : sideScope === "server" ? "Echte Server-Mods (nur Server) entdecken" : sideScope === "installable" ? "Für Server installierbar entdecken" : "Echte Mods entdecken"}
          </h2>
        </div>
        <Badge tone="success">{mods.length === 40 ? "Top 40" : `${mods.length} ${isModpackCatalog ? "Modpacks" : sideScope === "server" ? "Nur-Server-Mods" : sideScope === "installable" ? "installierbare Mods" : "Mods"}`} · {sortLabel}</Badge>
      </div>

      <ul className="grid gap-gap-card grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
        {visible.map((mod) => <LiveModCard key={mod.id} mod={mod} />)}
      </ul>

      {pages > 1 && (
        <nav className="mt-gap-card flex items-center justify-center gap-row-md" aria-label="Live-Mod-Seiten">
          {safePage > 1 && <Link className="rounded-lg border border-border px-3 py-2 text-fluid-sm hover:bg-surface-raised" href={makeHref(basePath, query, { page: String(safePage - 1) })}>Zurück</Link>}
          <span className="text-fluid-xs text-ink-muted">Seite {safePage} von {pages} · Top 40 Ergebnisse</span>
          {safePage < pages && <Link className="rounded-lg border border-border px-3 py-2 text-fluid-sm hover:bg-surface-raised" href={makeHref(basePath, query, { page: String(safePage + 1) })}>Weiter</Link>}
        </nav>
      )}
    </section>
  );
}

function LiveModCard({ mod }: { mod: VintageModSummary; label?: string }) {
  const released = mod.lastReleased?.slice(0, 10) ?? "Release-Datum fehlt";
  const firstTag = mod.tags.find((tag) => tag.trim());
  return (
    <li className="min-w-0 list-none">
      <Card className="group relative flex flex-col overflow-hidden rounded-xl">
        {/* Cover ohne Zuschnitt: ModDB-Logos kommen in 1.5:1 und 1:1 —
            scharfesBild object-contain über unscharfem Blur-Backdrop. */}
        <div className="relative h-56 shrink-0 overflow-hidden bg-surface-raised">
          {mod.logoUrl ? (
            <>
              <Image
                src={mod.logoUrl}
                alt=""
                fill
                sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                unoptimized
                aria-hidden
                className="scale-110 object-cover opacity-50 blur-2xl"
              />
              {/* Normalisiertes Preview-Bild: gleichmäßiger inset Rahmen,
                  scharfes Bild vollständig (kein Zuschnitt) in jeder Karte. */}
              <div className="absolute inset-0 p-3">
                <Image
                  src={mod.logoUrl}
                  alt={`Cover von ${mod.name}`}
                  fill
                  sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                  unoptimized
                  className="object-contain drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
                />
              </div>
            </>
          ) : (
            <div aria-hidden className="absolute inset-0 grid place-items-center bg-gradient-to-br from-surface-raised via-surface to-[#0d1512]">
              <span className="text-fluid-4xl font-bold text-accent/60">{mod.name.slice(0, 1).toUpperCase()}</span>
            </div>
          )}
          <div className="pointer-events-none absolute right-3 top-3">
            <Badge tone="success">Live</Badge>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-pad-md pt-row-md">
          <p className="text-fluid-2xs font-medium uppercase tracking-wide text-ink-muted">von {mod.author}</p>
          <h3 className="display-title mt-1 text-fluid-lg font-bold uppercase leading-[var(--lh-tight)] tracking-wide">
            <Link href={`/vintage-mods/${mod.id}`} aria-label={`Moddetails zu ${mod.name}`} className="underline-offset-4 transition-colors group-hover:text-accent">
              {mod.name}
            </Link>
          </h3>
          <p className="mt-1.5 line-clamp-2 text-fluid-xs leading-relaxed text-ink-secondary">
            {mod.summary || "Keine Kurzbeschreibung auf der ModDB hinterlegt."}
          </p>
          <QualityBadges mod={mod} />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-surface-raised/60 px-pad-sm py-2 text-fluid-2xs text-ink-muted">
          {firstTag && (
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-1.5 py-0.5 font-medium text-ink-secondary">
              {firstTag}
            </span>
          )}
          <span className="ml-auto inline-flex items-center gap-1 tabular-nums"><Download className="size-3.5" aria-hidden />{mod.downloads.toLocaleString("de-DE")}</span>
          <span className="inline-flex items-center gap-1 tabular-nums" title="Follows"><UsersRound className="size-3.5" aria-hidden />{mod.follows.toLocaleString("de-DE")}</span>
          <span className="inline-flex items-center gap-1 tabular-nums" title="Kommentare"><MessageSquare className="size-3.5" aria-hidden />{mod.commentCount}</span>
          <a href={mod.originalUrl} target="_blank" rel="noreferrer" title={released} className="underline-offset-2 hover:text-accent hover:underline">Original ↗</a>
        </div>
      </Card>
    </li>
  );
}

function makeHref(basePath: string, query: { q?: string; sort?: string; page?: string; side?: string }, patch: { q?: string; sort?: string; page?: string | undefined; side?: string | undefined }) {
  const values = { ...query, ...patch };
  const params = new URLSearchParams();
  if (values.q) params.set("q", values.q);
  if (values.sort) params.set("sort", values.sort);
  if (values.page && values.page !== "1") params.set("page", values.page);
  if (values.side === "server" || values.side === "installable") params.set("side", values.side);
  const search = params.toString();
  return search ? `${basePath}?${search}` : basePath;
}

/**
 * Transparenz-Badges aus der Qualitätsanalyse (D-017). Nur starke, erklärbare
 * Signale auf der Karte: offengelegte KI-Nutzung und ein Bündel fehlender
 * Pflegeartefakte als "Wenig Pflegeinfos" — keine Vorverurteilung, Details auf
 * der Modseite. Heuristischer KI-Verdacht wird NICHT öffentlich als Badge gezeigt.
 */
function QualityBadges({ mod }: { mod: VintageModSummary }) {
  const analysis = analyzeVintageMod(mod);
  const badges: ReactNode[] = [];
  if (analysis.ai.disclosed) {
    badges.push(
      <Badge key="ai" tone="trust" title={analysis.ai.reasons.join(" ")}>
        KI-gestützt (offengelegt)
      </Badge>,
    );
  }
  if (analysis.effortBand === "low-effort-verdacht") {
    badges.push(
      <Badge key="effort" tone="warning" title={analysis.flags.map((f) => f.label).join("; ")}>
        Wenig Pflegeinfos
      </Badge>,
    );
  }
  if (!badges.length) return null;
  return <div className="mt-2 flex flex-wrap gap-1.5">{badges}</div>;
}
