"use client";
/** Community-Aktionen: +1, Reviews, Antworten, Notes, Meldungen, Follow. */
import type { ReviewReason, ReportReason, ReportKind } from "@/contracts/review";
import type { Review, CommunityNote, NoteKind } from "@/contracts/review";
import { err, ok, type Result } from "@/contracts/common";
import { DEMO_USER_ID } from "@/fixtures/registry";
import { getDemoState, updateDemoState } from "./store";

export function mergedReviewThread(base: Review[]): Review[] {
  const s = getDemoState();
  const plus = (r: Review) => r.plusOnes + (s.plusOnes[r.id] ? 1 : 0);
  const baseMerged = base.map((r) => ({ ...r, plusOnes: plus(r) }));
  const own = s.userReviews.filter((r) => r.projectId === base[0]?.projectId).map((r) => ({ ...r, plusOnes: plus(r) }));
  return [...own, ...baseMerged];
}

export function mergedNotes(base: CommunityNote[]): CommunityNote[] {
  const s = getDemoState();
  const applied = (n: CommunityNote): CommunityNote => {
    const o = s.noteOverrides[n.id];
    return { ...n, status: o?.status ?? n.status, helpful: n.helpful + (s.helpfulNotes[n.id] ? 1 : 0) };
  };
  const own = s.userNotes.filter((n) => n.projectId === base[0]?.projectId);
  return [...own.map(applied), ...base.map(applied)];
}

export function togglePlusOne(reviewId: string): void {
  updateDemoState((s) => {
    const next = { ...s.plusOnes };
    if (next[reviewId]) delete next[reviewId]; else next[reviewId] = true;
    return { ...s, plusOnes: next };
  });
}

export function toggleNoteHelpful(noteId: string): void {
  updateDemoState((s) => {
    const next = { ...s.helpfulNotes };
    if (next[noteId]) delete next[noteId]; else next[noteId] = true;
    return { ...s, helpfulNotes: next };
  });
}

/** Gemeinsamer Schreib-Guard: ohne Sitzung wird nichts geschrieben (fail-closed). */
function requireWriter(): Result<void> {
  const identity = getDemoState().identity;
  if (!identity.signedIn) return err("forbidden", "Anmeldung erforderlich.");
  if (identity.communityEligibility === "ineligible") {
    return err("forbidden", "Community-Teilnahme ist für dieses Konto nicht freigegeben.");
  }
  return ok(undefined);
}

/** Review mit Pflicht-Gründen (klickbar, ≥ 1) — PT Wave 3.2. */
export function submitReview(input: {
  projectId: string; rating: 1 | 2 | 3 | 4 | 5; reasons: ReviewReason[]; body?: string;
}): Result<Review> {
  const allowed = requireWriter();
  if (!allowed.ok) return allowed;
  if (!input.reasons.length) return err("validation", "Mindestens ein passender Grund ist Pflicht.");
  if (input.reasons.length > 3) return err("validation", "Höchstens drei Gründe.");
  const review: Review = {
    id: `ur-${Date.now().toString(36)}`,
    projectId: input.projectId,
    authorId: DEMO_USER_ID,
    createdAt: new Date().toISOString().slice(0, 10),
    rating: input.rating,
    reasons: input.reasons,
    body: input.body?.trim() || undefined,
    revision: 1, edits: 0, plusOnes: 0,
  };
  updateDemoState((s) => ({ ...s, userReviews: [review, ...s.userReviews] }));
  return ok(review);
}

/** Review-Revision: nur eigene Reviews, erhöht revision/edits. */
export function reviseReview(reviewId: string, patch: { body?: string; reasons?: ReviewReason[] }): Result<Review> {
  const s = getDemoState();
  const idx = s.userReviews.findIndex((r) => r.id === reviewId);
  if (idx < 0) return err("forbidden", "Nur eigene Reviews sind revisierbar (Demo).");
  const r = { ...s.userReviews[idx] };
  if (patch.body !== undefined) r.body = patch.body;
  if (patch.reasons !== undefined && patch.reasons.length) r.reasons = patch.reasons;
  r.revision += 1; r.edits += 1;
  updateDemoState((s2) => {
    const arr = [...s2.userReviews]; arr[idx] = r;
    return { ...s2, userReviews: arr };
  });
  return ok(r);
}

/** Creator-Antwort: nur mit Creator-Grant am Projekt (Capability-Beispiel). */
export function replyToReview(reviewId: string, projectId: string, body: string): Result<void> {
  const s = getDemoState();
  const isCreator =
    s.identity.role === "creator" &&
    s.identity.grants.some((g) => g.projectId === projectId);
  if (!isCreator) return err("forbidden", "Creator-Grant am Projekt erforderlich (Demo).");
  if (!body.trim()) return err("validation", "Antwort darf nicht leer sein.");
  const reply = { body: body.trim(), createdAt: new Date().toISOString().slice(0, 10) };
  const patched = (r: Review): Review => (r.id === reviewId ? { ...r, creatorReply: reply } : r);
  updateDemoState((s2) => ({
    ...s2,
    userReviews: s2.userReviews.map(patched),
  }));
  return ok(undefined);
}

export function postNote(input: { projectId: string; kind: NoteKind; body: string }): Result<CommunityNote> {
  const allowed = requireWriter();
  if (!allowed.ok) return allowed;
  if (input.body.trim().length < 10) return err("validation", "Note braucht wenigstens 10 Zeichen.");
  const note: CommunityNote = {
    id: `un-${Date.now().toString(36)}`,
    projectId: input.projectId,
    authorId: DEMO_USER_ID,
    createdAt: new Date().toISOString().slice(0, 10),
    kind: input.kind, body: input.body.trim(), status: "visible", helpful: 0,
  };
  updateDemoState((s) => ({ ...s, userNotes: [note, ...s.userNotes] }));
  return ok(note);
}

export function reportSubject(input: { kind: ReportKind; subjectId: string; subjectLabel: string; reason: ReportReason; detail?: string }): Result<void> {
  const report = {
    id: `urp-${Date.now().toString(36)}`,
    kind: input.kind, subjectId: input.subjectId, subjectLabel: input.subjectLabel,
    reason: input.reason, detail: input.detail, createdAt: new Date().toISOString().slice(0, 10),
    state: "open" as const, queue: input.reason === "security" ? ("high" as const) : ("normal" as const),
  };
  updateDemoState((s) => ({ ...s, reports: [report, ...s.reports] }));
  return ok(undefined);
}

export function follow(userId: string): void {
  updateDemoState((s) => ({
    ...s, follows: s.follows.includes(userId) ? s.follows.filter((f) => f !== userId) : [...s.follows, userId],
  }));
}

export function isFollowing(userId: string): boolean {
  return getDemoState().follows.includes(userId);
}
