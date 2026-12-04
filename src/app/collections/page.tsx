import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = catalogMetadata("collection");

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  return (
    <PublicShell>
      <CatalogView
        basePath="/collections"
        query={query}
        kind="collection"
        title="Öffentliche Kollektionen"
        subtitle="Von der Community kuratierte Sets — Reihenfolge und Begründung sichtbar."
      />
    </PublicShell>
  );
}
