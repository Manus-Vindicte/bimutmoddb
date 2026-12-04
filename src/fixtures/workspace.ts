/** Workspace-Fixtures: Library, Collections des Spielers, Modpack Builder, Notifs. */
import type {
  Collection, LibraryEntry, LauncherHandoff, ModpackDraft, NotificationItem,
} from "@/contracts/workspace";

/** Die "angemeldete" Demo-Person ist Sammlerin Mara (u11). */
export const DEMO_USER_ID = "u11";

export const FIXTURE_LIBRARY: LibraryEntry[] = [
  { projectId: "m1", addedAt: "2026-09-02", pinned: true },
  { projectId: "m2", addedAt: "2026-09-10" },
  { projectId: "m6", addedAt: "2026-09-22" },
  { projectId: "m14", addedAt: "2026-10-05" },
  { projectId: "m16", addedAt: "2026-10-18" },
  { projectId: "m12", addedAt: "2026-11-01" },
];

export const FIXTURE_USER_COLLECTIONS: Collection[] = [
  {
    id: "uc1", slug: "hof-und-haus", name: "Hof und Haus",
    description: "Was auf meinem Server läuft, sortiert nach Bauphase.",
    kind: "user", ownerHandle: "sammlerin-mara",
    projectIds: ["m2", "m16", "m15", "m1"],
    visibility: "private", createdAt: "2026-09-05", updatedAt: "2026-11-20", coverHue: 300,
  },
  {
    id: "uc2", slug: "serverstarter", name: "Serverstarter 2027",
    description: "Kandidaten für den nächsten Serverneustart.",
    kind: "user", ownerHandle: "sammlerin-mara",
    projectIds: ["m6", "m4", "m9", "m17"],
    visibility: "public", createdAt: "2026-10-30", updatedAt: "2026-11-28", coverHue: 210,
  },
];

export const FIXTURE_MODPACK_DRAFTS: ModpackDraft[] = [
  {
    id: "md1", name: "Winterneuanfang", slug: "winterneuanfang",
    projectIds: ["m1", "m2", "m6", "m13", "m14"],
    notes: "Startpaket für die Wintergruppe. Steinschrift erst ab Kapitel 3.",
    locks: { m1: { pinned: false }, m2: { pinned: true }, m6: { pinned: false }, m13: { pinned: false }, m14: { pinned: false } },
    updatedAt: "2026-11-30", createdAt: "2026-11-12", state: "validated_with_warnings",
  },
  {
    id: "md2", name: "Werkstatt-Tour", slug: "werkstatt-tour",
    projectIds: ["m7", "m14", "m11"],
    notes: "Maschinen-Tour für Neulinge. Konfliktursache: Bohrer-Lärm.",
    locks: { m7: { pinned: false }, m14: { versionId: "m14-v1", pinned: true }, m11: { pinned: false } },
    updatedAt: "2026-11-22", createdAt: "2026-10-19", state: "draft",
  },
];

export const FIXTURE_NOTIFICATIONS: NotificationItem[] = [
  { id: "n1", kind: "reply", title: "Antwort auf deine Review", body: "Adelheid Steinmetzin hat auf deine Grubenlampe-Review geantwortet.", createdAt: "2026-11-30", read: false, actorId: "u1", href: "/mods/grubenlampe-plus?tab=reviews" },
  { id: "n2", kind: "release", title: "Neue Version", body: "Wetterwerk 0.9.0 ist veröffentlicht.", createdAt: "2026-11-27", read: false, actorId: "u4", href: "/mods/wetterwerk?tab=versions" },
  { id: "n3", kind: "follow", title: "Neuer Follower", body: "Gastforscher Emil folgt dir jetzt.", createdAt: "2026-11-26", read: true, actorId: "u12", href: "/u/gastforscher-emil" },
  { id: "n4", kind: "moderation", title: "Hinweis der Moderation", body: "Ein Community-Note von dir wurde zur Prüfung markiert.", createdAt: "2026-11-21", read: true, href: "/admin/notes" },
  { id: "n5", kind: "system", title: "Demo-Umgebung", body: "Alle Daten in dieser Umgebung sind fiktive Fixtures.", createdAt: "2026-01-01", read: true, href: "/demo" },
  { id: "n6", kind: "release", title: "Neue Version", body: "Grubenlampe Plus 1.6.0 ist veröffentlicht.", createdAt: "2026-11-19", read: true, actorId: "u1", href: "/mods/grubenlampe-plus?tab=versions" },
];

export const FIXTURE_HANDOFFS: LauncherHandoff[] = [
  { id: "lh1", modpackDraftId: "md1", at: "2026-11-30", state: "simulated", detail: "Handoff an Bismut Launcher simuliert: Manifest 1.2.0, 5 Einträge." },
];
