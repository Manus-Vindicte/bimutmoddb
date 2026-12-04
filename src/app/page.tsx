import type { Metadata } from "next";
import { CatalogView, type CatalogQuery } from "@/ui/domain/catalog-view";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = { title: "ModDB-Katalog" };

export default async function HomePage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;

  return (
    <PublicShell wide>
      <CatalogView
        basePath="/"
        query={query}
        title="ModDB-Katalog"
        subtitle="Entdecke Mods, Modpacks und Kollektionen. Filter, Sortierung und Ansicht bleiben über die URL teilbar."
        showHeader={false}
      />
    </PublicShell>
  );
}
