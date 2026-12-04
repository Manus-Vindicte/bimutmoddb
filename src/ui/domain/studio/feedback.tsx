"use client";
/**
 * Feedback: Reviews auf Creator-Projekte (m1/m9/m4) kompakt, mit Demo-Antwort.
 * Antwort versucht community.replyToReview — ohne Creator-Grant erscheint der
 * Capability-Fehler inline („Creator-Grant erforderlich"); als Creator-Login
 * (u1, Demo-Creator) funktioniert die Antwort im lokalen Zustand.
 */
import Link from "next/link";
import { useState } from "react";
import type { Review, ReviewReason } from "@/contracts/review";
import { REVIEW_REASONS } from "@/contracts/review";
import type { ProjectDetail } from "@/contracts/project";
import { getProjectDetail } from "@/services/catalog";
import * as community from "@/services/community";
import { useDemoState } from "@/services/store";
import { useI18n } from "@/i18n/I18nProvider";
import { FIXTURE_USERS } from "@/fixtures/registry";
import { Avatar } from "@/ui/media";
import { Badge, Button, Card, SectionHeading, Textarea } from "@/ui/primitives";

const PROJECT_SLUGS: { slug: string; kind: "mod" }[] = [
  { slug: "grubenlampe-plus", kind: "mod" },      // m1
  { slug: "ruinen-relikte", kind: "mod" },        // m9
  { slug: "erzvielfalt-tiefenadern", kind: "mod" }, // m4
];

const REASON_LABEL: Record<ReviewReason, string> = {
  works: "Funktioniert", quality: "Qualität", performance: "Performance",
  docs: "Dokumentation", support: "Support", fair_terms: "Faire Konditionen",
};

function user(id: string) {
  return FIXTURE_USERS.find((u) => u.id === id);
}

export function FeedbackView() {
  const { t } = useI18n();
  const state = useDemoState();
  const isCreator = state.identity.role === "creator";

  const projects = PROJECT_SLUGS
    .map(({ slug, kind }) => getProjectDetail(slug, kind))
    .filter((r): r is { ok: true; data: ProjectDetail } => r.ok)
    .map((r) => r.data);

  return (
    <div className="space-y-gap-card">
      <SectionHeading
        title={t("studio.feedback")}
        sub="Reviews auf Projekte des Creators. Antworten sind nur mit Creator-Grant am Projekt möglich (Demo)."
      />

      {!isCreator && (
        <Card className="p-pad-sm text-fluid-sm text-ink-secondary">
          Hinweis: aktuelle Demo-Identität ist <strong>{state.identity.bismutIdentity?.displayName ?? "Besucherin"}</strong>.
          Als Creator anmelden (Demo-Login &quot;Creator&quot;, u1 Steinmetzin), damit Antworten wirken - andernfalls erscheint der Grant-Fehler.
        </Card>
      )}

      {projects.map((p) => (
        <ProjectFeedback key={p.id} project={p} />
      ))}
    </div>
  );
}

function ProjectFeedback({ project }: { project: ProjectDetail }) {
  const { t } = useI18n();
  const reviews = community.mergedReviewThread(project.reviewThread);

  return (
    <Card className="p-pad-md">
      <div className="mb-row-lg flex flex-wrap items-center gap-row-md">
        <h3 className="text-fluid-base font-semibold">{project.name}</h3>
        <Badge tone="neutral">{reviews.length} Review(s)</Badge>
        <Link href={`/mods/${project.slug}`} className="ml-auto text-fluid-xs text-accent underline-offset-2 hover:underline">Projekt ansehen →</Link>
      </div>

      {reviews.length === 0 ? (
        <p className="text-fluid-sm text-ink-secondary">{t("review.empty")}</p>
      ) : (
        <ul className="space-y-row-md">
          {reviews.map((r) => <ReviewRow key={r.id} review={r} projectId={project.id} />)}
        </ul>
      )}
    </Card>
  );
}

function ReviewRow({ review, projectId }: { review: Review; projectId: string }) {
  const { t } = useI18n();
  const [replyOpen, setReplyOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const author = user(review.authorId);

  const onReply = () => {
    setError(null);
    const res = community.replyToReview(review.id, projectId, text);
    if (!res.ok) {
      // Erwartet ohne Creator-Grant: forbidden → inline sichtbar, kein Crash.
      setError(res.error.code === "forbidden" ? `${res.error.message} — Creator-Grant erforderlich.` : res.error.message);
      return;
    }
    setText("");
    setReplyOpen(false);
  };

  return (
    <li className="rounded-md border border-border bg-surface-raised px-pad-sm py-row-md">
      <div className="flex flex-wrap items-center gap-row-md">
        <Avatar hue={author?.avatarHue ?? 0} name={author?.displayName ?? review.authorId} size={24} />
        <span className="text-fluid-sm font-medium">{author?.displayName ?? review.authorId}</span>
        <Badge tone={review.rating >= 4 ? "success" : review.rating === 3 ? "warning" : "danger"}>{review.rating}/5</Badge>
        {review.reasons.map((x) => <Badge key={x} tone="neutral">{REASON_LABEL[x]}</Badge>)}
        <span className="ml-auto text-fluid-2xs text-ink-muted">{review.createdAt} · {review.plusOnes} × +1</span>
      </div>
      {review.body && <p className="mt-row-sm text-fluid-sm text-ink-secondary">{review.body}</p>}

      {review.creatorReply && (
        <div className="mt-row-sm rounded-md border border-border bg-surface p-3">
          <div className="text-fluid-2xs font-semibold uppercase text-ink-muted">{t("review.creatorReply")} · {review.creatorReply.createdAt}</div>
          <p className="mt-1 text-fluid-sm text-ink-secondary">{review.creatorReply.body}</p>
        </div>
      )}

      {!review.creatorReply && !replyOpen && (
        <div className="mt-row-sm flex flex-wrap items-center gap-row-md">
          <Button size="sm" variant="ghost" onClick={() => { setReplyOpen(true); setError(null); }}>
            Antworten (Demo)
          </Button>
          <span className="text-fluid-2xs text-ink-muted">{t("studio.feedback.creatorReply")}</span>
        </div>
      )}

      {replyOpen && (
        <div className="mt-row-sm space-y-2">
          <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={t("review.replyBody")} aria-label={t("review.replyBody")} />
          {error && <p className="text-fluid-sm text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="primary" onClick={onReply}>Antwort senden (Demo)</Button>
            <Button size="sm" variant="ghost" onClick={() => { setReplyOpen(false); setError(null); }}>{t("common.cancel")}</Button>
          </div>
        </div>
      )}
    </li>
  );
}
