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
import { Download, MessageSquare, Sparkles, UsersRound } from "lucide-react";
import type { VintageModDetail } from "@/contracts/vintage-moddb";
import { buildMediaProxyPath } from "@/services/media-url";
import { InstallDemoButton } from "@/ui/domain/install-demo";
import { sideLabel } from "@/ui/domain/mod-side-label";
import { Badge, buttonClass, Card } from "@/ui/primitives";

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

        <div className="flex w-full flex-col gap-2 md:w-64">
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
          <p className="text-center text-fluid-2xs text-ink-muted">Launcher-Integration geplant</p>
        </div>
      </div>
    </header>
  );
}

/** Eine Kennzahl-Karte der Statistikleiste (D-059). */
function StatTile({ label, value, hint, word }: { label: string; value: string; hint?: string; word?: boolean }) {
  return (
    <Card className="flex flex-col gap-1 p-4">
      <span className="text-fluid-2xs font-medium uppercase tracking-wider text-ink-muted">{label}</span>
      <span
        title={hint}
        className={word ? "text-fluid-lg font-semibold leading-tight text-ink-secondary" : "tabular-nums text-fluid-xl font-bold leading-tight text-ink"}
      >
        {value}
      </span>
    </Card>
  );
}

/** Vier Kennzahlen zwischen Kopfkarte und Tabs (D-059). */
export function ModStatGrid({ mod }: { mod: VintageModDetail }) {
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <StatTile label="Downloads" value={mod.downloads.toLocaleString("de-DE")} hint="Downloads in der ModDB" />
      <StatTile label="Upstream Follows" value={mod.follows.toLocaleString("de-DE")} hint="Follows in der ModDB" />
      <StatTile label="Kommentare" value={mod.commentCount.toLocaleString("de-DE")} hint="Kommentare in der ModDB" />
      <StatTile label="Bismut Reviews" value="Unbewertet" word hint="Für Live-Mods gibt es noch keine Bismut-Bewertungen" />
    </div>
  );
}
