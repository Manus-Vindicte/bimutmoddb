/**
 * Show-Panel und Statistikleiste der Mod-Detailseite.
 *
 * Aufbau nach der Panel-Vorgabe (D-059): Kopfkarte mit Logo, Identitaet
 * (Titel, Autorenzeile, Kurzbeschreibung, Tags) und gestapelten Aktionen
 * (Download, simuliertes "Install in Bismut", Hinweis auf die geplante
 * Launcher-Integration). Darunter vier eigenstaendige Kennzahl-Karten.
 *
 * Spacing (PT-BMD-005): 24 px Panel-Padding, 16 px Gap zwischen den Zonen,
 * 8 px in der Aktionsgruppe, 16 px zwischen den Kennzahl-Karten.
 */
import Image from "next/image";
import { Fragment } from "react";
import { Download, MessageSquare, Sparkles, UsersRound } from "lucide-react";
import type { VintageModDetail } from "@/contracts/vintage-moddb";
import { buildMediaProxyPath } from "@/services/media-url";
import { InstallDemoButton } from "@/ui/domain/install-demo";
import { ExperienceShareButton } from "@/ui/domain/experience-share-panel";
import { sideLabel } from "@/ui/domain/mod-side-label";
import { Badge, buttonClass } from "@/ui/primitives";

export function ModShowPanel({ mod }: { mod: VintageModDetail }) {
  const logoSrc = mod.logoUrl ? buildMediaProxyPath(mod.logoUrl) : "";
  const latest = mod.releases[0] ?? null;
  const downloadHref = latest?.fileUrl ?? mod.originalUrl ?? null;

  return (
    <header className="panel-pad rounded-lg border border-border bg-surface shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-start gap-4">
        <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-surface-raised sm:size-20">
          {logoSrc ? (
            <Image src={logoSrc} alt="" width={80} height={80} className="size-full object-contain p-1" />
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

        <div className="flex w-full flex-col gap-2 sm:w-fit">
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
    </header>
  );
}

/**
 * Kompakte Kennzahlen-Leiste (PT-BMD-005-A3): eine Zeile statt vier
 * gestreckter Karten. Die Leiste ist so breit wie ihr Inhalt (`w-fit`) und
 * bricht nur auf schmalen Viewports um.
 */
export function ModStatsBar({ mod }: { mod: VintageModDetail }) {
  const items = [
    { label: "Downloads", value: mod.downloads.toLocaleString("de-DE"), hint: "Downloads in der ModDB" },
    { label: "Upstream Follows", value: mod.follows.toLocaleString("de-DE"), hint: "Follows in der ModDB" },
    { label: "Kommentare", value: mod.commentCount.toLocaleString("de-DE"), hint: "Kommentare in der ModDB" },
    { label: "Bismut Reviews", value: "Unbewertet", hint: "Für Live-Mods gibt es noch keine Bismut-Bewertungen", word: true },
  ];

  return (
    <div className="flex w-fit max-w-full flex-wrap items-center gap-x-6 gap-y-2 self-start rounded-lg border border-border bg-surface px-4 py-2.5">
      {items.map((item) => (
        <Fragment key={item.label}>
          <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap" title={item.hint}>
            <span className={item.word ? "text-fluid-sm font-semibold text-ink-secondary" : "tabular-nums text-fluid-sm font-bold text-ink"}>
              {item.value}
            </span>
            <span className="text-fluid-2xs uppercase tracking-wide text-ink-muted">{item.label}</span>
          </span>
          {item.label === "Kommentare" && (
            <ExperienceShareButton modId={mod.id} modName={mod.name} commentCount={mod.commentCount} className="-my-1" />
          )}
        </Fragment>
      ))}
    </div>
  );
}
