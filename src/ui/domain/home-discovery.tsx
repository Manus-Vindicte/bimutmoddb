/**
 * Home-Discovery-Band (D-032): Aufsteigend / Neue Releases / Updates aus dem
 * echten ModDB-Pool. Server-Komponente; die Ableitung liegt in
 * services/home-discovery.ts, nicht in der UI.
 */
import Link from "next/link";
import { RefreshCw, Sparkles, TrendingUp } from "lucide-react";
import { homeDiscovery, type DiscoverySection } from "@/services/home-discovery";
import { Card, SectionHeading, buttonClass } from "@/ui/primitives";
import { LiveModCard } from "@/ui/domain/live-mod-card";

const ICONS: Record<DiscoverySection["key"], React.ReactNode> = {
  rising: <TrendingUp className="size-4" aria-hidden />,
  "new-releases": <Sparkles className="size-4" aria-hidden />,
  updates: <RefreshCw className="size-4" aria-hidden />,
};

const SORT_LINKS: Record<DiscoverySection["key"], string> = {
  rising: "/vintage-mods?sort=trendingpoints",
  "new-releases": "/vintage-mods?sort=lastreleased",
  updates: "/vintage-mods?sort=lastreleased",
};

export async function HomeDiscoverySections() {
  const result = await homeDiscovery();
  if (!result.ok) {
    return (
      <Card className="border-warning/40 p-pad-md">
        <h2 className="text-fluid-base font-semibold">Discovery-Listen gerade nicht erreichbar</h2>
        <p className="mt-1 text-fluid-sm text-ink-secondary">{result.error.message}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-gap-page">
      <p className="text-fluid-2xs font-semibold uppercase tracking-[0.12em] text-accent">
        <span aria-hidden className="mr-2 inline-block h-px w-5 bg-accent align-middle" />Live aus der Vintage ModDB
      </p>
      {result.data.sections.map((section) => (
        <section key={section.key} aria-labelledby={`home-discovery-${section.key}`}>
          <SectionHeading
            title={section.title}
            sub={section.rationale}
            action={
              <Link href={SORT_LINKS[section.key]} className={buttonClass("quiet", "sm")}>
                Alle ansehen →
              </Link>
            }
          />
          <span id={`home-discovery-${section.key}`} className="sr-only">{section.title}</span>
          {section.items.length === 0 ? (
            <Card className="p-pad-md">
              <p className="text-fluid-sm text-ink-muted">Derzeit keine passenden Einträge im Live-Datensatz.</p>
            </Card>
          ) : (
            <ul className="flex snap-x snap-mandatory gap-gap-card overflow-x-auto pb-1">
              {section.items.map((mod) => (
                <LiveModCard
                  key={mod.id}
                  mod={mod}
                  variant="compact"
                  className="w-[80%] shrink-0 snap-start sm:w-[calc((100%-var(--gap-card))/2)] xl:w-[calc((100%-2*var(--gap-card))/3)] 2xl:w-[calc((100%-3*var(--gap-card))/4)]"
                />
              ))}
            </ul>
          )}
        </section>
      ))}
      <p className="flex items-center gap-2 text-fluid-2xs text-ink-muted">
        {ICONS.rising}
        Abgeleitet aus {result.data.poolSize.toLocaleString("de-DE")} Live-Einträgen · Heuristiken erklärt je Liste · read-only
      </p>
    </div>
  );
}
