import type { Metadata } from "next";
import { CatalogView, catalogMetadata, type CatalogQuery } from "@/ui/domain/catalog-view";
import { PublicShell } from "@/ui/shell/shells";
import Link from "next/link";
import { Bookmark, MessageSquareText, Users } from "lucide-react";
import { Card, SectionHeading } from "@/ui/primitives";

export const metadata: Metadata = catalogMetadata("collection");

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  return (
    <PublicShell wide>
      <SectionHeading
        eyebrow="Bismut ModDB · kuratierte Sammlungen"
        title="Kollektionen"
        sub="Thematische Empfehlungen und Leselisten aus Mods und Modpacks — mit Reihenfolge, Notizen und sichtbarer Kuratierung."
        action={
          <Link href="/workspace/collections" className="rounded-full bg-accent px-4 py-2 text-fluid-sm font-semibold text-accent-ink hover:brightness-105">
            Kollektion erstellen
          </Link>
        }
      />
      <div className="mb-gap-page grid gap-gap-card md:grid-cols-3">
        <Card className="p-pad-md">
          <Bookmark className="mb-row-md size-5 text-accent" aria-hidden />
          <h2 className="font-semibold">Themen statt Installationspläne</h2>
          <p className="mt-row-sm text-fluid-xs text-ink-secondary">Eine Kollektion erklärt, welche Projekte zu einem Thema passen. Version-Pins und Lockfiles gehören zum Modpack.</p>
        </Card>
        <Card className="p-pad-md">
          <MessageSquareText className="mb-row-md size-5 text-accent" aria-hidden />
          <h2 className="font-semibold">Begründete Reihenfolge</h2>
          <p className="mt-row-sm text-fluid-xs text-ink-secondary">Kuratorinnen und Kuratoren können Auswahl und Platzierung nachvollziehbar kommentieren.</p>
        </Card>
        <Card className="p-pad-md">
          <Users className="mb-row-md size-5 text-accent" aria-hidden />
          <h2 className="font-semibold">Öffentlich oder privat</h2>
          <p className="mt-row-sm text-fluid-xs text-ink-secondary">Kollektionen sind Bismut-Inhalte und können aus offiziellen Mod-Einträgen und Bismut-Modpacks kuratiert werden.</p>
          <Link href="/modpacks" className="mt-row-md inline-flex items-center gap-1 text-fluid-xs font-semibold text-accent hover:underline">Bismut-Modpacks ansehen</Link>
        </Card>
      </div>
      <CatalogView
        basePath="/collections"
        query={query}
        kind="collection"
        title="Öffentliche Kollektionen"
        subtitle="Bismut-kuratierte Sets mit erkennbarer Perspektive. Die derzeitigen Datensätze dienen der Konzeptansicht."
        headerAction={<Link href="/workspace/collections" className="rounded-full border border-accent/50 px-3 py-1 text-fluid-2xs font-semibold text-accent hover:bg-accent-soft">Kollektion erstellen</Link>}
      />
    </PublicShell>
  );
}
