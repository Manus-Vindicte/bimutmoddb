/** Personen/Creator/Team/Evidence-Lesezugriffe (rein, SSR-tauglich). */
import { err, ok, type Result } from "@/contracts/common";
import type { CreatorProfile, EvidenceRecord, TeamProfile, UserProfile } from "@/contracts/user";
import {
  FIXTURE_EVIDENCE, FIXTURE_PROJECTS, FIXTURE_TEAMS, FIXTURE_USERS,
} from "@/fixtures/registry";

export function findUser(handleOrId: string): Result<UserProfile> {
  const u = FIXTURE_USERS.find((x) => x.handle === handleOrId || x.id === handleOrId);
  if (!u) return err("not_found", `Profil '${handleOrId}' nicht in Fixtures (Demo).`);
  return ok(u);
}

export function listUsers(): UserProfile[] {
  return FIXTURE_USERS;
}

export function creatorProfile(handle: string): Result<CreatorProfile> {
  const r = findUser(handle);
  if (!r.ok) return r;
  const u = r.data;
  const projects = FIXTURE_PROJECTS.filter(
    (p) => p.ownerId === u.id || FIXTURE_TEAMS.some((t) => t.projects.includes(p.id) && t.members.some((m) => m.userId === u.id)),
  );
  const mods = projects.filter((p) => p.kind === "mod").length;
  const packs = projects.filter((p) => p.kind === "modpack").length;
  const cols = projects.filter((p) => p.kind === "collection").length;
  const reviewsOf = projects.flatMap((p) => p.reviewThread);
  const avg = reviewsOf.length ? reviewsOf.reduce((s, x) => s + x.rating, 0) / reviewsOf.length : null;
  const replied = reviewsOf.filter((x) => x.creatorReply).length;
  const responseRate = reviewsOf.length ? Math.round((replied / reviewsOf.length) * 100) : null;

  return ok({
    ...u, kind: u.kind === "player" ? "creator" : u.kind,
    projects: projects.map((p) => p.id),
    projectsTotalDownloads: projects.reduce((s, p) => s + p.downloads, 0),
    stats: {
      mods, modpacks: packs, collections: cols,
      avgRating: avg ? Math.round(avg * 10) / 10 : null,
      responseRate,
    },
    trust: trustFor(u.id, projects.length, responseRate),
    linkedServices: linkedServicesFor(u.id),
    publicEvidence: FIXTURE_EVIDENCE.filter((e) => e.creatorId === u.id).map((e) => e.id),
  });
}

function trustFor(userId: string, projectCount: number, responseRate: number | null): CreatorProfile["trust"] {
  const established = ["u1", "u3", "u4", "u6"].includes(userId);
  return established
    ? {
        level: "established",
        note: "Vorerst, illustrativ (D-009): keine Policy-Schwellenwerte.",
        factors: [
          { label: "Öffentliche Evidence", value: "3 Nachweise", illustrative: true },
          { label: "Antwortquote (Reviews)", value: responseRate === null ? "Keine Reviews" : `${responseRate} %`, illustrative: true },
          { label: "Aktive Projekte", value: `${projectCount}`, illustrative: true },
          { label: "Verknüpfte Identitäten", value: "GitHub + ModDB-Autor-ID", illustrative: true },
        ],
      }
    : projectCount > 0
      ? {
          level: "emerging",
          note: "Vorerst, illustrativ (D-009).",
          factors: [
            { label: "Öffentliche Evidence", value: "1–2 Nachweise", illustrative: true },
            { label: "Aktive Projekte", value: `${projectCount}`, illustrative: true },
          ],
        }
      : { level: "unassessed", note: "Keine Trust-Basis — bewusst nicht erfunden.", factors: [] };
}

function linkedServicesFor(userId: string): CreatorProfile["linkedServices"] {
  const map: Record<string, CreatorProfile["linkedServices"]> = {
    u1: [
      { kind: "github", label: "GitHub: steinmetzin", state: "linked" },
      { kind: "moddb_author", label: "ModDB-Autor-ID AD-1180", state: "verified", note: "Ownership-Nachweis ev5" },
      { kind: "vintagestory", label: "VS-Konto", state: "linked" },
      { kind: "crowdin", label: "Crowdin", state: "pending" },
    ],
    u4: [
      { kind: "github", label: "GitHub: ackerfee", state: "linked" },
      { kind: "vintagestory", label: "VS-Konto", state: "linked" },
    ],
    u6: [
      { kind: "github", label: "GitHub: werkmeister", state: "unverified", note: "Verifizierung offen" },
    ],
  };
  return map[userId] ?? [{ kind: "github", label: "GitHub", state: "missing", note: "nicht verknüpft" }];
}

export function teamProfile(slug: string): Result<TeamProfile> {
  const t = FIXTURE_TEAMS.find((x) => x.slug === slug);
  if (!t) return err("not_found", `Team '${slug}' nicht in Fixtures (Demo).`);
  return ok(t);
}

export function evidenceRecord(id: string): Result<EvidenceRecord> {
  const e = FIXTURE_EVIDENCE.find((x) => x.id === id);
  if (!e) return err("not_found", `Evidence '${id}' nicht in Fixtures (Demo).`);
  return ok(e);
}

export function evidenceByIds(ids: string[]): EvidenceRecord[] {
  return FIXTURE_EVIDENCE.filter((e) => ids.includes(e.id));
}

/** Öffentliche Nutzerprofile: Projekte, die eine Person sichtbar besitzt/beiträgt. */
export function userProjects(userId: string) {
  return FIXTURE_PROJECTS.filter((p) => p.ownerId === userId);
}
