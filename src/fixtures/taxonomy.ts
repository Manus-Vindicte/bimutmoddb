/** Taxonomie-Fixtures: Kategorien, Tags, Loader, Game-Versions. */

export interface TaxonomyFixture {
  id: string;
  slug: string;
  label: string;
  kind: "category" | "tag";
  state: "active" | "deprecated";
}

export const FIXTURE_CATEGORIES: TaxonomyFixture[] = [
  { id: "cat-adventure", slug: "abenteuer", label: "Abenteuer & RPG", kind: "category", state: "active" },
  { id: "cat-building", slug: "bauen", label: "Bauen & Deko", kind: "category", state: "active" },
  { id: "cat-economy", slug: "wirtschaft", label: "Wirtschaft & Handel", kind: "category", state: "active" },
  { id: "cat-farming", slug: "landwirtschaft", label: "Landwirtschaft", kind: "category", state: "active" },
  { id: "cat-lib", slug: "bibliotheken", label: "Bibliotheken & APIs", kind: "category", state: "active" },
  { id: "cat-machinery", slug: "maschinen", label: "Maschinen & Technik", kind: "category", state: "active" },
  { id: "cat-worldgen", slug: "weltbau", label: "Weltbau & Dungeons", kind: "category", state: "active" },
  { id: "cat-lighting", slug: "licht", label: "Licht & Stimmung", kind: "category", state: "active" },
  { id: "cat-qol", slug: "komfort", label: "Komfort & UI", kind: "category", state: "active" },
  { id: "cat-old", slug: "altbestand", label: "Altbestand", kind: "category", state: "deprecated" },
];

export const FIXTURE_TAGS: TaxonomyFixture[] = [
  { id: "tag-hardcore", slug: "hardcore", label: "Hardcore", kind: "tag", state: "active" },
  { id: "tag-story", slug: "geschichte", label: "Geschichten", kind: "tag", state: "active" },
  { id: "tag-coop", slug: "koop", label: "Koop-freundlich", kind: "tag", state: "active" },
  { id: "tag-performance", slug: "performance", label: "Performance", kind: "tag", state: "active" },
  { id: "tag-client", slug: "client", label: "Client-only", kind: "tag", state: "active" },
  { id: "tag-server", slug: "server", label: "Serverseitig", kind: "tag", state: "active" },
];

export const FIXTURE_LOADERS = ["Vanilla", "Bismut Loader", "Harmony 2", "Stonebridge"] as const;

export const FIXTURE_GAME_VERSIONS = [
  "1.21.5", "1.21.4", "1.20.12", "1.20.7", "1.19.8",
] as const;

export const TAXONOMY_LABEL: Record<string, string> = Object.fromEntries(
  [...FIXTURE_CATEGORIES, ...FIXTURE_TAGS].map((t) => [t.id, t.label]),
);
