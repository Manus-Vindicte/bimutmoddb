"use client";
/**
 * Community-Interaktionen (PT Wave 3.2): ReviewThread mit +1, ReviewModal
 * (Pflicht-Gründe anklickbar), Creator-Antwort, Notes, Meldung, Follow.
 */
import Link from "next/link";
import { useState } from "react";
import type { CommunityNote, Review, ReviewReason, NoteKind } from "@/contracts/review";
import { REVIEW_REASONS } from "@/contracts/review";
import type { ProjectDetail } from "@/contracts/project";
import { FIXTURE_USERS } from "@/fixtures/registry";
import { useI18n } from "@/i18n/I18nProvider";
import * as community from "@/services/community";
import { useDemoState } from "@/services/store";
import { Avatar } from "@/ui/media";
import { Badge, Button, Card, EmptyState, Field, Input, Select, Textarea, cx } from "@/ui/primitives";
import { Modal, ToggleChip } from "@/ui/interactive";
import { Flag, MessageSquarePlus, Plus } from "lucide-react";
import type { StringKey } from "@/i18n/de";

const REASON_LABELS: Record<ReviewReason, StringKey> = {
  works: "review.reason.works",
  quality: "review.reason.quality",
  performance: "review.reason.performance",
  docs: "review.reason.docs",
  support: "review.reason.support",
  fair_terms: "review.reason.fair_terms",
};

function userName(id: string) { return FIXTURE_USERS.find((u) => u.id === id)?.displayName ?? id; }
function userHue(id: string) { return FIXTURE_USERS.find((u) => u.id === id)?.avatarHue ?? 0; }
function userHandle(id: string) { return FIXTURE_USERS.find((u) => u.id === id)?.handle; }

/* ---------------- ReviewThread ---------------- */

export function ReviewThread({ project }: { project: ProjectDetail }) {
  const { t } = useI18n();
  const [modal, setModal] = useState(false);
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyErr, setReplyErr] = useState<string | null>(null);
  const [reportFor, setReportFor] = useState<Review | null>(null);

  const state = useDemoState();
  const isCreator = state.identity.role === "creator" && state.identity.grants.some((g) => g.projectId === project.id);
  const reviews = community.mergedReviewThread(project.reviewThread);

  return (
    <section aria-label={t("project.details.reviews")}>
      <div className="mb-row-lg flex items-center justify-between">
        <h2 className="text-fluid-lg font-semibold">{t("project.details.reviews")} ({reviews.length})</h2>
        <Button variant="primary" size="sm" onClick={() => setModal(true)}>
          <MessageSquarePlus className="size-4" aria-hidden /> {t("review.write")}
        </Button>
      </div>

      {reviews.length === 0 ? (
        <EmptyState title={t("review.empty")} />
      ) : (
        <ul className="space-y-row-lg">
          {reviews.map((r) => {
            const plusGiven = !!state.plusOnes[r.id];
            const canReply = isCreator && !r.creatorReply;
            return (
              <Card as="li" key={r.id} className="p-pad-sm">
                <div className="flex flex-wrap items-center gap-row-md">
                  <Avatar hue={userHue(r.authorId)} name={userName(r.authorId)} size={28} />
                  <div>
                    <Link href={userHandle(r.authorId) ? `/u/${userHandle(r.authorId)}` : "#"} className="text-fluid-sm font-medium hover:text-accent">{userName(r.authorId)}</Link>
                    <div className="text-fluid-2xs text-ink-muted">{r.createdAt} · {t("review.edits", { n: r.edits, r: r.revision })}</div>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    <Badge tone={r.rating >= 4 ? "success" : r.rating === 3 ? "warning" : "danger"}>{r.rating}/5</Badge>
                    {r.reasons.map((x) => <Badge key={x} tone="neutral">{t(REASON_LABELS[x])}</Badge>)}
                  </div>
                </div>

                {r.body && <p className="mt-row-md text-fluid-sm text-ink-secondary">{r.body}</p>}
                {r.creatorReply && (
                  <div className="mt-row-md rounded-md border border-border bg-surface-raised p-3">
                    <div className="text-fluid-2xs font-semibold uppercase text-ink-muted">{t("review.creatorReply")} · {r.creatorReply.createdAt}</div>
                    <p className="mt-1 text-fluid-sm text-ink-secondary">{r.creatorReply.body}</p>
                  </div>
                )}

                <div className="mt-row-md flex items-center gap-2">
                  <ToggleChip
                    label={`${t("review.plusOne")} · ${r.plusOnes}`}
                    active={plusGiven}
                    title={plusGiven ? t("review.plusOneGiven") : t("review.plusOne")}
                    onClick={() => community.togglePlusOne(r.id)}
                  />
                  {canReply && (
                    <Button size="sm" variant="ghost" onClick={() => { setReplyFor(replyFor === r.id ? null : r.id); setReplyErr(null); }}>
                      {t("review.replyAsCreator")}
                    </Button>
                  )}
                  <Button size="sm" variant="quiet" onClick={() => setReportFor(r)}>
                    <Flag className="size-3.5" aria-hidden /> {t("review.report")}
                  </Button>
                </div>

                {replyFor === r.id && (
                  <div className="mt-row-md space-y-2">
                    <Textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={t("review.replyBody")} aria-label={t("review.replyBody")} />
                    {replyErr && <p className="text-fluid-xs text-danger">{replyErr}</p>}
                    <div className="flex gap-2">
                      <Button size="sm" variant="primary" onClick={() => {
                        const res = community.replyToReview(r.id, project.id, replyText);
                        if (!res.ok) setReplyErr(res.error.message);
                        else { setReplyFor(null); setReplyText(""); }
                      }}>{t("review.submit")}</Button>
                      <Button size="sm" variant="ghost" onClick={() => setReplyFor(null)}>{t("common.cancel")}</Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </ul>
      )}

      <ReviewModal open={modal} onClose={() => setModal(false)} projectId={project.id} />
      <ReportModal open={!!reportFor} onClose={() => setReportFor(null)} subject={{ kind: "review", subjectId: reportFor?.id ?? "", subjectLabel: `Review von ${reportFor ? userName(reportFor.authorId) : ""}` }} />
    </section>
  );
}

/* ---------------- ReviewModal ---------------- */

export function ReviewModal({ open, onClose, projectId }: { open: boolean; onClose: () => void; projectId: string }) {
  const { t } = useI18n();
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [reasons, setReasons] = useState<ReviewReason[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const res = community.submitReview({ projectId, rating, reasons, body });
    if (!res.ok) { setError(res.error.message); return; }
    setError(null); setReasons([]); setBody(""); onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={t("review.write")}>
      <div className="space-y-row-lg">
        <Field label={t("review.rating")} required group>
          <div className="flex gap-1" role="group" aria-label={t("review.rating")}>
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                aria-pressed={rating === n}
                className={cx("size-9 rounded-md border text-fluid-sm font-semibold", rating === n ? "border-transparent bg-accent text-accent-ink" : "border-border-strong hover:bg-surface-raised")}
              >
                {n}
              </button>
            ))}
          </div>
        </Field>

        <Field label={t("review.reasons")} hint={t("review.reasons.hint")} required group>
          <div className="flex flex-wrap gap-1.5">
            {REVIEW_REASONS.map((r) => (
              <ToggleChip key={r} label={t(REASON_LABELS[r])} active={reasons.includes(r)} onClick={() => setReasons((prev) => prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r])} />
            ))}
          </div>
        </Field>

        <Field label={t("review.body")}>
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} aria-label={t("review.body")} />
        </Field>

        {error && <p className="text-fluid-sm text-danger" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t("common.cancel")}</Button>
          <Button variant="primary" onClick={submit}>{t("review.submit")}</Button>
        </div>
      </div>
    </Modal>
  );
}

/* ---------------- Notes ---------------- */

const NOTE_KIND_LABEL: Record<NoteKind, string> = {
  correction: "Korrektur", compatibility: "Kompatibilität", heads_up: "Hinweis",
};

export function NotesSection({ project }: { project: ProjectDetail }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<NoteKind>("heads_up");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const state = useDemoState();
  const notes = community.mergedNotes(project.notes);

  return (
    <section aria-label="Community-Notes" className="mt-gap-page">
      <div className="mb-row-lg flex items-center justify-between">
        <h3 className="text-fluid-lg font-semibold">{t("note.write")}s ({notes.length})</h3>
        <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
          <Plus className="size-4" aria-hidden /> {t("note.write")}
        </Button>
      </div>

      {notes.length === 0 ? (
        <EmptyState title={t("notes.empty")} />
      ) : (
        <ul className="space-y-row-md">
          {notes.map((n) => (
            <Card as="li" key={n.id} className="p-pad-sm">
              <div className="flex flex-wrap items-center gap-2 text-fluid-2xs text-ink-muted">
                <Avatar hue={userHue(n.authorId)} name={userName(n.authorId)} size={20} />
                <Link href={userHandle(n.authorId) ? `/u/${userHandle(n.authorId)}` : "#"} className="font-medium text-ink-secondary hover:text-accent">{userName(n.authorId)}</Link>
                <span>· {n.createdAt}</span>
                <Badge tone={n.kind === "correction" ? "info" : n.kind === "compatibility" ? "accent" : "warning"}>{NOTE_KIND_LABEL[n.kind]}</Badge>
                <Badge tone={n.status === "visible" ? "neutral" : n.status === "flagged" ? "warning" : "neutral"}>
                  {n.status === "visible" ? t("note.status.visible") : n.status === "flagged" ? t("note.status.flagged") : t("note.status.withdrawn")}
                </Badge>
                <ToggleChip
                  label={`${t("note.helpful")} · ${n.helpful}`}
                  active={!!state.helpfulNotes[n.id]}
                  onClick={() => community.toggleNoteHelpful(n.id)}
                />
              </div>
              {n.status !== "withdrawn" ? (
                <p className={cx("mt-2 text-fluid-sm text-ink-secondary", n.status === "flagged" && "opacity-70")}>{n.body}</p>
              ) : (
                <p className="mt-2 text-fluid-sm italic text-ink-muted">{t("note.status.withdrawn")} — Inhalt ausgeblendet (Demo-Zustand).</p>
              )}
            </Card>
          ))}
        </ul>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={t("note.write")}>
        <div className="space-y-row-lg">
          <Field label={t("note.kind")} required>
            <Select value={kind} onChange={(e) => setKind(e.target.value as NoteKind)}>
              <option value="heads_up">{NOTE_KIND_LABEL.heads_up}</option>
              <option value="correction">{NOTE_KIND_LABEL.correction}</option>
              <option value="compatibility">{NOTE_KIND_LABEL.compatibility}</option>
            </Select>
          </Field>
          <Field label={t("review.body")}>
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} />
          </Field>
          {error && <p className="text-fluid-sm text-danger" role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button variant="primary" onClick={() => {
              const res = community.postNote({ projectId: project.id, kind, body });
              if (!res.ok) setError(res.error.message);
              else { setError(null); setBody(""); setOpen(false); }
            }}>{t("review.submit")}</Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}

/* ---------------- Meldung ---------------- */

const REPORT_REASONS = ["spam", "offensive", "wrong_category", "stolen_work", "security", "other"] as const;
const REPORT_LABEL: Record<string, string> = {
  spam: "Werbung/Spam", offensive: "Anstößig", wrong_category: "Falsche Kategorie",
  stolen_work: "Geklauter Inhalt", security: "Sicherheitsrelevant", other: "Anderes",
};

export function ReportModal({ open, onClose, subject }: { open: boolean; onClose: () => void; subject: { kind: "review" | "note" | "project" | "user"; subjectId: string; subjectLabel: string } }) {
  const { t } = useI18n();
  const [reason, setReason] = useState<string>("other");
  const [detail, setDetail] = useState("");
  const [done, setDone] = useState(false);

  return (
    <Modal open={open} onClose={onClose} title={`${t("review.report")}: ${subject.subjectLabel}`}>
      {done ? (
        <p className="text-fluid-sm text-success">{t("report.thanks")}</p>
      ) : (
        <div className="space-y-row-lg">
          <Field label={t("report.reason")} required>
            <Select value={reason} onChange={(e) => setReason(e.target.value)}>
              {REPORT_REASONS.map((r) => <option key={r} value={r}>{REPORT_LABEL[r]}</option>)}
            </Select>
          </Field>
          <Field label={t("report.detail")}>
            <Input value={detail} onChange={(e) => setDetail(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>{t("common.cancel")}</Button>
            <Button variant="primary" onClick={() => {
              community.reportSubject({ kind: subject.kind, subjectId: subject.subjectId, subjectLabel: subject.subjectLabel, reason: reason as never, detail });
              setDone(true);
              window.setTimeout(() => { setDone(false); onClose(); }, 900);
            }}>{t("report.submit")}</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ---------------- Follow ---------------- */

export function FollowButton({ userId, handle }: { userId: string; handle: string }) {
  const { t } = useI18n();
  const state = useDemoState();
  const active = state.follows.includes(userId) || state.follows.includes(handle);
  return (
    <ToggleChip label={active ? t("unfollow") : t("follow")} active={active} onClick={() => community.follow(userId)} />
  );
}
