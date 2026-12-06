import type { Metadata } from "next";
import { LiveModCatalog } from "@/ui/domain/live-mod-catalog";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = {
  title: "Vintage ModDB Live-Katalog",
  description: "Echte Vintage Story Mods mit Live-Daten aus der offiziellen ModDB.",
};

export default async function VintageModsPage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string; page?: string; side?: string; view?: string }> }) {
  const query = await searchParams;
  return (
    <PublicShell wide>
      <LiveModCatalog basePath="/vintage-mods" title="Vintage ModDB Live-Katalog" query={query} />
    </PublicShell>
  );
}
