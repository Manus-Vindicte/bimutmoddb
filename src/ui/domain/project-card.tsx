/**
 * Projekt-Karten in Featured / Standard / Compact / List (PT Wave 2.1).
 * Server-safe; Popularität transparent mit Herleitungshinweis (D-008).
 */
import Link from "next/link";
import type { ProjectSummary } from "@/contracts/project";
import { categoryLabel, FIXTURE_USERS } from "@/fixtures/registry";
import { Avatar, ProjectCover } from "@/ui/media";
import { Badge, Card, ProgressBar, cx } from "@/ui/primitives";
import { Download, Star, Flame } from "lucide-react";

function kindHref(kind: ProjectSummary["kind"]) {
  return kind === "mod" ? "mods" : kind === "modpack" ? "modpacks" : "collections";
}

function ownerName(id: string) {
  return FIXTURE_USERS.find((u) => u.id === id)?.displayName ?? id;
}
function ownerHandle(id: string) {
  return FIXTURE_USERS.find((u) => u.id === id)?.handle ?? id;
}

export function ProjectCard({ p, variant = "standard" }: { p: ProjectSummary; variant?: "featured" | "standard" | "compact" | "list" }) {
  const href = `/${kindHref(p.kind)}/${p.slug}`;
  const owner = FIXTURE_USERS.find((u) => u.id === p.ownerId);
  const pct = p.positiveRate === null ? null : Math.round(p.positiveRate * 100);

  if (variant === "list") {
    return (
      <Card as="li" className="flex flex-wrap items-center gap-row-md px-pad-sm py-row-md">
        <Link href={href} className="w-24 shrink-0"><ProjectCover hue={p.coverHue} label={p.name} variant="compact" /></Link>
        <div className="min-w-48 flex-1">
          <Link href={href} className="font-semibold text-fluid-base hover:text-accent">{p.name}</Link>
          <p className="mt-0.5 line-clamp-1 text-fluid-xs text-ink-secondary">{p.summary}</p>
        </div>
        <KindBadge kind={p.kind} />
        <Stat value={p.downloads.toLocaleString("de-DE")} icon={<Download className="size-3.5" />} label="Downloads" />
        <Stat value={p.reviewCount.toLocaleString("de-DE")} icon={<Star className="size-3.5" />} label="Reviews" />
        <div className="w-32 shrink-0"><PopularityMeter p={p} /></div>
      </Card>
    );
  }

  if (variant === "compact") {
    return (
      <Link href={href} className="flex items-center gap-row-md rounded-md p-1.5 hover:bg-surface-raised">
        <div className="w-16 shrink-0"><ProjectCover hue={p.coverHue} label={p.name} variant="compact" /></div>
        <div className="min-w-0">
          <div className="truncate text-fluid-sm font-medium">{p.name}</div>
          <div className="text-fluid-2xs text-ink-muted">{p.downloads.toLocaleString("de-DE")} DL · {pct === null ? "Cold Start" : `${pct} % +`} · {p.kind}</div>
        </div>
      </Link>
    );
  }

  return (
    <Card as="li" className={cx("group flex flex-col overflow-hidden", variant === "featured" && "sm:col-span-2")}>
      <Link href={href} aria-label={p.name}>
        <ProjectCover hue={p.coverHue} label={p.name} variant={variant === "featured" ? "featured" : "standard"} />
      </Link>
      <div className="flex flex-1 flex-col gap-row-md p-pad-sm">
        <div className="flex items-start justify-between gap-row-sm">
          <div className="min-w-0">
            <Link href={href} className="block truncate text-fluid-base font-semibold group-hover:text-accent">{p.name}</Link>
            <div className="mt-0.5 flex items-center gap-1.5 text-fluid-2xs text-ink-muted">
              {owner && (
                <>
                  <Avatar hue={owner.avatarHue} name={owner.displayName} size={16} />
                  <Link href={`/u/${ownerHandle(p.ownerId)}`} className="hover:text-ink">{ownerName(p.ownerId)}</Link>
                </>
              )}
              {p.teamId && <span>· Team</span>}
            </div>
          </div>
          <KindBadge kind={p.kind} />
        </div>

        <p className={cx("text-fluid-sm text-ink-secondary", variant === "featured" ? "line-clamp-3" : "line-clamp-2")}>{p.summary}</p>

        <div className="mt-auto space-y-row-md">
          <div className="flex flex-wrap gap-1">
            {p.categories.slice(0, 2).map((c) => (
              <Badge key={c} tone="neutral">{categoryLabel(c)}</Badge>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-row-lg text-fluid-2xs text-ink-muted">
            <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden />{p.downloads.toLocaleString("de-DE")}</span>
            <span className="inline-flex items-center gap-1"><Star className="size-3.5" aria-hidden />{p.reviewCount}</span>
            {pct === null ? <Badge tone="warning">Cold Start</Badge> : <Badge tone="success">{pct} % positiv</Badge>}
            <span>· {p.updatedAt}</span>
          </div>
          <PopularityMeter p={p} />
        </div>
      </div>
    </Card>
  );
}

export function KindBadge({ kind }: { kind: ProjectSummary["kind"] }) {
  const label = kind === "mod" ? "Mod" : kind === "modpack" ? "Modpack" : "Kollektion";
  return <Badge tone={kind === "mod" ? "accent" : kind === "modpack" ? "ore" : "trust"}>{label}</Badge>;
}

function Stat({ value, icon, label }: { value: string; icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-fluid-2xs text-ink-muted" title={label}>
      {icon}{value}
    </span>
  );
}

export function PopularityMeter({ p }: { p: ProjectSummary }) {
  return (
    <div title={p.popularityNote} className="w-full">
      <div className="mb-1 flex items-center justify-between text-fluid-2xs text-ink-muted">
        <span className="inline-flex items-center gap-1"><Flame className="size-3" aria-hidden /> Beliebtheit {p.popularity}</span>
        <span>{p.popularityNote}</span>
      </div>
      <ProgressBar value={p.popularity} label="Beliebtheit" />
    </div>
  );
}
