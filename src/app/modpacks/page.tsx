import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = catalogMetadata("modpack");

export default async function ModpacksPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  return (
    <PublicShell>
      <CatalogView
        basePath="/modpacks"
        query={query}
        kind="modpack"
        title="Modpacks"
        subtitle="Kuratierte Pakete mit Manifest und Lockfile — zusammensetzbar, prüfbar."
      />
    </PublicShell>
  );
}
