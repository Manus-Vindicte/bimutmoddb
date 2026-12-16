import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import { PublicShell } from "@/ui/shell/shells";
import { EmptyState } from "@/ui/primitives";
import Link from "next/link";

export const metadata: Metadata = catalogMetadata("collection");

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  if (process.env.NODE_ENV === "production") {
    return (
      <PublicShell wide>
        <EmptyState
          headingLevel="h1"
          title="Noch keine öffentlichen Kollektionen"
          hint="Bismut zeigt hier keine Beispiel-Sammlungen. Öffentliche Kollektionen erscheinen, sobald Creator:innen sie veröffentlichen."
        />
      </PublicShell>
    );
  }
  return (
    <PublicShell wide>
      <CatalogView
        basePath="/collections"
        query={query}
        kind="collection"
        showHeader={false}
        title="Öffentliche Kollektionen"
        subtitle="Bismut-kuratierte Sets mit erkennbarer Perspektive. Die derzeitigen Datensätze dienen der Konzeptansicht."
        headerAction={<Link href="/workspace/collections" className="rounded-full border border-accent/50 px-3 py-1 text-fluid-2xs font-semibold text-accent hover:bg-accent-soft">Kollektion erstellen</Link>}
      />
    </PublicShell>
  );
}
