/**
 * Projekt-Karten in Featured / Standard / Compact / List (PT Wave 2.1).
 * Server-safe; Popularität transparent mit Herleitungshinweis (D-008).
 * Motion-Fluid Portfolio Layer (D-015): Spotlight, Hover-Lift & Media-Zoom.
 */
import Link from "next/link";
import type { ProjectSummary } from "@/contracts/project";
import { categoryLabel, FIXTURE_USERS } from "@/fixtures/registry";
import { ProjectCover } from "@/ui/media";
import { Badge, ProgressBar, cx } from "@/ui/primitives";
import { SpotlightBox } from "@/ui/motion";
import { ArrowUpRight, Download, Star, Flame } from "lucide-react";

function kindHref(kind: ProjectSummary["kind"]) {
  return kind === "mod" ? "mods" : kind === "modpack" ? "modpacks" : "collections";
}

function ownerName(id: string) {
  return FIXTURE_USERS.find((u) => u.id === id)?.displayName ?? id;
}

export function ProjectCard({ p, variant = "standard", rank }: { p: ProjectSummary; variant?: "featured" | "standard" | "compact" | "list"; rank?: number }) {
  const href = `/${kindHref(p.kind)}/${p.slug}`;
  const pct = p.positiveRate === null ? null : Math.round(p.positiveRate * 100);

  if (variant === "list") {
    return (
      <SpotlightBox as="li" data-project-kind={p.kind} className={cx("group flex flex-wrap items-center gap-row-md rounded-xl border border-border border-l-4 bg-surface px-pad-sm py-row-md shadow-[var(--shadow-card)]", kindStripe(p.kind))}>
        <Link href={href} className="w-24 shrink-0 overflow-hidden rounded-md">
          <ProjectCover hue={p.coverHue} label={p.name} variant="compact" />
        </Link>
        <div className="min-w-48 flex-1">
          <Link href={href} className="inline-flex items-center gap-1 font-semibold text-fluid-base transition-colors group-hover:text-accent">
            <span>{p.name}</span>
            <ArrowUpRight className="size-3.5 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" aria-hidden />
          </Link>
          <p className="mt-0.5 line-clamp-1 text-fluid-xs text-ink-secondary">{p.summary}</p>
        </div>
        <KindBadge kind={p.kind} />
        <Stat value={p.downloads.toLocaleString("de-DE")} icon={<Download className="size-3.5" />} label="Downloads" />
        <Stat value={p.reviewCount.toLocaleString("de-DE")} icon={<Star className="size-3.5" />} label="Reviews" />
        <div className="w-36 shrink-0"><PopularityMeter p={p} /></div>
      </SpotlightBox>
    );
  }

  if (variant === "compact") {
    return (
      <li data-project-kind={p.kind} className="relative min-w-0 list-none">
        {rank !== undefined && (
          <span aria-hidden="true" className="absolute left-3 top-1/2 z-10 grid size-6 -translate-y-1/2 place-items-center rounded-full border border-border bg-surface/95 text-fluid-2xs font-bold tabular-nums shadow-sm">
            #{rank}
          </span>
        )}
        <Link
          href={href}
          className={cx(
            "fluid-press group flex items-center gap-row-md rounded-xl border border-transparent border-l-4 p-2 transition-colors hover:border-border hover:bg-surface-raised hover:!border-l-accent",
            kindStripe(p.kind),
            rank !== undefined && "pl-10",
          )}
        >
          <div className="w-16 shrink-0 overflow-hidden rounded-md">
            <ProjectCover hue={p.coverHue} label={p.name} variant="compact" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 truncate text-fluid-sm font-semibold transition-colors group-hover:text-accent">
              <span className="truncate">{p.name}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 tabular-nums text-fluid-2xs text-ink-muted">
              <span>{p.downloads.toLocaleString("de-DE")} Downloads</span>
              <span aria-hidden>·</span>
              <span>{pct === null ? "Noch nicht bewertet" : `${pct} % positiv`}</span>
              <KindBadge kind={p.kind} />
            </div>
          </div>
          <ArrowUpRight className="size-4 shrink-0 text-ink-muted opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-accent" aria-hidden />
        </Link>
      </li>
    );
  }

  // Bildfüllende Karte (Owner-Richtung, Referenz "Mod-Card"): Cover dominiert,
  // Autor/Titel/Beschreibung als Overlay auf dem Bild, kompakte Stats-Leiste
  // unten. Popularitäts-Transparenz (D-008) bleibt als Tooltip erhalten.
  const isFeatured = variant === "featured";
  return (
    <SpotlightBox
      as="li"
      data-project-kind={p.kind}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-card)]"
    >
      <div className="relative min-h-[13.5rem] flex-1 overflow-hidden">
        <ProjectCover hue={p.coverHue} label={p.name} variant="fullbleed" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />

        <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5">
          {isFeatured && (
            <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
              Redaktionell
            </span>
          )}
          <span className="rounded-full bg-black/45 backdrop-blur-md">
            <KindBadge kind={p.kind} />
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-pad-md pt-10">
          <p className="text-fluid-2xs font-medium uppercase tracking-wide text-white/70">
            {ownerName(p.ownerId)}{p.teamId ? " · Team" : ""}
          </p>
          <h3 className="display-title mt-1 text-fluid-xl font-bold uppercase leading-[var(--lh-tight)] tracking-wide text-white">
            <Link href={href} className="transition-colors group-hover:text-white group-hover:underline decoration-white/40 underline-offset-4">
              {p.name}
            </Link>
          </h3>
          <p className={cx("mt-1.5 text-fluid-xs leading-relaxed text-white/80", isFeatured ? "line-clamp-3" : "line-clamp-2")}>{p.summary}</p>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 bg-[#0d1512]/90 px-pad-sm py-2 text-fluid-2xs text-white/75"
        title={p.popularityNote}
      >
        {p.categories[0] && (
          <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 font-medium text-white/90">
            {categoryLabel(p.categories[0])}
          </span>
        )}
        <span className="ml-auto inline-flex items-center gap-1 tabular-nums"><Download className="size-3.5" aria-hidden />{p.downloads.toLocaleString("de-DE")}</span>
        <span className="inline-flex items-center gap-1 tabular-nums"><Star className="size-3.5" aria-hidden />{p.reviewCount}</span>
        {pct === null
          ? <span className="rounded-md border border-white/20 px-1.5 py-0.5 tabular-nums text-white/70">Neu</span>
          : <span className="rounded-md bg-accent px-1.5 py-0.5 font-semibold tabular-nums text-accent-ink">{pct} %</span>}
        {p.gameVersions[0] && <span className="tabular-nums text-white/55">{p.gameVersions[0]}</span>}
      </div>
    </SpotlightBox>
  );
}

function kindStripe(kind: ProjectSummary["kind"]) {
  return kind === "mod" ? "border-l-accent" : kind === "modpack" ? "border-l-ore" : "border-l-trust";
}

export function KindBadge({ kind }: { kind: ProjectSummary["kind"] }) {
  const label = kind === "mod" ? "Mod" : kind === "modpack" ? "Modpack" : "Kollektion";
  return <Badge tone={kind === "mod" ? "accent" : kind === "modpack" ? "ore" : "trust"}>{label}</Badge>;
}

function Stat({ value, icon, label }: { value: string; icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 tabular-nums text-fluid-2xs text-ink-muted" title={label}>
      {icon}{value}
    </span>
  );
}

export function PopularityMeter({ p }: { p: ProjectSummary }) {
  return (
    <div title={p.popularityNote} className="w-full">
      <div className="mb-1 flex items-center justify-between gap-2 tabular-nums text-fluid-2xs text-ink-muted">
        <span className="inline-flex items-center gap-1 font-medium text-ink-secondary"><Flame className="size-3 text-ore" aria-hidden /> {p.popularity}</span>
        <span className="truncate">{p.popularityNote}</span>
      </div>
      <ProgressBar value={p.popularity} label="Beliebtheit" />
    </div>
  );
}
