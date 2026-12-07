/**
 * Show-Panel der Mod-Detailseite (D-053).
 *
 * Bereichsname: "Mod-Detail" (Route /vintage-mods/[id]); das Kopfpanel heisst
 * "Show-Panel". Es zeigt Identitaet (Logo, Name, Autoren, Kurzbeschreibung),
 * die Primaeraktion und darunter eine ruhige Metaleiste mit Kennzahlen und
 * Tags. Tags stehen bewusst nur hier, nicht zusaetzlich in der Seitenleiste.
 */
import Image from "next/image";
import { Download, MessageSquare, UsersRound } from "lucide-react";
import type { VintageModDetail } from "@/contracts/vintage-moddb";
import { buildMediaProxyPath } from "@/services/media-url";
import { Badge, buttonClass } from "@/ui/primitives";

export function ModShowPanel({ mod }: { mod: VintageModDetail }) {
  const logoSrc = mod.logoUrl ? buildMediaProxyPath(mod.logoUrl) : "";
  return (
    <header className="overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-start gap-pad-md p-pad-lg">
        <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-surface-raised sm:size-24">
          {logoSrc ? (
            <Image src={logoSrc} alt="" width={96} height={96} className="size-full object-contain p-1" />
          ) : (
            <span aria-hidden className="text-fluid-3xl font-bold text-accent/60">{mod.name.slice(0, 1).toUpperCase()}</span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-fluid-2xs font-semibold uppercase tracking-[0.12em] text-accent">Vintage Story ModDB · Live-Datensatz #{mod.id}</p>
          <h1 className="display-title mt-0.5 text-fluid-3xl font-bold leading-[var(--lh-tight)]">{mod.name}</h1>
          <p className="mt-1 text-fluid-sm text-ink-muted">von {mod.authors.join(", ")}</p>
          <p className="mt-row-sm max-w-prose text-fluid-sm text-ink-secondary">{mod.summary || "Keine Kurzbeschreibung hinterlegt."}</p>
        </div>

        {mod.originalUrl && (
          <a href={mod.originalUrl} target="_blank" rel="noreferrer noopener" className={buttonClass("primary", "md", "w-full sm:w-auto")}>
            Original bei ModDB ↗
          </a>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-row-md border-t border-border bg-surface-raised/40 px-pad-lg py-row-md">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-fluid-xs tabular-nums text-ink-muted">
          <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden />{mod.downloads.toLocaleString("de-DE")} Downloads</span>
          <span className="inline-flex items-center gap-1"><UsersRound className="size-3.5" aria-hidden />{mod.follows.toLocaleString("de-DE")} Follows</span>
          <span className="inline-flex items-center gap-1"><MessageSquare className="size-3.5" aria-hidden />{mod.commentCount} Kommentare</span>
        </div>
        {mod.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">{mod.tags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}</div>
        )}
      </div>
    </header>
  );
}
