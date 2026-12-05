import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card } from "@/ui/primitives";
import { PublicShell } from "@/ui/shell/shells";
import { getVintageMod } from "@/services/vintage-moddb";

export const metadata: Metadata = { title: "Vintage ModDB Moddetails" };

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
