import type { Metadata } from "next";
import { LiveModCatalog } from "@/ui/domain/live-mod-catalog";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = {
  title: "Vintage ModDB · Modpack-Tag",
  description: "Read-only-Referenz der ModDB-Projekte mit dem offiziellen Tag Modpack.",
};

export default async function VintageModpacksPage({ searchParams }: {
  searchParams: Promise<{ q?: string; sort?: string; page?: string; view?: string }>;
}) {
  const query = await searchParams;
  return (
    <PublicShell wide>
      <LiveModCatalog basePath="/vintage-modpacks" title="Vintage ModDB Modpack-Einträge" mode="modpacks" query={query} />
    </PublicShell>
  );
}
