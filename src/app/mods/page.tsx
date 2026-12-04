import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = catalogMetadata("mod");

export default async function ModsPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  return (
    <PublicShell>
      <CatalogView
        basePath="/mods"
        query={query}
        kind="mod"
        title="Mod-Katalog"
        subtitle="Mods für Vintage Story — gefiltert, sortierbar, teilbar (URL-Parameter)."
      />
    </PublicShell>
  );
}
