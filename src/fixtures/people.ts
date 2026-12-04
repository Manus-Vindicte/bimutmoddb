/** Deterministische Personen- und Team-Fixtures (fiktiv, Demo). */

import type { TeamProfile, UserProfile } from "@/contracts/user";

export const FIXTURE_USERS: UserProfile[] = [
  { id: "u1", handle: "steinmetzin", displayName: "Adelheid Steinmetzin", kind: "creator", joinedAt: "2025-03-12", bio: "Baut Licht, Werkzeug und gelegentlich Treppen. Autorin von Grubenlampe Plus.", avatarHue: 24 },
  { id: "u2", handle: "bergmann-kowalski", displayName: "Bergmann Kowalski", kind: "player", joinedAt: "2025-04-02", bio: "Spielt seit Alpha. Gräbt gerne zu tief.", avatarHue: 210 },
  { id: "u3", handle: "lichtfleck", displayName: "Lichtfleck", kind: "creator", joinedAt: "2025-02-20", bio: "Atmosphäre über Effizienz.", avatarHue: 52 },
  { id: "u4", handle: "ackerfee", displayName: "Ackerfee", kind: "creator", joinedAt: "2025-01-30", bio: "Landwirtschaft, Bienenzucht, Bestellungen des Frühlings.", avatarHue: 96 },
  { id: "u5", handle: "moderatorin-grete", displayName: "Moderatorin Grete", kind: "moderator", joinedAt: "2024-11-05", bio: "Kümmerert sich um Queue, Appeals und gute Nerven.", avatarHue: 280 },
  { id: "u6", handle: "werkmeister-jonas", displayName: "Werkmeister Jonas", kind: "creator", joinedAt: "2025-05-18", bio: "Maschinen, Bohrer, Dinge die dröhnen.", avatarHue: 20 },
  { id: "u7", handle: "kartenklaas", displayName: "Kartenklaas", kind: "creator", joinedAt: "2025-06-22", bio: "Kartiert alles. Zweimal.", avatarHue: 190 },
  { id: "u8", handle: "bienenmutter", displayName: "Bienenmutter", kind: "creator", joinedAt: "2025-07-11", bio: "Brut, Honig, Stacheligkeiten.", avatarHue: 66 },
  { id: "u9", handle: "schreinerlein", displayName: "Schreinerlein", kind: "creator", joinedAt: "2025-08-09", bio: "Formen, Leisten, Zierleisten.", avatarHue: 34 },
  { id: "u10", handle: "tiefensohn", displayName: "Tiefensohn", kind: "creator", joinedAt: "2025-09-14", bio: "Was unten leuchtet, war vorher oben.", avatarHue: 260 },
  { id: "u11", handle: "sammlerin-mara", displayName: "Sammlerin Mara", kind: "player", joinedAt: "2025-10-01", bio: "Kuratiert Modpacks und Tee.", avatarHue: 320 },
  { id: "u12", handle: "gastforscher-emil", displayName: "Gastforscher Emil", kind: "player", joinedAt: "2025-11-20", bio: "Neu hier. Testet viel.", avatarHue: 150 },
];

export const FIXTURE_TEAMS: TeamProfile[] = [
  {
    id: "t1", slug: "grubenlicht-kollektiv", name: "Grubenlicht Kollektiv",
    bio: "Vier Autorinnen und Autoren für Beleuchtung, Stimmung und Tiefenadern.",
    foundedAt: "2025-03-20", avatarHue: 40,
    members: [
      { userId: "u1", role: "owner" }, { userId: "u3", role: "maintainer" },
      { userId: "u10", role: "contributor" }, { userId: "u6", role: "contributor" },
    ],
    projects: ["m1", "m4", "m9"],
  },
  {
    id: "t2", slug: "ackerbau-gilde", name: "Ackerbau-Gilde",
    bio: "Landwirtschaft, Bienen, Wetter — ein Ökosystem-Verbund.",
    foundedAt: "2025-02-01", avatarHue: 100,
    members: [{ userId: "u4", role: "owner" }, { userId: "u8", role: "maintainer" }],
    projects: ["m2", "m8", "m6"],
  },
  {
    id: "t3", slug: "werkzeugwerkstatt-nord", name: "Werkzeugwerkstatt Nord",
    bio: "Maschinenbau-Schmiede für Bohrer, Karren und Automatik.",
    foundedAt: "2025-06-10", avatarHue: 12,
    members: [{ userId: "u6", role: "owner" }, { userId: "u9", role: "contributor" }],
    projects: ["m7", "m11", "m14"],
  },
];

/** Deterministischer Farbton aus Slug (Cover/Avatar-Seed, D-006). */
export function hueFromSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) % 360;
  return h;
}
