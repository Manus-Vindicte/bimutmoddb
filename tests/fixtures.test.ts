import { describe, expect, it } from "vitest";
import {
  CommunityNoteSchema, ProjectSummarySchema, ReviewSchema, UserProfileSchema,
} from "@/contracts/schemas";
import { FIXTURE_EVIDENCE, FIXTURE_PROJECTS, FIXTURE_TEAMS, FIXTURE_USERS, NOTE_FIXTURES, REVIEW_FIXTURES, hueFromSlug } from "@/fixtures/registry";

describe("Fixtures: Determinismus & Eindeutigkeit", () => {
  it("Cover-Hue ist slug-deterministisch", () => {
    expect(hueFromSlug("grubenlampe-plus")).toBe(hueFromSlug("grubenlampe-plus"));
    expect(hueFromSlug("a")).not.toBe(hueFromSlug("b"));
  });

  it("Projekt-IDs und Slugs sind eindeutig", () => {
    const ids = FIXTURE_PROJECTS.map((p) => p.id);
    const slugs = FIXTURE_PROJECTS.map((p) => p.slug);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("Personen-Handles und IDs sind eindeutig", () => {
    expect(new Set(FIXTURE_USERS.map((u) => u.id)).size).toBe(FIXTURE_USERS.length);
    expect(new Set(FIXTURE_USERS.map((u) => u.handle)).size).toBe(FIXTURE_USERS.length);
  });
});

describe("Fixtures: Contract-Validierung (Runtime)", () => {
  it("alle Projekte erfüllen ProjectSummarySchema", () => {
    for (const p of FIXTURE_PROJECTS) {
      const r = ProjectSummarySchema.safeParse(p);
      if (!r.success) throw new Error(`${p.id}: ${r.error.issues.map((i) => i.message).join("; ")}`);
    }
  });

  it("alle Reviews erfüllen ReviewSchema (≥1 Pflicht-Grund)", () => {
    for (const r of REVIEW_FIXTURES) {
      const res = ReviewSchema.safeParse(r);
      if (!res.success) throw new Error(`${r.id}: ${res.error.issues.map((i) => i.message).join("; ")}`);
    }
  });

  it("alle Notes erfüllen CommunityNoteSchema", () => {
    for (const n of NOTE_FIXTURES) {
      const res = CommunityNoteSchema.safeParse(n);
      if (!res.success) throw new Error(`${n.id}: ${res.error.issues.map((i) => i.message).join("; ")}`);
    }
  });

  it("alle Personen erfüllen UserProfileSchema", () => {
    for (const u of FIXTURE_USERS) {
      const res = UserProfileSchema.safeParse(u);
      if (!res.success) throw new Error(`${u.id}: ${res.error.issues.map((i) => i.message).join("; ")}`);
    }
  });

  it("Evidence ist durchgängig illustrativ", () => {
    for (const e of FIXTURE_EVIDENCE) expect(e.illustrative).toBe(true);
  });

  it("Team-Projekt-Verweise existieren", () => {
    for (const t of FIXTURE_TEAMS) {
      for (const pid of t.projects) {
        expect(FIXTURE_PROJECTS.some((p) => p.id === pid), `${t.id} -> ${pid}`).toBe(true);
      }
    }
  });
});
