import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import Link from "next/link";
import { PublicShell } from "@/ui/shell/shells";
import { ArrowRight, Boxes, ExternalLink, ListChecks } from "lucide-react";
import { Card, SectionHeading } from "@/ui/primitives";

export const metadata: Metadata = catalogMetadata("modpack");

export default async function ModpacksPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  return (
    <PublicShell wide>
      <SectionHeading
        eyebrow="Bismut ModDB · reproduzierbare Zusammenstellungen"
        title="Bismut Modpacks"
        sub="ModDB-Mods werden mit Versionen, Spielversion, Pflicht- und optionalen Abhängigkeiten zu einem prüfbaren Paket zusammengestellt."
        action={
          <Link href="/workspace/modpacks" className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-fluid-sm font-semibold text-accent-ink hover:brightness-105">
            Builder öffnen <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />

      <div className="mb-gap-page grid gap-gap-card md:grid-cols-3">
        <Card className="p-pad-md">
          <Boxes className="mb-row-md size-5 text-accent" aria-hidden />
          <h2 className="font-semibold">Ein installierbarer Stand</h2>
          <p className="mt-row-sm text-fluid-xs text-ink-secondary">Ein Pack verweist auf konkrete ModDB-Projekte und Versionen; das Manifest hält den gemeinsamen Zielstand fest.</p>
        </Card>
        <Card className="p-pad-md">
          <ListChecks className="mb-row-md size-5 text-accent" aria-hidden />
          <h2 className="font-semibold">Abhängigkeiten im Blick</h2>
          <p className="mt-row-sm text-fluid-xs text-ink-secondary">Pflicht, optional, Konflikt und Spielversions-Kompatibilität gehören zur Pack-Prüfung.</p>
        </Card>
        <Card className="p-pad-md">
          <ExternalLink className="mb-row-md size-5 text-accent" aria-hidden />
          <h2 className="font-semibold">Bismut-eigene Kuratierung</h2>
          <p className="mt-row-sm text-fluid-xs text-ink-secondary">Der Vintage-ModDB-Tag „Modpack“ ist ein externer Projekthinweis, kein Bismut-Packmanifest.</p>
          <Link href="/vintage-modpacks" className="mt-row-md inline-flex items-center gap-1 text-fluid-xs font-semibold text-accent hover:underline">Vintage-ModDB-Pack-Einträge ansehen <ArrowRight className="size-3.5" aria-hidden /></Link>
        </Card>
      </div>

      <CatalogView
        basePath="/modpacks"
        query={query}
        kind="modpack"
        title="Modpacks entdecken"
        subtitle="Von der Bismut-Community zusammengestellte Pakete. Die aktuellen Einträge und Kennzahlen sind Konzept-Daten."
        headerAction={<Link href="/workspace/modpacks" className="rounded-full border border-accent/50 px-3 py-1 text-fluid-2xs font-semibold text-accent hover:bg-accent-soft">Eigenes Pack entwerfen</Link>}
      />
    </PublicShell>
  );
}
