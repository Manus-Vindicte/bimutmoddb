import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import Link from "next/link";
import { PublicShell } from "@/ui/shell/shells";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "@/ui/primitives";

export const metadata: Metadata = catalogMetadata("modpack");

export default async function ModpacksPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  return (
    <PublicShell wide>
      <SectionHeading
        title="Bismut Modpacks"
        sub="ModDB-Mods werden mit Versionen, Spielversion, Pflicht- und optionalen Abhängigkeiten zu einem prüfbaren Paket zusammengestellt."
        action={
          <Link href="/workspace/modpacks" className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-fluid-sm font-semibold text-accent-ink hover:brightness-105">
            Builder öffnen <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />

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
