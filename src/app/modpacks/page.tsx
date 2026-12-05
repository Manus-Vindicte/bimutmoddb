import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import { LiveModCatalog } from "@/ui/domain/live-mod-catalog";
import Link from "next/link";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = catalogMetadata("modpack");

export default async function ModpacksPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  if (query.source === "community") {
    return (
      <PublicShell>
        <div className="mb-row-lg rounded-lg border border-warning/30 bg-warning-soft/30 p-pad-sm text-fluid-xs text-ink-secondary">
          Bismut-Modpack-Beispiele. Diese Einträge stammen nicht aus der Vintage Story ModDB.
          <Link href="/modpacks" className="ml-2 font-semibold text-accent underline-offset-2 hover:underline">Echte Modpacks öffnen</Link>
        </div>
        <CatalogView
          basePath="/modpacks"
          query={query}
          kind="modpack"
          title="Bismut-Modpack-Beispiele"
          subtitle="Beispielansicht für zukünftige Bismut-Manifeste und Collections."
        />
      </PublicShell>
    );
  }
  return (
    <PublicShell wide>
      <LiveModCatalog basePath="/modpacks" title="Vintage Story Modpacks" mode="modpacks" query={query} />
    </PublicShell>
  );
}
