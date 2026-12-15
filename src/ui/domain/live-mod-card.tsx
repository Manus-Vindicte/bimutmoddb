/**
 * Live-Mod-Karte nach Modrinth-Referenz (Owner-Anforderung, D-045):
 * grosses Cover, darunter Logo + Titel/Autor, Kurzbeschreibung, Tag-Pillen und
 * eine Fusszeile mit Kennzahlen und letzter Aktualisierung.
 *
 * Die Karte verlinkt direkt auf die vollstaendige Detailseite; die fruehere
 * Mini-Ansicht im Modal ist entfallen (D-045).
 */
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

export function LiveModCard({ mod, variant = "default", className }: { mod: VintageModSummary; variant?: "default" | "compact" | "row"; className?: string }) {
  const compact = variant === "compact";
  const row = variant === "row";
  const released = mod.lastReleased?.slice(0, 10) ?? "Release-Datum fehlt";
  const tags = mod.tags.map((tag) => tag.trim()).filter(Boolean).slice(0, compact ? 2 : 3);
  const initial = mod.name.slice(0, 1).toUpperCase();
  const logoSrc = mod.logoUrl ? buildMediaProxyPath(mod.logoUrl) : "";

  return (
    <li className={cx("min-w-0 list-none", className)}>
      <Card className="group relative flex h-full flex-col overflow-hidden rounded-xl">
        <Link
          href={`/vintage-mods/${mod.id}`}
          className={cx("flex flex-1 flex-col focus-visible:outline-none", row && "sm:flex-row sm:items-stretch")}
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
                className="fluid-media-zoom absolute inset-0 h-full w-full object-contain p-pad-sm drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
              />
            ) : (
              <div aria-hidden className="absolute inset-0 grid place-items-center">
                <span className="text-fluid-4xl font-bold text-accent/60">{initial}</span>
              </div>
            )}
          </div>

          <div className={cx("flex flex-1 flex-col", compact ? "p-pad-sm pt-2" : "p-pad-md pt-row-md")}>
            <div className="flex items-start gap-component">
              <span className={cx("relative grid shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-surface-raised", compact ? "size-8" : "size-10")}>
                {logoSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoSrc} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-0.5" />
                ) : (
                  <span aria-hidden className="text-fluid-sm font-bold text-accent/60">{initial}</span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className={cx("display-title flex min-h-[2lh] items-start font-bold leading-[var(--lh-tight)] tracking-wide group-hover:text-accent", compact ? "text-fluid-sm" : "text-fluid-lg")}>
                  <span className="line-clamp-2 min-w-0">{mod.name}</span>
                </h3>
                <p className="truncate text-fluid-2xs text-ink-muted">von {mod.author}</p>
              </div>
            </div>

            <p className={cx("mt-2 leading-relaxed text-ink-secondary", compact ? "line-clamp-2 min-h-[2lh] text-fluid-2xs" : "line-clamp-3 min-h-[3lh] text-fluid-xs")}>
              {mod.summary || "Keine Kurzbeschreibung auf der ModDB hinterlegt."}
            </p>

            <div className="mt-2 flex flex-wrap gap-1">
              <span title={`ModDB-Feld side="${mod.side}"`} className="rounded-full border border-border bg-surface px-2 py-0.5 text-fluid-2xs text-ink-secondary">
                {sideLabel(mod.side)}
              </span>
              {tags.map((tag, index) => (
                <span key={`${tag}-${index}`} className="rounded-full border border-border bg-surface px-2 py-0.5 text-fluid-2xs text-ink-secondary">
                  {tag}
                </span>
              ))}
            </div>

            <QualityBadges mod={mod} />
          </div>
        </Link>

        <div className="mt-auto flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-surface-raised/60 px-pad-sm py-2 text-fluid-2xs text-ink-muted">
          <span className="inline-flex items-center gap-1 tabular-nums" title="Downloads"><Download className="size-3.5" aria-hidden />{mod.downloads.toLocaleString("de-DE")}</span>
          <span className="inline-flex items-center gap-1 tabular-nums" title="Follows"><UsersRound className="size-3.5" aria-hidden />{mod.follows.toLocaleString("de-DE")}</span>
          <span className="inline-flex items-center gap-1 tabular-nums" title="Kommentare"><MessageSquare className="size-3.5" aria-hidden />{mod.commentCount}</span>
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
        <Badge tone="danger" title={publication.lowEffortReasons.join("; ")}>Low effort · kein Bild</Badge>
      )}
      <Badge tone="accent" title={publicationTitle}>Qualität {publication.score}</Badge>
      <Badge tone="info" title={communityTitle}>Community {community.score}</Badge>
    </div>
  );
}
