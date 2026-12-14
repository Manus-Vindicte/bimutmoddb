import type { Metadata } from "next";
import { catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import { LiveModCatalog } from "@/ui/domain/live-mod-catalog";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = catalogMetadata("mod");

/**
 * Mod-Katalog (PT-BMD-024): immer echte Vintage-Story-Daten.
 * Der frühere `?source=community`-Modus mit Fixture-Modkarten ist entfallen –
 * Community-Inhalte gehören auf die ehrliche Player-Choice-Route.
 */
export default async function ModsPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  return (
    <PublicShell wide>
      <LiveModCatalog basePath="/mods" title="Vintage Story Mods" showHeading={false} query={query} />
    </PublicShell>
  );
}
