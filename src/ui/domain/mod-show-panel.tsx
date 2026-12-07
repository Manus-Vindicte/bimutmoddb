/**
 * Show-Panel der Mod-Detailseite (D-053, Layout-Blueprint V2 in D-057,
 * Abstands-Normalisierung in D-058).
 *
 * Bereichsname: "Mod-Detail" (Route /vintage-mods/[id]); das Kopfpanel heisst
 * "Show-Panel". Es zeigt Identitaet (Logo, Name, Autoren, Kurzbeschreibung),
 * die Primaeraktionen (Download + simuliertes "Install in Bismut") und darunter
 * eine ruhige Metaleiste mit Kennzahlen und Tags. Tags stehen bewusst nur hier,
 * nicht zusaetzlich in der Seitenleiste.
 *
 * Spacing: 24 px Panel-Padding, 16 px Gap zwischen den Zonen, 12 px zwischen
 * Identitaetsblock und Kurzbeschreibung, 8 px in den Aktionsgruppen.
 */
import Image from "next/image";
import { Download, MessageSquare, Sparkles, UsersRound } from "lucide-react";
import type { VintageModDetail } from "@/contracts/vintage-moddb";
import { buildMediaProxyPath } from "@/services/media-url";
import { InstallDemoButton } from "@/ui/domain/install-demo";
import { Badge, buttonClass } from "@/ui/primitives";

export function ModShowPanel({ mod }: { mod: VintageModDetail }) {
  const logoSrc = mod.logoUrl ? buildMediaProxyPath(mod.logoUrl) : "";
  const latest = mod.releases[0] ?? null;
  const downloadHref = latest?.fileUrl ?? mod.originalUrl ?? null;

  return (
    <header className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-start gap-4 panel-pad">
        <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-surface-raised sm:size-24">
          {logoSrc ? (
            <Image src={logoSrc} alt="" width={96} height={96} className="size-full object-contain p-1" />
          ) : (
            <span aria-hidden className="text-fluid-3xl font-bold text-accent/60">{mod.name.slice(0, 1).toUpperCase()}</span>
          )}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-component">
          <div className="flex flex-col gap-1">
            <p className="text-fluid-2xs font-semibold uppercase tracking-[0.12em] text-accent">Vintage Story ModDB · Live-Datensatz #{mod.id}</p>
            <h1 className="display-title text-fluid-3xl font-bold leading-[var(--lh-tight)]">{mod.name}</h1>
            <p className="text-fluid-sm text-ink-muted">von {mod.authors.join(", ")}</p>
          </div>
          <p className="max-w-prose text-fluid-sm text-ink-secondary">{mod.summary || "Keine Kurzbeschreibung hinterlegt."}</p>
        </div>

        <div className="flex w-full flex-col gap-inline sm:w-auto sm:items-end">
          {downloadHref && (
            <a href={downloadHref} target="_blank" rel="noreferrer noopener" className={buttonClass("primary", "md", "w-full sm:w-auto")}>
              <Download className="size-4" aria-hidden /> Download
              {latest?.version ? ` · ${latest.version}` : ""}
            </a>
          )}
          <InstallDemoButton
            modName={mod.name}
            version={latest?.version ?? null}
            fileUrl={latest?.fileUrl ?? null}
            originalUrl={mod.originalUrl}
          />
          {mod.originalUrl && (
            <a href={mod.originalUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-2xs text-ink-muted underline-offset-2 hover:text-accent hover:underline">
              Original bei ModDB ↗
            </a>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-surface-raised/40 panel-gutter py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-fluid-xs tabular-nums text-ink-muted">
          <span className="inline-flex items-center gap-1" title="Downloads in der ModDB"><Download className="size-3.5" aria-hidden />{mod.downloads.toLocaleString("de-DE")} Downloads</span>
          <span className="inline-flex items-center gap-1" title="Follows in der ModDB"><UsersRound className="size-3.5" aria-hidden />{mod.follows.toLocaleString("de-DE")} Upstream-Follows</span>
          <span className="inline-flex items-center gap-1" title="Kommentare in der ModDB"><MessageSquare className="size-3.5" aria-hidden />{mod.commentCount} Kommentare</span>
          <span className="inline-flex items-center gap-1" title="Bismut-Reviews sind für Live-Mods noch nicht verfügbar">
            <Sparkles className="size-3.5" aria-hidden />Bismut Review <span aria-hidden>·</span><span className="text-ink-muted">keine Bewertung</span>
          </span>
        </div>
        {mod.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">{mod.tags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}</div>
        )}
      </div>
    </header>
  );
}
