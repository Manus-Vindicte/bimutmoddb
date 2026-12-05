import type { Metadata } from "next";
import { LiveModCatalog } from "@/ui/domain/live-mod-catalog";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = { title: "ModDB-Katalog" };

export default async function HomePage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string; page?: string }> }) {
  const query = await searchParams;

  return (
    <PublicShell wide>
      <LiveModCatalog basePath="/" title="ModDB-Katalog" query={query} />
    </PublicShell>
  );
}
