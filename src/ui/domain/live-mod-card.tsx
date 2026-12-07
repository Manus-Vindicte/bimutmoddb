/**
 * Live-Mod-Karte nach Modrinth-Referenz (Owner-Anforderung, D-045):
 * grosses Cover, darunter Logo + Titel/Autor, Kurzbeschreibung, Tag-Pillen und
 * eine Fusszeile mit Kennzahlen und letzter Aktualisierung.
 *
 * Die Karte verlinkt direkt auf die vollstaendige Detailseite; die fruehere
 * Mini-Ansicht im Modal ist entfallen (D-045).
 */
import Image from "next/image";
import Link from "next/link";
import { Clock, Download, MessageSquare, UsersRound } from "lucide-react";
import type { VintageModSummary } from "@/contracts/vintage-moddb";
import { analyzeVintageMod } from "@/services/mod-quality";
import { Badge, Card, cx } from "@/ui/primitives";

/** Roh-Seite der ModDB als kurzes, deutsches Label. */
function sideLabel(side: string): string {
  const value = side.trim().toLowerCase();
  if (value === "server") return "Server";
  if (value === "client") return "Client";
  return "Client + Server";
}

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
  const tags = [sideLabel(mod.side), ...mod.tags.map((tag) => tag.trim()).filter(Boolean)].slice(0, compact ? 2 : 4);
  const initial = mod.name.slice(0, 1).toUpperCase();

  return (
    <li className={cx("min-w-0 list-none", className)}>
      <Card className="group relative flex h-full flex-col overflow-hidden rounded-xl">
        <Link
          href={`/vintage-mods/${mod.id}`}
          className={cx("flex flex-1 flex-col focus-visible:outline-none", row && "sm:flex-row sm:items-stretch")}
        >
          {/* Cover ohne Zuschnitt: Die ModDB verlangt Logos mit 480×320 oder
              480×480 px (max. 1920×1080, png/jpg/gif/webp, 2 MB); Legacy-Logos
              können beliebige Maße haben. Deshalb die kanonische 3:2-Fläche und
              object-contain statt Beschnitt: 480×320 füllt exakt, 480×480 und
              Legacy werden seitlich durch den unscharfen Backdrop ergänzt. */}
          <div className={cx("relative aspect-[3/2] w-full shrink-0 overflow-hidden bg-surface-raised", row && "sm:w-56")}>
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
                <div className="absolute inset-0 p-3">
                  <Image
                    src={mod.logoUrl}
                    alt=""
                    aria-hidden
                    fill
                    sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                    unoptimized
                    className="fluid-media-zoom object-contain drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
                  />
                </div>
              </>
            ) : (
              <div aria-hidden className="absolute inset-0 grid place-items-center bg-gradient-to-br from-surface-raised via-surface to-[#0d1512]">
                <span className="text-fluid-4xl font-bold text-accent/60">{initial}</span>
              </div>
            )}
          </div>

          <div className={cx("flex flex-1 flex-col", compact ? "p-pad-sm pt-2" : "p-pad-md pt-row-md")}>
            <div className="flex items-start gap-2.5">
              <span className={cx("relative grid shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-surface-raised", compact ? "size-8" : "size-10")}>
                {mod.logoUrl ? (
                  <Image src={mod.logoUrl} alt="" fill sizes="40px" unoptimized className="object-contain p-0.5" />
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
