/** Globale Suche über Projekte, Personen und Teams. */
import type { ProjectSummary } from "@/contracts/project";
import { FIXTURE_PROJECTS, FIXTURE_TEAMS, FIXTURE_USERS } from "@/fixtures/registry";

export interface GlobalSearchResult {
  projects: ProjectSummary[];
  people: { handle: string; displayName: string; kind: string }[];
  teams: { slug: string; name: string }[];
}

export function globalSearch(query: string): GlobalSearchResult {
  const q = query.trim().toLowerCase();
  if (!q) return { projects: [], people: [], teams: [] };
  return {
    projects: FIXTURE_PROJECTS
      .filter((p) => p.name.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q) || p.slug.includes(q))
      .filter((p) => p.status === "published")
      .slice(0, 12),
    people: FIXTURE_USERS
      .filter((u) => u.displayName.toLowerCase().includes(q) || u.handle.includes(q))
      .slice(0, 6)
      .map((u) => ({ handle: u.handle, displayName: u.displayName, kind: u.kind })),
    teams: FIXTURE_TEAMS
      .filter((t) => t.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map((t) => ({ slug: t.slug, name: t.name })),
  };
}
