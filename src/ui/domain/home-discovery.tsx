/**
 * Discovery-Bereich der Startseite: Aufsteigend, Neue Releases, Updates,
 * Ranglisten sowie das gemischte Bereichs-Karussell auf einen Blick.
 */
import { Card } from "@/ui/primitives";
import { DiscoverySwitcher } from "./discovery-switcher";
import { HomeTops } from "./home-tops";
import { LiveModCard } from "./live-mod-card";
import {
  buildMixedDiscoveryItems,
  homeDiscovery,
  type DiscoverySection,
} from "@/services/home-discovery";
import { listVintageMods } from "@/services/vintage-moddb";
import { getServerLocale, translate } from "@/i18n/translate";

const SORT_LINKS: Record<DiscoverySection["key"], string> = {
  rising: "/mods?sort=trending",
  "new-releases": "/mods?sort=newest",
  updates: "/mods?sort=newest",
};

const CARDS_PER_SLIDE = 4;

export async function HomeDiscoverySections() {
  const locale = await getServerLocale();
  const [result, rankedResult] = await Promise.all([
    homeDiscovery(4, locale),
    listVintageMods("downloads"),
  ]);
  if (!result.ok) {
    return (
      <Card className="border-warning/40 p-pad-md">
        <h2 className="text-fluid-base font-semibold">{translate(locale, "home.unavailable.title")}</h2>
        <p className="mt-1 text-fluid-sm text-ink-secondary">{result.error.message}</p>
      </Card>
    );
  }

  const rankedMods = rankedResult.ok ? rankedResult.data : [];
  const mixedItems = buildMixedDiscoveryItems(result.data.sections, rankedMods, locale, 4);
  const mixedSlides: React.ReactNode[] = [];
  for (let i = 0; i < mixedItems.length; i += CARDS_PER_SLIDE) {
    const chunk = mixedItems.slice(i, i + CARDS_PER_SLIDE);
    mixedSlides.push(
      <ul key={i} className="landing-cards grid grid-cols-1 gap-gap-card sm:grid-cols-2 lg:grid-cols-4">
        {chunk.map((entry) => (
          <LiveModCard
            locale={locale}
            key={entry.mod.id}
            mod={entry.mod}
            variant="compact"
            areaBadge={entry.areaLabel}
          />
        ))}
      </ul>,
    );
  }

  const panels = result.data.sections.map(({ key, title, items }) => ({
    key,
    title,
    href: SORT_LINKS[key],
    content: items.length ? (
      <ul className="landing-cards grid grid-cols-1 gap-gap-card sm:grid-cols-2 lg:grid-cols-4">
        {items.map((mod) => <LiveModCard locale={locale} key={mod.id} mod={mod} variant="compact" />)}
      </ul>
    ) : <Card className="p-pad-md">{translate(locale, "home.noEntries")}</Card>,
  }));

  return (
    <DiscoverySwitcher
      locale={locale}
      mixedSlides={mixedSlides}
      panels={[
        ...panels,
        {
          key: "ranks",
          title: translate(locale, "home.ranks"),
          href: "/mods?sort=downloads",
          content: <HomeTops variant="panel" />,
        },
      ]}
    />
  );
}
