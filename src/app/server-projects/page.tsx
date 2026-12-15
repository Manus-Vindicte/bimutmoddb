import { LiveModCatalog, type LiveQuery } from "@/ui/domain/live-mod-catalog";
import { PublicShell } from "@/ui/shell/shells";

export const metadata = { title: "Server-Projekte" };

export default async function ServerProjectsPage({ searchParams }: { searchParams: Promise<LiveQuery> }) {
  return (
    <PublicShell wide>
      <h1 className="mb-gap-card display-title text-fluid-2xl font-bold">Server-Projekte</h1>
      <LiveModCatalog mode="projects" basePath="/server-projects" title="Server-Projekte" showHeading={false} query={await searchParams} />
    </PublicShell>
  );
}
