import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, ProgressBar } from "@/ui/primitives";
import { PublicShell } from "@/ui/shell/shells";
import { getVintageMod } from "@/services/vintage-moddb";
import { analyzeVintageMod, type GitActivitySignal } from "@/services/mod-quality";
import { gitPreflight } from "@/services/git-preflight";
import type { VintageModDetail } from "@/contracts/vintage-moddb";

export const metadata: Metadata = { title: "Vintage ModDB Moddetails" };

/**
 * Erklärbare Heuristik-Karte (D-027/D-028), kompakt für die rechte Kopfspalte:
 * zeigt Pflegeartefakte und Server-Einordnung. KI-Erstellung wird nicht
 * automatisch bewertet; die Kennzeichnung erfolgt über die Community-Tags
 * der ModDB (D-028).
 */
function QualityAnalysisCard({ mod, git }: { mod: VintageModDetail; git: GitActivitySignal | null }) {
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
    screenshotCount: mod.screenshotCount,
  }, { git });
  const { side, reliability, publicationQuality: publication, communityQuality: community } = analysis;
  const sideLabel = side.isServerOnly ? "Nur auf dem Server" : side.isClientOnly ? "Nur auf dem Client" : "Client + Server";
  return (
    <aside
      aria-labelledby="vintage-analysis-heading"
      className="rounded-xl border border-border bg-surface-raised/60 p-pad-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="vintage-analysis-heading" className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">
          Qualitätsanalyse
        </h2>
        <Badge tone="accent">Qualität {publication.score}/100</Badge>
      </div>
      <div className="mt-2"><ProgressBar value={publication.score} label="Qualität des Veröffentlichungsbeitrags" /></div>
      <p className="mt-1.5 text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">Veröffentlichungsbeitrag · 25% Profilbild · 25% Medien · 50% Inhalt</p>
      <ul className="mt-0.5 space-y-0.5 text-fluid-2xs text-ink-muted" aria-label="Teilwerte der Veröffentlichungsqualität">
        {publication.parts.map((part) => (
          <li key={part.key}>· {part.label}: {part.score === null ? "keine Daten" : `${Math.round(part.score)}/${part.weight}`}</li>
        ))}
      </ul>

      <div className="mt-row-md border-t border-border pt-row-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">Community-Qualität</p>
          <Badge tone="info">Community {community.score}/100</Badge>
        </div>
        <ul className="mt-1 space-y-0.5 text-fluid-2xs text-ink-muted" aria-label="Teilwerte der Community-Qualität">
          {community.parts.map((part) => (
            <li key={part.key}>· {part.label} ({part.weight}%): {part.score === null ? "keine Bewertung in unserem System" : Math.round(part.score)}</li>
          ))}
        </ul>
        <p className="mt-1 text-fluid-2xs leading-relaxed text-ink-muted">
          {community.ratingAvailable
            ? "Bewertungen aus unserem System, negative zählen 1,5-fach; Reichweite-Signale sind an Live-Perzentilen (p50/p90) normalisiert."
            : "Keine Bewertungen in unserem System – der 55%-Anteil entfällt, die übrigen Signale werden renormalisiert. Reichweite-Signale sind an Live-Perzentilen (p50/p90) normalisiert."}
        </p>
      </div>

      <div className="mt-row-md border-t border-border pt-row-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">Zuverlässigkeit (neutral)</p>
          <Badge tone="neutral">Info</Badge>
        </div>
        {reliability.factors.length > 0 && (
          <ul className="mt-1.5 space-y-0.5 text-fluid-2xs text-ink-muted" aria-label="Begründung der Zuverlässigkeit">
            {reliability.factors.map((factor) => <li key={factor}>· {factor}</li>)}
          </ul>
        )}
        {reliability.git && (
          <p className="mt-1.5 text-fluid-2xs text-ink-muted">
            Repo: <code className="font-mono">{reliability.git.host}/{reliability.git.repo}</code>
            {reliability.git.stars !== null ? ` · ${reliability.git.stars} Sterne` : ""}
          </p>
        )}
        <p className="mt-1.5 text-fluid-2xs leading-relaxed text-ink-muted">
          Nur Information: Quellcode-Link und Aktivität des Git-Repos (read-only Preflight). Fließt nicht positiv oder negativ in die Qualität ein.
        </p>
      </div>

      <div className="mt-row-md border-t border-border pt-row-md">
        <p className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">Server-Einordnung</p>
        <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <Badge tone={side.isServerOnly ? "warning" : "accent"}>{sideLabel}</Badge>
          {side.serverSpecificTag && <Badge tone="neutral">Tag: Server-Specific</Badge>}
          {side.adjusted && <Badge tone="info">per Text korrigiert</Badge>}
        </p>
        <p className="mt-1.5 text-fluid-2xs leading-relaxed text-ink-muted">
          Deklariert: <code className="font-mono">{side.declared}</code> · effektiv: <code className="font-mono">{side.effective}</code>
          {side.adjusted ? " (aus dem Text abgeleitet)" : ""}.
          {!side.tagConsistent
            ? " Der Tag „Server-Specific“ widerspricht dem side-Feld; das side-Feld gewinnt."
            : " Der Tag „Server-Specific“ ist nur ein Sekundärsignal."}
        </p>
        {side.evidence.length > 0 ? (
          <ul className="mt-1.5 space-y-0.5 text-fluid-2xs text-ink-muted" aria-label="Belegstellen aus dem Text">
            {side.evidence.map((snippet) => (
              <li key={snippet} className="italic">„{snippet}…“</li>
            ))}
          </ul>
        ) : null}
      </div>

      <details className="mt-row-md border-t border-border pt-row-md text-fluid-2xs text-ink-muted">
        <summary className="cursor-pointer select-none hover:text-ink">Pflegehinweise ({analysis.flags.length}) · Pflege-Risiko {analysis.effortRisk}/100</summary>
        <ul className="mt-1 space-y-0.5" aria-label="Fehlende Pflegeartefakte im Einzelnen">
          {analysis.flags.map((flag) => (
            <li key={flag.code}>· {flag.label} <strong className="tabular-nums">+{flag.weight}</strong> – {flag.detail}</li>
          ))}
        </ul>
      </details>

      <details className="mt-row-md border-t border-border pt-row-md text-fluid-2xs text-ink-muted">
        <summary className="cursor-pointer select-none hover:text-ink">Hinweise zur Einordnung</summary>
        <p className="mt-1 leading-relaxed">
          Transparenz, keine Strafe: Einzelne Signale können falsch positiv sein (z. B. kurze Mods, neue Autoren).
          Die Analyse ersetzt keine redaktionelle Prüfung und wird nicht automatisch zum Filtern oder Beschriften als Faktum verwendet.
          KI-Erstellung wird nicht automatisch bewertet (D-028); maßgeblich sind die Community-Tags der ModDB.
        </p>
      </details>
    </aside>
  );
}

export default async function VintageModDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const result = await getVintageMod(Number(id));
  if (!result.ok && result.error.code === "not_found") notFound();

  // Schneller, read-only Git-Preflight nur fuer den Quellcode-Link (D-038).
  const sourceUrl = result.ok ? result.data.links.find((link) => link.label.toLowerCase() === "quellcode")?.url ?? null : null;
  const gitResult = sourceUrl ? await gitPreflight(sourceUrl) : null;
  const git = gitResult?.ok ? gitResult.data : null;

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
            <div className="grid gap-gap-card lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] lg:items-start">
              <div className="min-w-0">
                <p className="eyebrow">Vintage Story ModDB · Live-Datensatz #{result.data.id}</p>
                <h1 className="display-title mt-1 text-fluid-3xl font-bold">{result.data.name}</h1>
                <p className="mt-1 text-fluid-sm text-ink-muted">von {result.data.authors.join(", ")} · {result.data.side} · {result.data.kind}</p>
                <p className="mt-row-lg max-w-prose text-fluid-base text-ink-secondary">{result.data.summary || "Keine Kurzbeschreibung hinterlegt."}</p>
                <div className="mt-row-lg flex flex-wrap gap-2">
                  {result.data.tags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
                </div>
                {result.data.originalUrl ? (
                  <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="mt-row-lg inline-flex rounded-lg border border-border-strong px-3.5 py-2 text-fluid-sm font-semibold hover:bg-surface-raised">Original bei ModDB öffnen ↗</a>
                ) : (
                  <p className="mt-row-lg text-fluid-xs text-ink-muted">Für diesen Eintrag gibt es keine öffentliche ModDB-Seite.</p>
                )}
              </div>
              <QualityAnalysisCard mod={result.data} git={git} />
            </div>
          </header>

          {result.data.descriptionText && (
            <section aria-labelledby="vintage-description-heading">
              <h2 id="vintage-description-heading" className="mb-row-md display-title text-fluid-xl font-bold">Beschreibung</h2>
              <Card className="p-pad-md">
                <p className="whitespace-pre-line text-fluid-sm leading-relaxed text-ink-secondary">{result.data.descriptionText}</p>
                {result.data.originalDescriptionAvailable && (
                  <p className="mt-row-md border-t border-border pt-row-md text-fluid-2xs text-ink-muted">
                    Textauszug aus der Originalbeschreibung; Formatierung wurde entfernt. Die vollständige Beschreibung findest du
                    {result.data.originalUrl ? <> auf der <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">ModDB-Seite</a></> : " auf der ModDB (keine öffentliche Seite verlinkt)"}.
                  </p>
                )}
              </Card>
            </section>
          )}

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
                        ) : result.data.originalUrl ? (
                          <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-xs font-semibold text-accent hover:underline">Download auf der ModDB-Seite ↗</a>
                        ) : (
                          <span className="text-fluid-xs text-ink-muted">Kein Download-Link hinterlegt</span>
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
            </Card>
          </section>
        </article>
      )}
    </PublicShell>
  );
}
