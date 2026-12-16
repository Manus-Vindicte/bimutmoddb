import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import Link from "next/link";
import { PublicShell } from "@/ui/shell/shells";
import { EmptyState } from "@/ui/primitives";

export const metadata: Metadata = catalogMetadata("modpack");

export default async function ModpacksPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  if (process.env.NODE_ENV === "production") {
    return (
      <PublicShell wide>
        <EmptyState
          headingLevel="h1"
          title="Noch keine öffentlichen Modpacks"
          hint="Bismut zeigt hier keine Beispiel-Pakete oder erfundenen Kennzahlen. Modpacks erscheinen, sobald Creator:innen sie veröffentlichen."
        />
      </PublicShell>
    );
  }
  return (
    <PublicShell wide>
      <CatalogView
        basePath="/modpacks"
        query={query}
        kind="modpack"
        showHeader={false}
        title="Modpacks entdecken"
        subtitle="Von der Bismut-Community zusammengestellte Pakete. Die aktuellen Einträge und Kennzahlen sind Konzept-Daten."
        headerAction={<Link href="/workspace/modpacks" className="rounded-full border border-accent/50 px-3 py-1 text-fluid-2xs font-semibold text-accent hover:bg-accent-soft">Eigenes Pack entwerfen</Link>}
      />
    </PublicShell>
  );
}
