import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, SectionHeading } from "@/ui/primitives";
import { PublicShell } from "@/ui/shell/shells";
import { searchVintageMods } from "@/services/vintage-moddb";

export const metadata: Metadata = {
  title: "Vintage ModDB Live-Suche",
  description: "Read-only Suche in der offiziellen Vintage Story ModDB.",
};

export default async function VintageModsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const query = q.trim();
  const result = query.length >= 2 ? await searchVintageMods(query) : null;

  return (
    <PublicShell wide>
      <SectionHeading eyebrow="Live-Daten · read-only" title="Vintage ModDB durchsuchen" sub="Suche und Moddetails kommen direkt aus der offiziellen Vintage-Story-ModDB-API. Community-Wertungen und Bismut-Rankings bleiben davon getrennt." />

      <Card className="mb-gap-page p-pad-md">
        <form action="/vintage-mods" method="get" className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="vintage-mod-query" className="sr-only">Modname oder Suchbegriff</label>
          <input id="vintage-mod-query" name="q" type="search" minLength={2} maxLength={100} required defaultValue={query}
            placeholder="Modname oder Suchbegriff" className="min-w-0 flex-1 rounded-lg border border-border-strong bg-surface-raised px-3.5 py-2.5 text-fluid-sm outline-none focus:border-accent" />
          <button type="submit" className="rounded-lg bg-accent px-4 py-2.5 text-fluid-sm font-semibold text-accent-ink hover:brightness-105">ModDB durchsuchen</button>
        </form>
        <p className="mt-3 text-fluid-2xs text-ink-muted">Öffentlicher GET-Zugriff · serverseitiger Cache: 5 Minuten · keine Anmeldung, Downloads oder Änderungen an der Original-ModDB.</p>
      </Card>

      {!query && (
        <Card className="p-pad-md">
          <h2 className="text-fluid-lg font-semibold">Starte eine Suche</h2>
          <p className="mt-1 text-fluid-sm text-ink-secondary">Die Live-API wird erst bei einer Suche mit mindestens zwei Zeichen angefragt.</p>
        </Card>
      )}

      {result && !result.ok && (
        <Card className="border-warning/40 p-pad-md">
          <h2 className="text-fluid-lg font-semibold">Live-Suche gerade nicht verfügbar</h2>
          <p className="mt-1 text-fluid-sm text-ink-secondary">{result.error.message}</p>
          <p className="mt-2 text-fluid-2xs text-ink-muted">Es werden keine Fixture-Ergebnisse als Live-Daten ausgegeben. Bitte versuche es erneut oder öffne die ModDB direkt.</p>
        </Card>
      )}

      {result?.ok && (
        <section aria-labelledby="vintage-results-heading">
          <div className="mb-row-lg flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="eyebrow">Quelle: Vintage Story ModDB</p>
              <h2 id="vintage-results-heading" className="display-title text-fluid-2xl font-bold">Suchergebnisse für „{query}“</h2>
            </div>
            <Badge tone="neutral">{result.data.length} angezeigt · nach Trend sortiert</Badge>
          </div>

          {result.data.length === 0 ? (
            <Card className="p-pad-md"><p className="text-fluid-sm text-ink-secondary">Keine Treffer für diesen Suchbegriff.</p></Card>
          ) : (
            <ul className="grid gap-gap-card sm:grid-cols-2 xl:grid-cols-3">
              {result.data.map((mod) => (
                <li key={mod.id}>
                  <Card className="flex h-full flex-col p-pad-md">
                    <div className="mb-row-md flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="accent">ModDB #{mod.id}</Badge>
                      <span className="text-fluid-2xs text-ink-muted">{mod.side} · {mod.kind}</span>
                    </div>
                    <h3 className="text-fluid-lg font-bold leading-tight">{mod.name}</h3>
                    <p className="mt-1 text-fluid-xs text-ink-muted">von {mod.author}</p>
                    <p className="mt-row-md line-clamp-4 flex-1 text-fluid-sm text-ink-secondary">{mod.summary || "Keine Kurzbeschreibung hinterlegt."}</p>
                    <div className="mt-row-md flex flex-wrap gap-1.5">
                      {mod.tags.slice(0, 4).map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
                    </div>
                    <div className="mt-row-lg flex flex-wrap items-center justify-between gap-2 border-t border-border pt-row-md text-fluid-2xs text-ink-muted">
                      <span>{mod.downloads.toLocaleString("de-DE")} Downloads · {mod.follows.toLocaleString("de-DE")} folgen</span>
                      <Link href={`/vintage-mods/${mod.id}`} className="font-semibold text-accent hover:underline">Details</Link>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
          {result.data.length === 40 && <p className="mt-row-lg text-fluid-2xs text-ink-muted">Die Anzeige ist auf 40 Treffer begrenzt. Verfeinere den Suchbegriff für weitere Ergebnisse.</p>}
        </section>
      )}
    </PublicShell>
  );
}
