/**
 * Show-Panel und Statistikleiste der Mod-Detailseite.
 *
 * Aufbau nach der Owner-Referenz (D-069): Kopfkarte mit Logo, Identitaet
 * (Titel, Autorenzeile, Kurzbeschreibung, Tags) und gestapelten Aktionen
 * (Download, simuliertes "Install in Bismut"). Die Kennzahlen sitzen als
 * abgesetzte Zeile am Boden derselben Karte.
 *
 * Spacing (PT-BMD-005): 24 px Panel-Padding, 24 px Gap zwischen den Zonen,
 * 8 px in der Aktionsgruppe.
 */
import Image from "next/image";
import { Download, MessageSquare, Star, ThumbsUp, UsersRound } from "lucide-react";
import type { VintageModDetail } from "@/contracts/vintage-moddb";
import { buildMediaProxyPath } from "@/services/media-url";
import { InstallDemoButton } from "@/ui/domain/install-demo";
import { ExperienceShareButton } from "@/ui/domain/experience-share-panel";
import { sideLabel } from "@/ui/domain/mod-side-label";
import { Badge, buttonClass, cx } from "@/ui/primitives";

export function ModShowPanel({ mod }: { mod: VintageModDetail }) {
  const logoSrc = mod.logoUrl ? buildMediaProxyPath(mod.logoUrl) : "";
  const latest = mod.releases[0] ?? null;
  const downloadHref = latest?.fileUrl ?? mod.originalUrl ?? null;

  return (
    <header className="panel-pad rounded-lg border border-border bg-surface shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-start gap-6">
        <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-surface-raised sm:size-24">
          {logoSrc ? (
            <Image src={logoSrc} alt="" width={96} height={96} className="size-full object-contain p-1" />
          ) : (
            <span aria-hidden className="text-fluid-3xl font-bold text-accent/60">{mod.name.slice(0, 1).toUpperCase()}</span>
          )}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="display-title text-fluid-3xl font-bold leading-[var(--lh-tight)]">{mod.name}</h1>
          <p className="text-fluid-xs text-ink-muted">
            von {mod.authors.join(", ")} ·{" "}
            {mod.originalUrl ? (
              <a href={mod.originalUrl} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">Vintage Story ModDB ↗</a>
            ) : (
              "Vintage Story ModDB"
            )}
          </p>
          <p className="max-w-prose text-fluid-sm text-ink-secondary">{mod.summary || "Keine Kurzbeschreibung hinterlegt."}</p>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="neutral" title={`ModDB-Feld side="${mod.side}"`}>{sideLabel(mod.side)}</Badge>
            {mod.tags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-52">
          {downloadHref && (
            <a
              href={downloadHref}
              target="_blank"
              rel="noreferrer noopener"
              title={latest?.version ? `Neueste Version ${latest.version}` : "Offizielle ModDB-Quelle"}
              className={buttonClass("primary", "md", "w-full")}
            >
              <Download className="size-4" aria-hidden /> Download
            </a>
          )}
          <InstallDemoButton
            modName={mod.name}
            version={latest?.version ?? null}
            fileUrl={latest?.fileUrl ?? null}
            originalUrl={mod.originalUrl}
          />
          <p className="text-fluid-2xs text-ink-muted">Launcher-Integration geplant</p>
        </div>
      </div>

      <ModStatsBar mod={mod} className="mt-6 border-t border-border pt-4" />
    </header>
  );
}

/**
 * Kennzahlen-Zeile (D-069): Icons, Wert und Label in einer Reihe, direkt am
 * Boden der Kopfkarte. Nicht verfuegbare Werte werden benannt, nicht erfunden.
 */
export function ModStatsBar({ mod, className }: { mod: VintageModDetail; className?: string }) {
  const items = [
    { icon: Download, label: "Downloads", value: mod.downloads.toLocaleString("de-DE"), hint: "Downloads in der ModDB" },
    { icon: UsersRound, label: "Follows", value: mod.follows.toLocaleString("de-DE"), hint: "Follows in der ModDB" },
    { icon: Star, label: "Bewertung", value: "Unbewertet", hint: "Für Live-Mods gibt es noch keine Bismut-Bewertungen" },
    { icon: MessageSquare, label: "Kommentare", value: mod.commentCount.toLocaleString("de-DE"), hint: "Kommentare in der ModDB" },
    { icon: ThumbsUp, label: "Empfehlungen", value: "Keine Daten", hint: "Die ModDB-API liefert keine Empfehlungen" },
  ];

  return (
    <div className={cx("flex flex-wrap items-center gap-x-6 gap-y-2", className)}>
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5 whitespace-nowrap" title={item.hint}>
          <item.icon className="size-3.5 text-ink-muted" aria-hidden />
          <span className="text-fluid-sm font-bold tabular-nums text-ink">{item.value}</span>
          <span className="text-fluid-2xs uppercase tracking-wide text-ink-muted">{item.label}</span>
          {item.label === "Kommentare" && (
            <ExperienceShareButton modId={mod.id} modName={mod.name} commentCount={mod.commentCount} className="-my-1 ml-1" />
          )}
        </span>
      ))}
    </div>
  );
}
