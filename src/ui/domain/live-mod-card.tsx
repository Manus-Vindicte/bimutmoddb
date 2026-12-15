/** Gemeinsame Projektkarte für Discovery, Raster und Liste. */
import { classifyServerMod, serverCategories, type ServerCategory } from "@/services/server-categories";
import Link from "next/link";
import { Clock, Download, MessageSquare, UsersRound } from "lucide-react";
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import { analyzeVintageMod } from "@/services/mod-quality";
import { buildMediaProxyPath } from "@/services/media-url";
import { sideLabel } from "@/ui/domain/mod-side-label";
import { Badge, Card, cx } from "@/ui/primitives";

/**
 * Relative Aktualisierung aus `lastreleased` ("YYYY-MM-DD HH:MM:SS").
 * Ohne Zeitstempel bleibt das Datum sichtbar; nie eine erfundene Zeitangabe.
 */
export function relativeReleased(value: string | null, now: Date = new Date()): string {
  if (!value) return "Kein Release-Datum";
  const time = Date.parse(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
  if (Number.isNaN(time)) return value.slice(0, 10);
  const hours = Math.max(0, (now.getTime() - time) / 3_600_000);
  if (hours < 1) return "gerade aktualisiert";
  if (hours < 24) return `vor ${Math.round(hours)} Std.`;
  const days = hours / 24;
  if (days < 30) return `vor ${Math.round(days)} Tagen`;
  const months = days / 30.44;
  if (months < 12) return `vor ${Math.round(months)} Monaten`;
  return `vor ${Math.max(1, Math.round(months / 12))} Jahren`;
}

export function LiveModCard({ mod, variant = "default", className, serverContext, activeCategory }: { serverContext?: boolean; activeCategory?: ServerCategory; mod: VintageModSummary; variant?: "default" | "compact" | "row"; className?: string }) {
  const evidence = serverContext ? classifyServerMod(mod) : [];
  const primary = evidence.find(hit => hit.category === activeCategory) ?? evidence[0];
  const compact = variant === "compact";
  const row = variant === "row";
  const released = mod.lastReleased?.slice(0, 10) ?? "Release-Datum fehlt";
  const tags = mod.tags.map((tag) => tag.trim()).filter(Boolean).slice(0, compact ? 0 : 2);
  const mineral = ["text-accent", "text-[var(--trust)]", "text-[var(--ore)]", "text-[var(--info)]"][mod.id % 4];
  const logoSrc = mod.logoUrl ? buildMediaProxyPath(mod.logoUrl) : "";

  return (
    <li className={cx("min-w-0 list-none", className)}>
      <Card className="mod-tile group relative flex h-full flex-col overflow-hidden rounded-xl">
        <Link
          href={`/vintage-mods/${mod.id}`}
          className={cx("flex min-w-0 flex-1 flex-col", row && "sm:flex-row sm:items-stretch")}
        >
          {/* Cover ohne Zuschnitt und ohne Weichzeichner (D-054): Die ModDB
              verlangt 480×320 oder 480×480 px, Legacy-Logos haben beliebige
              Maße. Die 3:2-Fläche bleibt, das Logo sitzt scharf auf einer
              ruhigen Token-Fläche. */}
          <div className={cx("relative aspect-[3/2] w-full shrink-0 overflow-hidden border-b border-border bg-gradient-to-br from-surface-raised via-surface to-surface-raised", row && "sm:w-56")}>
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
              <div aria-hidden className="absolute inset-0 grid place-items-center">
                <svg viewBox="0 0 48 36" className={cx("h-full w-full", mineral)} fill="currentColor" shapeRendering="crispEdges">
                  <path opacity=".09" d="M0 0h48v36H0z" />
                  <path opacity=".18" d="M10 28h6v-2h17v2h5v2H10zM9 10h3v1H9zM36 17h3v1h-3z" />
                  <path d="M16 23V12h2v-2h2V8h2V6h4v2h2v2h2v2h2v11h-2v2h-2v2h-8v-2h-2v-2z" />
                  <path fill="var(--surface)" opacity=".55" d="M18 13h2v-2h2V9h2v5h-2v9h-2v-2h-2z" />
                  <path fill="var(--dusk-base)" opacity=".38" d="M26 10h2v2h2v2h2v9h-2v2h-2v2h-4v-3h2z" />
                  <path d="M11 16h1v4h-1zM10 17h3v1h-3zM36 6h1v5h-1zM34 8h5v1h-5z" />
                </svg>
              </div>
            )}
          </div>

          <div className={cx("flex flex-1 flex-col", compact ? "p-pad-sm pt-2" : "p-pad-md pt-row-md")}>
            <h3 className={cx("display-title line-clamp-2 break-words font-bold leading-tight group-hover:text-accent", compact ? "text-fluid-base" : "text-fluid-lg")}>{mod.name}</h3>
            <p className="mt-1 truncate text-fluid-xs text-ink-secondary">{mod.author}</p>
            {!compact && (
              <>
                {mod.summary && <p className="mt-2 line-clamp-2 break-words text-fluid-xs text-ink-secondary">{mod.summary}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-3 text-fluid-2xs text-ink-secondary">
                  <span className="font-semibold text-accent">{sideLabel(mod.side)}</span>
                  {tags.map((tag, index) => <span className="max-w-full truncate" key={index}>{tag}</span>)}
                </div>
                <QualityBadges mod={mod} />
              </>
            )}
          </div>
        </Link>
        {primary && (
          <details className="border-t border-border px-pad-sm py-2 text-fluid-xs">
            <summary className="cursor-pointer text-accent">
              {serverCategories[primary.category]} · {primary.source === "Tag" ? "ModDB-Tag" : "Vorschlag"}
              {evidence.length > 1 && <span> +{evidence.length - 1}</span>}
            </summary>
            <ul className="mt-row-sm space-y-1 text-ink-secondary">
              {evidence.map(hit => (
                <li key={hit.category}>
                  {serverCategories[hit.category]} · {hit.source === "Tag" ? "ModDB-Tag" : "Vorschlag aus " + hit.source} „{hit.match}“
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="mt-auto flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 border-t border-border px-pad-sm py-2 text-fluid-2xs text-ink-muted">
          <span className="inline-flex items-center gap-1 tabular-nums" title="Downloads"><Download className="size-3.5" aria-hidden />{mod.downloads.toLocaleString("de-DE")}</span>
          {!compact && <>
            <span className="inline-flex items-center gap-1 tabular-nums" title="Follows"><UsersRound className="size-3.5" aria-hidden />{mod.follows.toLocaleString("de-DE")}</span>
            <span className="inline-flex items-center gap-1 tabular-nums" title="Kommentare"><MessageSquare className="size-3.5" aria-hidden />{mod.commentCount}</span>
          </>}
          <span className="ml-auto inline-flex items-center gap-1" title={released}><Clock className="size-3.5" aria-hidden />{relativeReleased(mod.lastReleased)}</span>
        </div>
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
function QualityBadges({ mod }: { mod: VintageModSummary }) {
  const analysis = analyzeVintageMod(mod);
  const publication = analysis.publicationQuality;
  const community = analysis.communityQuality;
  const publicationTitle = publication.parts
    .map((part) => `${part.label}: ${part.score === null ? "keine Daten" : `${Math.round(part.score)}/${part.weight}`}`)
    .join("; ");
  const communityTitle = community.parts
    .map((part) => `${part.label} (${part.weight}%): ${part.score === null ? "keine Bewertung" : Math.round(part.score)}`)
    .join("; ");

  return (
    <div className="mt-2 flex min-h-6 flex-wrap items-center gap-1.5">
      {publication.lowEffort && (
        <Badge tone="danger" title={publication.lowEffortReasons.join("; ")}>Ohne Bild</Badge>
      )}
      <Badge tone="accent" title={publicationTitle}>Qualität {publication.score}</Badge>
      <Badge tone="info" title={communityTitle}>Community {community.score}</Badge>
    </div>
  );
}
