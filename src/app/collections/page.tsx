import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import { PublicShell } from "@/ui/shell/shells";
import Link from "next/link";
import { SectionHeading } from "@/ui/primitives";

export const metadata: Metadata = catalogMetadata("collection");

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  return (
    <PublicShell wide>
      <SectionHeading
        title="Kollektionen"
        sub="Thematische Empfehlungen und Leselisten aus Mods und Modpacks — mit Reihenfolge, Notizen und sichtbarer Kuratierung."
        action={
          <Link href="/workspace/collections" className="rounded-full bg-accent px-4 py-2 text-fluid-sm font-semibold text-accent-ink hover:brightness-105">
            Kollektion erstellen
          </Link>
        }
      />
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
