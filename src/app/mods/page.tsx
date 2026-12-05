import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import { LiveModCatalog } from "@/ui/domain/live-mod-catalog";
import { PublicShell } from "@/ui/shell/shells";
import Link from "next/link";

export const metadata: Metadata = catalogMetadata("mod");

export default async function ModsPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  if (query.source === "community") {
    return (
      <PublicShell wide>
        <div className="mb-row-lg rounded-lg border border-warning/30 bg-warning-soft/30 p-pad-sm text-fluid-xs text-ink-secondary">
          Community-Demo mit Beispielprojekten. Diese Einträge stammen nicht aus der Vintage Story ModDB.
          <Link href="/mods" className="ml-2 font-semibold text-accent underline-offset-2 hover:underline">Echte Live-Mods öffnen</Link>
        </div>
        <CatalogView
          basePath="/mods"
          query={query}
          kind="mod"
          title="Bismut Community-Demo"
          subtitle="Beispielansicht für die künftigen Bismut-Bewertungen und Sammlungen."
          headerAction={<Link href="/mods" className="rounded-full border border-accent/50 px-3 py-1 text-fluid-2xs font-semibold text-accent hover:bg-accent-soft">Echte Live-Mods</Link>}
        />
      </PublicShell>
    );
  }
  return (
    <PublicShell wide>
      <LiveModCatalog basePath="/mods" title="Vintage Story Mods" showHeading={false} query={query} />
    </PublicShell>
  );
}
