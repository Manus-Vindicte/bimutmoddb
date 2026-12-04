import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import { PublicShell } from "@/ui/shell/shells";
import Link from "next/link";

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
        headerAction={<Link href="/vintage-mods" className="rounded-full border border-accent/50 px-3 py-1 text-fluid-2xs font-semibold text-accent hover:bg-accent-soft">Vintage ModDB Live</Link>}
      />
    </PublicShell>
  );
}
