"use client";
/**
 * Live-Mod-Karte mit Detail-Modal (Owner-Anforderung, D-030):
 * Ein Klick auf die Karte öffnet eine kompakte Mini-Ansicht im Modal statt
 * zur Detailseite zu navigieren. Details kommen vom lokalen read-only
 * Endpunkt /api/vintage-mod/[id] (gecachter ModDB-Adapter); die vollständige
 * Seite bleibt über "Vollständige Seite" erreichbar.
 *
 * Rollenbild: Bismut Launcher = Mini-Version, Bismut ModDB = vollständige
 * Seite. Das Modal ist bewusst die Mini-Variante (Kerninfos, Releases, Links).
 */
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Download, LoaderCircle, MessageSquare, UsersRound } from "lucide-react";
import type { VintageModDetail, VintageModSummary } from "@/contracts/vintage-moddb";
import { analyzeVintageMod } from "@/services/mod-quality";
import { Badge, Card, cx } from "@/ui/primitives";
import { Modal } from "@/ui/interactive";

type LoadState =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "error"; message: string }
  | { phase: "ready"; mod: VintageModDetail };

export function LiveModCard({ mod, variant = "default", className }: { mod: VintageModSummary; variant?: "default" | "compact" | "row"; className?: string }) {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<LoadState>({ phase: "idle" });
  const compact = variant === "compact";
  const row = variant === "row";
  const released = mod.lastReleased?.slice(0, 10) ?? "Release-Datum fehlt";
  const firstTag = mod.tags.find((tag) => tag.trim());

  async function loadDetail() {
    if (detail.phase !== "idle") return;
    setDetail({ phase: "loading" });
    try {
      const response = await fetch(`/api/vintage-mod/${mod.id}`, { headers: { Accept: "application/json" } });
      const payload = (await response.json()) as { mod?: VintageModDetail; error?: string };
      if (!response.ok || !payload.mod) {
        setDetail({ phase: "error", message: payload.error ?? `HTTP ${response.status}` });
        return;
      }
      setDetail({ phase: "ready", mod: payload.mod });
    } catch {
      setDetail({ phase: "error", message: "Details konnten nicht geladen werden." });
    }
  }

  function openModal() {
    setOpen(true);
    void loadDetail();
  }

  return (
    <li className={cx("min-w-0 list-none", className)}>
      <Card className="group relative flex h-full flex-col overflow-hidden rounded-xl">
        <button
          type="button"
          onClick={openModal}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={cx("flex flex-1 cursor-pointer flex-col text-left focus-visible:outline-none", row && "sm:flex-row sm:items-stretch")}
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
                <span className="text-fluid-4xl font-bold text-accent/60">{mod.name.slice(0, 1).toUpperCase()}</span>
              </div>
            )}
          </div>

          <div className={cx("flex flex-1 flex-col", compact ? "p-pad-sm pt-2" : "p-pad-md pt-row-md")}>
            <p className="truncate text-fluid-2xs font-medium uppercase tracking-wide text-ink-muted">von {mod.author}</p>
            <h3 className={cx("display-title mt-1 flex min-h-[2lh] items-start gap-2 font-bold uppercase leading-[var(--lh-tight)] tracking-wide group-hover:text-accent", compact ? "text-fluid-sm" : "text-fluid-lg")}>
              <span className="line-clamp-2 min-w-0">{mod.name}</span>
              <ChevronDown aria-hidden className={cx("mt-1 size-4 shrink-0 -rotate-90 text-ink-muted", compact && "size-3.5")} />
            </h3>
            <p className={cx("mt-1.5 leading-relaxed text-ink-secondary", compact ? "line-clamp-2 min-h-[2lh] text-fluid-2xs" : "line-clamp-4 min-h-[4lh] text-fluid-xs")}>
              {mod.summary || "Keine Kurzbeschreibung auf der ModDB hinterlegt."}
            </p>
            <QualityBadges mod={mod} />
          </div>
        </button>

        <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-surface-raised/60 px-pad-sm py-2 text-fluid-2xs text-ink-muted">
          {firstTag && (
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-1.5 py-0.5 font-medium text-ink-secondary">
              {firstTag}
            </span>
          )}
          <span className="ml-auto inline-flex items-center gap-1 tabular-nums"><Download className="size-3.5" aria-hidden />{mod.downloads.toLocaleString("de-DE")}</span>
          <span className="inline-flex items-center gap-1 tabular-nums" title="Follows"><UsersRound className="size-3.5" aria-hidden />{mod.follows.toLocaleString("de-DE")}</span>
          <span className="inline-flex items-center gap-1 tabular-nums" title="Kommentare"><MessageSquare className="size-3.5" aria-hidden />{mod.commentCount}</span>
          {mod.originalUrl && (
            <a href={mod.originalUrl} target="_blank" rel="noreferrer" title={released} className="underline-offset-2 hover:text-accent hover:underline">Original ↗</a>
          )}
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={mod.name} wide>
        <div className="space-y-row-lg pt-row-sm">
          <div className="flex flex-wrap items-center gap-2 text-fluid-xs text-ink-muted">
            <Badge tone="accent">Mini-Ansicht</Badge>
            <span>von {detail.phase === "ready" ? detail.mod.authors.join(", ") : mod.author}</span>
            <span aria-hidden>·</span>
            <span>{mod.side}</span>
            {mod.tags.slice(0, 3).map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
            <span className="ml-auto inline-flex items-center gap-2 tabular-nums">
              <Download className="size-3.5" aria-hidden />{mod.downloads.toLocaleString("de-DE")}
              <UsersRound className="size-3.5" aria-hidden />{mod.follows.toLocaleString("de-DE")}
              <MessageSquare className="size-3.5" aria-hidden />{mod.commentCount}
            </span>
          </div>

          {detail.phase === "loading" && (
            <p className="flex items-center gap-2 py-pad-md text-fluid-sm text-ink-muted">
              <LoaderCircle className="size-4 animate-spin" aria-hidden /> Details werden geladen …
            </p>
          )}
          {detail.phase === "error" && (
            <div role="alert" className="py-row-md">
              <p className="text-fluid-sm text-danger">{detail.message}</p>
              <button type="button" onClick={() => { setDetail({ phase: "idle" }); void loadDetail(); }} className="mt-2 rounded-md border border-border-strong px-2.5 py-1 text-fluid-xs font-semibold hover:bg-surface-raised">
                Erneut versuchen
              </button>
            </div>
          )}
          {detail.phase === "ready" && <MiniModDetail mod={detail.mod} />}
        </div>
      </Modal>
    </li>
  );
}

/** Kompakte Kerninfos im Modal (Mini-Variante der vollständigen Detailseite). */
function MiniModDetail({ mod }: { mod: VintageModDetail }) {
  const releases = mod.releases.slice(0, 3);
  return (
    <div className="space-y-row-lg">
      {mod.descriptionText ? (
        <p className="whitespace-pre-line text-fluid-sm leading-relaxed text-ink-secondary">{mod.descriptionText}</p>
      ) : (
        <p className="text-fluid-sm text-ink-muted">Keine Beschreibung in der ModDB-API enthalten.</p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {mod.tags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
      </div>

      <div>
        <h3 className="mb-2 text-fluid-xs font-semibold uppercase tracking-wide text-ink-muted">Neueste Releases</h3>
        {releases.length === 0 ? (
          <p className="text-fluid-sm text-ink-muted">Keine Releases in der API-Antwort enthalten.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {releases.map((release) => (
              <li key={release.id} className="rounded-md border border-border bg-surface-raised/50 p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <strong className="text-fluid-sm">{release.version}</strong>
                  <span className="text-fluid-2xs text-ink-muted">{release.createdAt?.slice(0, 10) ?? "Datum unbekannt"}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {release.compatibleVersions.slice(0, 4).map((v) => <Badge key={v} tone="accent">{v}</Badge>)}
                </div>
                <div className="mt-1.5">
                  {release.fileUrl ? (
                    <a href={release.fileUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-2xs font-semibold text-accent hover:underline">
                      Direkt herunterladen ↘
                    </a>
                  ) : mod.originalUrl ? (
                    <a href={mod.originalUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-2xs font-semibold text-accent hover:underline">
                      Download auf der ModDB ↗
                    </a>
                  ) : (
                    <span className="text-fluid-2xs text-ink-muted">Kein Download-Link hinterlegt</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1.5 text-fluid-2xs text-ink-muted">Tief-Links zur offiziellen ModDB-Quelle; Bismut hostet keine Dateien.</p>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-row-lg text-fluid-xs">
        {mod.links.map((link) => (
          <a key={link.label} href={link.url} target="_blank" rel="noreferrer noopener" className="font-semibold text-accent hover:underline">
            {link.label} ↗
          </a>
        ))}
        <Link href={`/vintage-mods/${mod.id}`} className="ml-auto inline-flex items-center gap-1 rounded-md bg-accent px-3 py-1.5 font-semibold text-accent-ink hover:brightness-110">
          Vollständige Seite →
        </Link>
      </div>
    </div>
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
      <Badge tone="accent" title={publicationTitle}>Qualität {publication.score}</Badge>
      <Badge tone="info" title={communityTitle}>Community {community.score}</Badge>
    </div>
  );
}
