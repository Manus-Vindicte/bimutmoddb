/** Gemeinsame Projektkarte für Discovery, Raster und Liste. */
import { classifyServerMod, serverCategories, type ServerCategory } from "@/services/server-categories";
import Link from "next/link";
import { ArrowUpRight, Check, Clock, Download, MessageSquare, UsersRound } from "lucide-react";
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import { analyzeVintageMod } from "@/services/mod-quality";
import { buildMediaProxyPath } from "@/services/media-url";
import { ModFallbackCover } from "@/ui/domain/mod-fallback-cover";
import { sideLabel } from "@/ui/domain/mod-side-label";
import { Badge, Card, cx } from "@/ui/primitives";
import type { Locale } from "@/contracts/common";
import { translate } from "@/i18n/dictionary";

/**
 * Relative Aktualisierung aus `lastreleased` ("YYYY-MM-DD HH:MM:SS").
 * Ohne Zeitstempel bleibt das Datum sichtbar; nie eine erfundene Zeitangabe.
 */
export function relativeReleased(value: string | null, now: Date = new Date(), locale: Locale = "de"): string {
  if (!value) return translate(locale, "card.releaseMissing");
  const time = Date.parse(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
  if (Number.isNaN(time)) return value.slice(0, 10);
  const hours = Math.max(0, (now.getTime() - time) / 3_600_000);
  if (hours < 1) return translate(locale, "card.relJustNow");
  if (hours < 24) return translate(locale, "card.relHours", { n: Math.round(hours) });
  const days = hours / 24;
  if (days < 30) return translate(locale, "card.relDays", { n: Math.round(days) });
  const months = days / 30.44;
  if (months < 12) return translate(locale, "card.relMonths", { n: Math.round(months) });
  return translate(locale, "card.relYears", { n: Math.max(1, Math.round(months / 12)) });
}

export function LiveModCard({
  mod,
  variant = "default",
  className,
  serverContext,
  activeCategory,
  locale = "de",
  showMeta = true,
  showAuthor = true,
  showTags = true,
  areaBadge,
  selectable = false,
  selected = false,
  onToggleSelect,
}: {
  serverContext?: boolean;
  activeCategory?: ServerCategory;
  locale?: Locale;
  mod: VintageModSummary;
  variant?: "default" | "compact" | "row";
  className?: string;
  showMeta?: boolean;
  showAuthor?: boolean;
  showTags?: boolean;
  areaBadge?: string;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (modId: number) => void;
}) {
  const num = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "de-DE");
  const evidence = serverContext ? classifyServerMod(mod) : [];
  const primary = evidence.find(hit => hit.category === activeCategory) ?? evidence[0];
  const compact = variant === "compact";
  const row = variant === "row";
  const released = mod.lastReleased?.slice(0, 10) ?? translate(locale, "card.releaseDateMissing");
  const tags = mod.tags.map((tag) => tag.trim()).filter(Boolean).slice(0, compact ? 0 : 2);
  const logoSrc = mod.logoUrl ? buildMediaProxyPath(mod.logoUrl) : "";

  const cardInner = (
    <>
      {/* Cover ohne Zuschnitt und ohne Weichzeichner (D-054): Die ModDB
          verlangt 480×320 oder 480×480 px, Legacy-Logos haben beliebige
          Maße. Die 3:2-Fläche bleibt, das Logo sitzt scharf auf einer
          ruhigen Token-Fläche. */}
      <div className={cx("relative aspect-[3/2] w-full shrink-0 overflow-hidden border-b border-border bg-gradient-to-br from-surface-raised via-surface to-surface-raised", row && "sm:w-56 sm:border-b-0 sm:border-r")}>
        {logoSrc ? (
          // Kein next/image ueber den /media-Proxy: Der Optimizer lehnt
          // relative Proxy-URLs ab (Live: Vorschau fehlte, 400/502, D-072).
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoSrc}
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-contain"
          />
        ) : (
          <ModFallbackCover mod={mod} variant="card" locale={locale} />
        )}
        {areaBadge && !selectable && (
          <span
            className="absolute left-2.5 top-2.5 z-10 inline-flex items-center rounded-full border border-border-strong bg-surface/90 px-2.5 py-row-xs text-fluid-2xs font-semibold text-ink shadow-sm backdrop-blur-sm"
          >
            {areaBadge}
          </span>
        )}
        {selectable && (
          <span
            aria-hidden
            className={cx(
              "absolute left-2.5 top-2.5 z-10 grid size-6 place-items-center rounded-md border shadow-sm transition-colors",
              selected
                ? "border-accent bg-accent text-accent-ink"
                : "border-border-strong bg-surface/90 text-transparent backdrop-blur-sm",
            )}
          >
            <Check className="size-3.5 stroke-[2.5]" />
          </span>
        )}
      </div>

      <div className={cx("flex min-w-0 flex-1 flex-col text-left", compact ? "p-pad-sm pt-row-md" : "p-pad-md pt-row-md")}>
        <h3 className={cx("display-title line-clamp-2 break-words font-bold leading-tight group-hover:text-accent", compact ? "text-fluid-base" : "text-fluid-lg")}>{mod.name}</h3>
        {showAuthor && <p className="mt-row-sm truncate text-fluid-xs text-ink-secondary">{mod.author}</p>}
        {!compact && (
          <>
            {showMeta && mod.summary && <p className="mt-row-md line-clamp-2 break-words text-fluid-xs text-ink-secondary">{mod.summary}</p>}
            {showTags && (
              <div className="mt-auto flex flex-wrap items-center gap-row-md pt-component text-fluid-2xs text-ink-secondary">
                <span className="font-semibold text-accent">{sideLabel(mod.side, locale)}</span>
                {tags.map((tag, index) => <span className="max-w-full truncate" key={index}>{tag}</span>)}
              </div>
            )}
            {showMeta && <QualityBadges mod={mod} locale={locale} />}
          </>
        )}
      </div>
    </>
  );

  return (
    <li className={cx("min-w-0 list-none", className)}>
      <Card className={cx(
        "mod-tile group relative flex h-full flex-col overflow-hidden rounded-xl transition-colors",
        selectable && selected && "border-accent bg-accent-soft/15 ring-2 ring-accent/50",
      )}>
        {selectable ? (
          <button
            type="button"
            aria-pressed={selected}
            aria-label={`${mod.name} ${selected ? "abwählen" : "auswählen"}`}
            onClick={() => onToggleSelect?.(mod.id)}
            className={cx("flex min-w-0 flex-1 cursor-pointer flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent", row && "sm:flex-row sm:items-stretch")}
          >
            {cardInner}
          </button>
        ) : (
          <Link
            href={`/vintage-mods/${mod.id}`}
            className={cx("flex min-w-0 flex-1 flex-col", row && "sm:flex-row sm:items-stretch")}
          >
            {cardInner}
          </Link>
        )}
        {primary && (
          <details className="border-t border-border px-pad-sm py-2 text-fluid-xs">
            <summary className="cursor-pointer text-accent">
              {serverCategories[primary.category]} · {primary.source === "Tag" ? translate(locale, "card.tagSource") : translate(locale, "card.suggestion")}
              {evidence.length > 1 && <span> +{evidence.length - 1}</span>}
            </summary>
            <ul className="mt-row-sm space-y-1 text-ink-secondary">
              {evidence.map(hit => (
                <li key={hit.category}>
                  {serverCategories[hit.category]} · {hit.source === "Tag" ? translate(locale, "card.tagSource") : translate(locale, "card.suggestionFrom", { source: hit.source })} „{hit.match}“
                </li>
              ))}
            </ul>
          </details>
        )}

        {(showMeta || selectable) && (
          <div className="mt-auto flex min-h-10 flex-wrap items-center gap-x-component gap-y-row-sm border-t border-border px-pad-sm py-row-md text-fluid-2xs text-ink-muted">
            {showMeta && (
              <>
                <span className="inline-flex items-center gap-row-sm tabular-nums" title={translate(locale, "card.downloadsTitle")}><Download className="size-3.5" aria-hidden />{num(mod.downloads)}</span>
                {!compact && <>
                  <span className="inline-flex items-center gap-row-sm tabular-nums" title={translate(locale, "card.followsTitle")}><UsersRound className="size-3.5" aria-hidden />{num(mod.follows)}</span>
                  <span className="inline-flex items-center gap-row-sm tabular-nums" title={translate(locale, "card.commentsTitle")}><MessageSquare className="size-3.5" aria-hidden />{mod.commentCount}</span>
                </>}
                <span className="ml-auto inline-flex items-center gap-row-sm" title={released} suppressHydrationWarning><Clock className="size-3.5" aria-hidden />{relativeReleased(mod.lastReleased, new Date(), locale)}</span>
              </>
            )}
            {selectable && (
              <Link
                href={`/vintage-mods/${mod.id}`}
                aria-label={`${mod.name} öffnen`}
                title="Details öffnen"
                className={cx("inline-flex items-center gap-row-sm rounded px-space-15 py-row-xs font-medium text-accent hover:bg-accent-soft", !showMeta && "ml-auto")}
              >
                <span>Details</span>
                <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            )}
          </div>
        )}
      </Card>
    </li>
  );
}

/**
 * Qualitaets-Badges (D-042): links die Qualitaet des Veroeffentlichungs-
 * beitrags (Profilbild, Medien, Inhalt), rechts die Community-Qualitaet
 * (Interaktionen, Follows, Downloads, Bewertungen). Beide mit erklaerendem
 * Tooltip; der Slot hat immer dieselbe Hoehe (D-035).
 */
function QualityBadges({ mod, locale }: { mod: VintageModSummary; locale: Locale }) {
  const analysis = analyzeVintageMod(mod);
  const publication = analysis.publicationQuality;
  const community = analysis.communityQuality;
  const publicationTitle = publication.parts
    .map((part) => `${part.label}: ${part.score === null ? translate(locale, "detail.noData") : `${Math.round(part.score)}/${part.weight}`}`)
    .join("; ");
  const communityTitle = community.parts
    .map((part) => `${part.label} (${part.weight}%): ${part.score === null ? translate(locale, "detail.noRating") : Math.round(part.score)}`)
    .join("; ");

  return (
    <div className="mt-row-md flex min-h-6 flex-wrap items-center gap-space-15">
      {publication.lowEffort && (
        <Badge tone="danger" title={publication.lowEffortReasons.join("; ")}>{translate(locale, "card.noImage")}</Badge>
      )}
      <Badge tone="accent" title={publicationTitle}>{translate(locale, "card.quality", { score: publication.score })}</Badge>
      <Badge tone="info" title={communityTitle}>{translate(locale, "card.community", { score: community.score })}</Badge>
    </div>
  );
}
