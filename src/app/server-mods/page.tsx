import { LiveModCatalog, type LiveQuery } from "@/ui/domain/live-mod-catalog";
import { PublicShell } from "@/ui/shell/shells";

export const metadata = { title: "Server-Mods" };

export default async function ServerModsPage({ searchParams }: { searchParams: Promise<LiveQuery> }) {
  return (
    <PublicShell wide>
      <h1 className="mb-gap-card display-title text-fluid-2xl font-bold">Server-Mods</h1>
      <LiveModCatalog mode="server" basePath="/server-mods" title="Server-Mods" showHeading={false} query={await searchParams} />
    </PublicShell>
  );
}
