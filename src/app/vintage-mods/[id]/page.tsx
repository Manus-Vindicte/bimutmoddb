import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, ProgressBar } from "@/ui/primitives";
import { PublicShell } from "@/ui/shell/shells";
import { getVintageMod } from "@/services/vintage-moddb";
import { analyzeVintageMod } from "@/services/mod-quality";
import type { VintageModDetail } from "@/contracts/vintage-moddb";

export const metadata: Metadata = { title: "Vintage ModDB Moddetails" };

/**
 * Erklärbare Heuristik-Karte (D-017): zeigt Pflegeartefakte, Server-Einordnung
 * und KI-Hinweise mit Begründung. Der KI-Verdachtswert ist eine schwache
 * Stil-Heuristik und kein Beweis — offengelegte Nutzung wird davon getrennt.
 */
function QualityAnalysisCard({ mod }: { mod: VintageModDetail }) {
  const analysis = analyzeVintageMod({
    name: mod.name,
    summary: mod.summary,
    author: mod.author,
    side: mod.side,
    kind: mod.kind,
    logoUrl: mod.logoUrl,
    downloads: mod.downloads,
    follows: mod.follows,
    commentCount: mod.commentCount,
    tags: mod.tags,
    lastReleased: mod.lastReleased,
    descriptionText: mod.descriptionText,
    releaseCount: mod.releases.length,
    linkLabels: mod.links.map((link) => link.label),
  });
  const { side, ai } = analysis;
  const sideLabel = side.isServerOnly ? "Nur auf dem Server" : side.isClientOnly ? "Nur auf dem Client" : "Client + Server";
  const aiLabel = ai.disclosed
    ? "KI-gestützt (offengelegt)"
    : ai.band === "verstaerkt" ? "KI-Verdacht (Heuristik, ungeprüft)"
    : ai.band === "schwach" ? "Schwacher KI-Hinweis (Heuristik)"
    : "Kein KI-Hinweis";
  return (
    <Card className="p-pad-md">
      <div className="grid gap-gap-card md:grid-cols-3">
        <div>
          <p className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">Pflegeartefakte (Risiko {analysis.effortRisk}/100)</p>
          <div className="mt-2"><ProgressBar value={analysis.effortRisk} label="Anteil fehlender Pflegeartefakte" /></div>
          <p className="mt-2 text-fluid-sm text-ink-secondary">
            {analysis.effortBand === "low-effort-verdacht" && "Auffällig wenige Pflegeartefakte — Beschreibung, Logo, Links oder Releases fehlen weitgehend."}
            {analysis.effortBand === "auffallend" && "Einige Pflegeartefakte fehlen; die Details unten nennen sie einzeln."}
            {analysis.effortBand === "unauffaellig" && "Kein auffälliges Muster fehlender Pflegeartefakte."}
            {analysis.effortBand === "unknown" && "Zu wenige Daten für eine Einschätzung."}
          </p>
          {analysis.flags.length > 0 && (
            <ul className="mt-2 space-y-1 text-fluid-xs text-ink-muted" aria-label="Fehlende Pflegeartefakte im Einzelnen">
              {analysis.flags.map((flag) => <li key={flag.code}>· {flag.label} (+{flag.weight})</li>)}
            </ul>
          )}
        </div>
        <div>
          <p className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">Server-Einordnung</p>
          <p className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge tone={side.isServerOnly ? "warning" : "accent"}>{sideLabel}</Badge>
            {side.serverSpecificTag && <Badge tone="neutral">Tag: Server-Specific</Badge>}
          </p>
          <p className="mt-2 text-fluid-xs leading-relaxed text-ink-muted">
            Maßgeblich ist das `side`-Feld aus der `modinfo.json` des Autors
            ({side.declared}). Der Tag „Server-Specific“ ist nur ein Sekundärsignal
            {side.tagConsistent ? "." : " und widerspricht hier dem side-Feld."}
            {!side.tagConsistent && " Das side-Feld gewinnt."}
          </p>
        </div>
        <div>
          <p className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">KI-Erstellung</p>
          <p className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge tone={ai.disclosed ? "trust" : ai.band === "verstaerkt" ? "warning" : "neutral"}>{aiLabel}</Badge>
            {!ai.disclosed && ai.suspicion > 0 && <Badge tone="neutral">Heuristik {ai.suspicion}/100</Badge>}
          </p>
          {ai.reasons.length > 0 ? (
            <ul className="mt-2 space-y-1 text-fluid-xs text-ink-muted" aria-label="KI-Hinweise im Einzelnen">
              {ai.reasons.map((reason) => <li key={reason}>· {reason}</li>)}
            </ul>
          ) : (
            <p className="mt-2 text-fluid-xs text-ink-muted">Kein Hinweis im sichtbaren Text. Das ist kein Nachweis für oder gegen KI-Nutzung.</p>
          )}
        </div>
      </div>
      <p className="mt-row-md border-t border-border pt-3 text-fluid-2xs text-ink-muted">
        Transparenz, keine Strafe: Einzelne Signale können falsch positiv sein (z. B. kurze Mods, neue Autoren).
        Die Analyse ersetzt keine redaktionelle Prüfung und wird nicht automatisch zum Filtern oder Beschriften als Faktum verwendet.
      </p>
    </Card>
  );
}

export default async function VintageModDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const result = await getVintageMod(Number(id));
  if (!result.ok && result.error.code === "not_found") notFound();

  return (
    <PublicShell wide>
      <p className="mb-row-md text-fluid-xs"><Link href="/vintage-mods" className="text-accent hover:underline">← Zur Live-Suche</Link></p>
      {!result.ok ? (
        <Card className="p-pad-md">
          <h1 className="text-fluid-xl font-bold">Moddetails momentan nicht erreichbar</h1>
          <p className="mt-2 text-fluid-sm text-ink-secondary">{result.error.message}</p>
          <Link href={`/vintage-mods/${id}`} className="mt-row-lg inline-flex text-fluid-sm font-semibold text-accent hover:underline">Erneut versuchen</Link>
        </Card>
      ) : (
        <article className="space-y-gap-card">
          <header className="rounded-xl border border-border bg-surface p-pad-lg shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="eyebrow">Vintage Story ModDB · Live-Datensatz #{result.data.id}</p>
                <h1 className="display-title mt-1 text-fluid-3xl font-bold">{result.data.name}</h1>
                <p className="mt-1 text-fluid-sm text-ink-muted">von {result.data.author} · {result.data.side} · {result.data.kind}</p>
              </div>
              <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="rounded-lg border border-border-strong px-3.5 py-2 text-fluid-sm font-semibold hover:bg-surface-raised">Original bei ModDB öffnen ↗</a>
            </div>
            <p className="mt-row-lg max-w-prose text-fluid-base text-ink-secondary">{result.data.summary || "Keine Kurzbeschreibung hinterlegt."}</p>
            <div className="mt-row-lg flex flex-wrap gap-2">
              {result.data.tags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
            </div>
          </header>

          <section aria-labelledby="vintage-analysis-heading">
            <h2 id="vintage-analysis-heading" className="mb-row-md display-title text-fluid-xl font-bold">Qualitätsanalyse</h2>
            <QualityAnalysisCard mod={result.data} />
          </section>

          <section aria-labelledby="vintage-release-heading">
            <h2 id="vintage-release-heading" className="mb-row-md display-title text-fluid-xl font-bold">Releases und Release-Tags</h2>
            {result.data.releases.length ? (
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {result.data.releases.map((release) => (
                  <li key={release.id}>
                    <Card className="h-full p-pad-md">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong>{release.version}</strong>
                        <span className="text-fluid-2xs text-ink-muted">{release.createdAt ?? "Datum unbekannt"}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">{release.compatibleVersions.map((tag) => <Badge key={tag} tone="accent">{tag}</Badge>)}</div>
                      <div className="mt-3 border-t border-border pt-3">
                        {release.fileUrl ? (
                          <a href={release.fileUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-fluid-xs font-semibold text-accent hover:underline">
                            Direkt herunterladen ↘ <span className="font-normal text-ink-muted">({release.fileName ?? "offizielle CDN-Datei"})</span>
                          </a>
                        ) : (
                          <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-xs font-semibold text-accent hover:underline">Download auf der ModDB-Seite ↗</a>
                        )}
                        <p className="mt-1 text-fluid-2xs text-ink-muted">Direkter Tief-Link zur offiziellen ModDB-Quelle; Bismut hostet und verändert keine Dateien.</p>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            ) : <Card className="p-pad-md"><p className="text-fluid-sm text-ink-muted">Keine Releases in der API-Antwort enthalten.</p></Card>}
          </section>

          <section aria-labelledby="vintage-links-heading">
            <h2 id="vintage-links-heading" className="mb-row-md display-title text-fluid-xl font-bold">Projektlinks</h2>
            <Card className="p-pad-md">
              {result.data.links.length ? <ul className="flex flex-wrap gap-3">{result.data.links.map((link) => <li key={link.label}><a href={link.url} target="_blank" rel="noreferrer noopener" className="text-fluid-sm font-semibold text-accent hover:underline">{link.label} ↗</a></li>)}</ul> : <p className="text-fluid-sm text-ink-muted">Keine zusätzlichen Projektlinks gemeldet.</p>}
            {result.data.descriptionText && <p className="mt-3 whitespace-pre-line border-t border-border pt-3 text-fluid-sm leading-relaxed text-ink-secondary">{result.data.descriptionText}</p>}
            {result.data.originalDescriptionAvailable && <p className="mt-3 text-fluid-2xs text-ink-muted">Textauszug aus der Originalbeschreibung; Formatierung wurde entfernt. Die vollständige Beschreibung findest du auf der ModDB-Seite.</p>}
            </Card>
          </section>
        </article>
      )}
    </PublicShell>
  );
}
