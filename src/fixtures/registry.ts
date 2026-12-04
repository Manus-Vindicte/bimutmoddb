/**
 * Fixture Registry — zentrale, maschinenlesbare Übersicht (PT Wave 0.3).
 * Alle Fixtures sind deterministisch, eindeutig fiktiv und mit DEMO-Kennzeichnung.
 */
export const FIXTURE_REVISION = "fr-2026-12-04-a1";
export const DEMO_LABEL = "Konzept-Demo · alle Daten fiktiv";

export {
  FIXTURE_USERS, FIXTURE_TEAMS, hueFromSlug,
} from "./people";
export {
  FIXTURE_CATEGORIES, FIXTURE_TAGS, FIXTURE_LOADERS, FIXTURE_GAME_VERSIONS,
  TAXONOMY_LABEL,
} from "./taxonomy";
export {
  FIXTURE_PROJECTS, FIXTURE_MEMBERSHIP, REVIEW_FIXTURES, NOTE_FIXTURES,
  MAX_DOWNLOADS, MIN_REVIEWS, categoryLabel,
} from "./projects";
export {
  FIXTURE_LIBRARY, FIXTURE_USER_COLLECTIONS, FIXTURE_MODPACK_DRAFTS,
  FIXTURE_NOTIFICATIONS, FIXTURE_HANDOFFS, DEMO_USER_ID,
} from "./workspace";
export {
  FIXTURE_DRAFTS, FIXTURE_RELEASES, FIXTURE_INTEGRATIONS, FIXTURE_STUDIO_TEAM,
  FIXTURE_ANALYTICS, DEMO_CREATOR_ID,
} from "./studio";
export {
  FIXTURE_REPORTS, FIXTURE_APPEALS, FIXTURE_SECURITY_CASES, FIXTURE_JOBS,
  FIXTURE_ANALYSIS_PLAN, FIXTURE_SOURCES, FIXTURE_TAXONOMY_ADMIN,
} from "./admin";
export { FIXTURE_EVIDENCE, COMMUNITY_ELIGIBILITY_VARIANTS } from "./evidence";
