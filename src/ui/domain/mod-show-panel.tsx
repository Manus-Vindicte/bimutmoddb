/**
 * Show-Panel und Inline-Statistik der Mod-Detailseite (PT-BMD-008).
 *
 * Kompakter Kopf: Icon, Titel mit Autor, Kurzbeschreibung (max. drei Zeilen),
 * platzsparende Tags, gestapelte Download-Aktionen und eine einzeilige
 * Statistik. Kommentar- und Bewertungszahlen stehen bewusst NICHT hier,
 * sondern in Tabs und Sidebar.
 */
import { Download, ThumbsUp, UsersRound } from "lucide-react";
import type { VintageModDetail } from "@/contracts/vintage-moddb";
import { buildMediaProxyPath } from "@/services/media-url";
import { InstallInLauncherButton } from "@/ui/domain/install-in-launcher";
import { ModFallbackCover } from "@/ui/domain/mod-fallback-cover";
import { sideLabel } from "@/ui/domain/mod-side-label";
import { Badge, buttonClass, cx } from "@/ui/primitives";

const MAX_TAGS = 5;

export function ModShowPanel({ mod, locale = "de" }: { mod: VintageModDetail; locale?: import("@/contracts/common").Locale }) {
  const logoSrc = mod.logoUrl ? buildMediaProxyPath(mod.logoUrl) : "";
  const latest = mod.releases[0] ?? null;
  const visibleTags = mod.tags.slice(0, MAX_TAGS);
  const hiddenTags = mod.tags.length - visibleTags.length;

  return (
    <header className="rounded-lg border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-start gap-gap-card">
        <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-surface-raised">
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoSrc} alt="" width={56} height={56} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-row-xs" />
          ) : (
            <ModFallbackCover mod={mod} variant="icon" locale={locale} />
          )}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-space-15">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-row-md gap-y-row-xs">
            <h1 className="display-title min-w-0 line-clamp-2 break-words text-fluid-xl font-bold leading-tight">{mod.name}</h1>
            <span className="text-fluid-2xs text-ink-muted">
              von {mod.authors.join(", ")}
              {mod.originalUrl && (
                <> · <a href={mod.originalUrl} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">ModDB ↗</a></>
              )}
            </span>
          </div>
          <p className="line-clamp-3 text-fluid-xs leading-relaxed text-ink-secondary">{mod.summary || "Keine Kurzbeschreibung hinterlegt."}</p>
          <div className="flex flex-wrap items-center gap-row-sm">
            <Badge tone="neutral" title={`ModDB-Feld side="${mod.side}"`}>{sideLabel(mod.side, locale)}</Badge>
            {visibleTags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
            {hiddenTags > 0 && <Badge tone="neutral" title={mod.tags.slice(MAX_TAGS).join(", ")}>+{hiddenTags}</Badge>}
          </div>
        </div>

        <div className="flex w-full flex-row gap-row-md sm:w-auto sm:flex-col">
          {latest?.fileUrl ? (
            <a
              href={latest.fileUrl}
              download={latest.fileName ?? undefined}
              rel="noreferrer noopener"
              title={latest.version ? `Direkt-Download v${latest.version}` : "Direkt-Download"}
              className={buttonClass("primary", "sm", "flex-1 sm:flex-none")}
            >
              <Download className="size-4" aria-hidden /> Download
            </a>
          ) : mod.originalUrl ? (
            <a
              href={mod.originalUrl}
              target="_blank"
              rel="noreferrer noopener"
              title="Offizielle ModDB-Seite öffnen"
              className={buttonClass("secondary", "sm", "flex-1 sm:flex-none")}
            >
              Zur ModDB-Seite ↗
            </a>
          ) : null}
          <InstallInLauncherButton
            modId={mod.id}
            modName={mod.name}
            version={latest?.version ?? null}
            releaseId={latest?.id ?? null}
            fileUrl={latest?.fileUrl ?? null}
            originalUrl={mod.originalUrl}
            size="sm"
            locale={locale}
          />
        </div>
      </div>

      <ModStatsBar mod={mod} className="mt-3 border-t border-border pt-2" />
    </header>
  );
}

/** Einzeilige Inline-Statistik: Downloads, Follows, +1-Empfehlungen. */
export function ModStatsBar({ mod, className }: { mod: VintageModDetail; className?: string }) {
  const items = [
    { icon: Download, label: "Downloads", value: mod.downloads.toLocaleString("de-DE"), hint: "Downloads in der ModDB" },
    { icon: UsersRound, label: "Follows", value: mod.follows.toLocaleString("de-DE"), hint: "Follows in der ModDB" },
    { icon: ThumbsUp, label: "+1 Empfehlungen", value: "–", hint: "Die ModDB-API liefert keine Empfehlungen" },
  ];

  return (
    <div className={cx("flex flex-wrap items-center gap-x-5 gap-y-1", className)}>
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5 whitespace-nowrap" title={item.hint}>
          <item.icon className="size-3.5 text-ink-muted" aria-hidden />
          <span className="text-fluid-xs font-bold tabular-nums text-ink">{item.value}</span>
          <span className="text-fluid-2xs uppercase tracking-wide text-ink-muted">{item.label}</span>
        </span>
      ))}
    </div>
  );
}
