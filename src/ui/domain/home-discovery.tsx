/**
 * Home-Discovery-Band (D-032): Aufsteigend / Neue Releases / Updates aus dem
 * echten ModDB-Pool. Server-Komponente; die Ableitung liegt in
 * services/home-discovery.ts, nicht in der UI.
 */
import { DiscoverySwitcher } from "./discovery-switcher";
import { HomeTops } from "./home-tops";
import { homeDiscovery, type DiscoverySection } from "@/services/home-discovery";
import { Card } from "@/ui/primitives";
import { LiveModCard } from "@/ui/domain/live-mod-card";

const SORT_LINKS: Record<DiscoverySection["key"], string> = {
  rising: "/mods?sort=trendingpoints",
  "new-releases": "/mods?sort=lastreleased",
  updates: "/mods?sort=lastreleased",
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

  const panels = result.data.sections.map(({ key, title, items }) => ({
    key, title, href: SORT_LINKS[key],
    content: items.length ? (
      <ul className="landing-cards grid grid-cols-1 gap-gap-card sm:grid-cols-2 lg:grid-cols-4">
        {items.map((mod) => <LiveModCard key={mod.id} mod={mod} variant="compact" />)}
      </ul>
    ) : <Card className="p-pad-md">Keine Einträge.</Card>,
  }));
  return (
    <DiscoverySwitcher panels={[...panels, {
      key: "ranks", title: "Ranglisten", href: "/mods?sort=downloads", content: <HomeTops variant="panel" />,
    }]} />
  );
}
