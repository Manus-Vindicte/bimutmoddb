"use client";
/**
 * Admin/Intelligence-Domain-Komponenten: Rollen-Hinweis, Inline-Fehler,
 * Status-/Schweregrad-/Queue-Badges sowie das Meldungs-Board (Reports + Queue).
 * Aktionen laufen über services/admin (Moderator-Rolle = Capability-Demo).
 */
import Link from "next/link";
import { useState } from "react";
import type { SecuritySeverity, SecurityState } from "@/contracts/admin";
import type { JobLevel, JobState, SourceRecord, TaxonomyEntry } from "@/contracts/admin";
import type { ReportItem } from "@/contracts/review";
import { useI18n } from "@/i18n/I18nProvider";
import type { StringKey } from "@/i18n/de";
import { useDemoState } from "@/services/store";
import { resolveReport } from "@/services/admin";
import { Badge, Button, Card, EmptyState, type BadgeTone, cx } from "@/ui/primitives";

/* ---------------- Rollen-Hinweis (prominent) ---------------- */

export function RoleHint() {
  const { t } = useI18n();
  return (
    <Card className="flex flex-wrap items-center gap-row-md border-[var(--warning)] bg-[var(--warning-soft)] p-pad-sm">
      <Badge tone="warning">Demo-Rolle</Badge>
      <p className="max-w-prose text-fluid-sm text-ink-secondary">{t("admin.roleHint")}</p>
      <Link href="/login" className="ml-auto text-fluid-sm font-semibold text-[var(--warning)] underline underline-offset-2 hover:no-underline">
        Zum Demo-Login
      </Link>
    </Card>
  );
}

/* ---------------- Inline-Fehler ---------------- */

export function ActionError({ error, onDismiss }: { error: string | null; onDismiss?: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex items-start justify-between gap-row-md rounded-md border border-[var(--danger-soft)] bg-[var(--danger-soft)] px-pad-sm py-row-md">
      <p className="text-fluid-sm text-danger">{error}</p>
      {onDismiss && (
        <Button variant="ghost" size="sm" onClick={onDismiss} aria-label="Fehler ausblenden">×</Button>
      )}
    </div>
  );
}

/* ---------------- Badges ---------------- */

const QUEUE_KEY: Record<ReportItem["queue"], StringKey> = {
  low: "admin.queue.low", normal: "admin.queue.normal", high: "admin.queue.high",
};
const QUEUE_TONE: Record<ReportItem["queue"], BadgeTone> = { low: "neutral", normal: "info", high: "warning" };

export function QueueBadge({ queue }: { queue: ReportItem["queue"] }) {
  const { t } = useI18n();
  return <Badge tone={QUEUE_TONE[queue]}>{t(QUEUE_KEY[queue])}</Badge>;
}

export const REPORT_STATE_LABEL: Record<ReportItem["state"], string> = {
  open: "offen", resolved: "abgeschlossen", escalated: "eskaliert",
};
export const REPORT_STATE_TONE: Record<ReportItem["state"], BadgeTone> = {
  open: "warning", resolved: "success", escalated: "danger",
};

export function ReportStateBadge({ state }: { state: ReportItem["state"] }) {
  return <Badge tone={REPORT_STATE_TONE[state]}>{REPORT_STATE_LABEL[state]}</Badge>;
}

export const REPORT_KIND_LABEL: Record<ReportItem["kind"], string> = {
  review: "Review", note: "Note", project: "Projekt", user: "Nutzer",
};

export const REPORT_REASON_LABEL: Record<ReportItem["reason"], string> = {
  spam: "Werbung/Spam", offensive: "Anstößig", wrong_category: "Falsche Kategorie",
  stolen_work: "Geklauter Inhalt", security: "Sicherheitsrelevant", other: "Anderes",
};

export const JOB_STATE_KEY: Record<JobState, StringKey> = {
  queued: "admin.intelligence.state.queued",
  running: "admin.intelligence.state.running",
  done: "admin.intelligence.state.done",
  failed: "admin.intelligence.state.failed",
  budget_blocked: "admin.intelligence.state.budget_blocked",
  not_assessed: "admin.intelligence.state.not_assessed",
  cache_hit: "admin.intelligence.state.cache_hit",
};
const JOB_STATE_TONE: Record<JobState, BadgeTone> = {
  queued: "neutral", running: "info", done: "success", failed: "danger",
  budget_blocked: "danger", not_assessed: "neutral", cache_hit: "accent",
};

export function JobStateBadge({ state }: { state: JobState }) {
  const { t } = useI18n();
  return <Badge tone={JOB_STATE_TONE[state]}>{t(JOB_STATE_KEY[state])}</Badge>;
}

export function LevelChip({ level }: { level: JobLevel }) {
  return <Badge tone="ore" title={`Analyselevel ${level}`}>L{level}</Badge>;
}

const SEVERITY_KEY: Record<SecuritySeverity, StringKey> = {
  low: "admin.severity.low", medium: "admin.severity.medium",
  high: "admin.severity.high", critical: "admin.severity.critical",
};
const SEVERITY_TONE: Record<SecuritySeverity, BadgeTone> = {
  low: "neutral", medium: "info", high: "warning", critical: "danger",
};

export function SeverityBadge({ severity }: { severity: SecuritySeverity }) {
  const { t } = useI18n();
  return <Badge tone={SEVERITY_TONE[severity]}>{t(SEVERITY_KEY[severity])}</Badge>;
}

const CASE_STATE_KEY: Record<SecurityState, StringKey> = {
  triage: "admin.case.triage", investigating: "admin.case.investigating",
  mitigated: "admin.case.mitigated", closed: "admin.case.closed",
};
const CASE_STATE_TONE: Record<SecurityState, BadgeTone> = {
  triage: "neutral", investigating: "info", mitigated: "success", closed: "neutral",
};

export function CaseStateBadge({ state }: { state: SecurityState }) {
  const { t } = useI18n();
  return <Badge tone={CASE_STATE_TONE[state]}>{t(CASE_STATE_KEY[state])}</Badge>;
}

export const CASE_STATE_LABEL = CASE_STATE_KEY;

const TRUST_KEY: Record<SourceRecord["trust"], StringKey> = {
  verified: "admin.source.verified", unverified: "admin.source.unverified", quarantined: "admin.source.quarantined",
};
const TRUST_TONE: Record<SourceRecord["trust"], BadgeTone> = {
  verified: "success", unverified: "warning", quarantined: "danger",
};

export function TrustBadge({ trust }: { trust: SourceRecord["trust"] }) {
  const { t } = useI18n();
  return <Badge tone={TRUST_TONE[trust]}>{t(TRUST_KEY[trust])}</Badge>;
}

export function TaxonomyKindBadge({ kind }: { kind: TaxonomyEntry["kind"] }) {
  return <Badge tone={kind === "category" ? "accent" : "neutral"}>{kind === "category" ? "Kategorie" : "Tag"}</Badge>;
}

export function TaxonomyStateBadge({ state }: { state: TaxonomyEntry["state"] }) {
  return <Badge tone={state === "active" ? "success" : "neutral"}>{state === "active" ? "aktiv" : "veraltet"}</Badge>;
}

/* ---------------- Meldungs-Board (Reports + Moderations-Queue) ---------------- */

const QUEUE_RANK: Record<ReportItem["queue"], number> = { high: 0, normal: 1, low: 2 };

export function ReportsBoard({ queueOnly = false }: { queueOnly?: boolean }) {
  const { t } = useI18n();
  const state = useDemoState();
  const [error, setError] = useState<string | null>(null);

  const effectiveState = (r: ReportItem): ReportItem["state"] =>
    state.reportOverrides[r.id]?.state ?? r.state;

  const all = state.reports;
  const visible = queueOnly
    ? all
        .filter((r) => effectiveState(r) === "open")
        .sort((a, b) => QUEUE_RANK[a.queue] - QUEUE_RANK[b.queue])
    : all;

  const act = (reportId: string, decision: "resolved" | "escalated") => {
    const res = resolveReport(reportId, decision);
    setError(res.ok ? null : res.error.message);
  };

  if (visible.length === 0) {
    return (
      <div className="space-y-row-lg">
        <ActionError error={error} onDismiss={() => setError(null)} />
        <EmptyState title="Keine Meldungen in dieser Sicht." hint={queueOnly ? "Offene Meldungen erscheinen hier in Queue-Priorität." : "Demo-Datensatz ohne Meldungen."} />
      </div>
    );
  }

  return (
    <div className="space-y-row-lg">
      <ActionError error={error} onDismiss={() => setError(null)} />
      <ul className="space-y-row-md">
        {visible.map((r) => {
          const st = effectiveState(r);
          return (
            <Card as="li" key={r.id} className={cx("p-pad-sm", st !== "open" && "opacity-80")}>
              <div className="flex flex-wrap items-center gap-2 text-fluid-2xs text-ink-muted">
                <span className="font-mono">{r.id}</span>
                <Badge tone="neutral">{REPORT_KIND_LABEL[r.kind]}</Badge>
                <QueueBadge queue={state.reportOverrides[r.id]?.queue ?? r.queue} />
                <ReportStateBadge state={st} />
                <span className="ml-auto">{r.createdAt}</span>
              </div>
              <p className="mt-row-sm text-fluid-sm font-semibold">{r.subjectLabel}</p>
              <p className="text-fluid-sm text-ink-secondary">
                Grund: {REPORT_REASON_LABEL[r.reason]}
                {r.detail ? ` · ${r.detail}` : ""}
              </p>
              <div className="mt-row-md flex flex-wrap items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => act(r.id, "resolved")}>
                  {t("admin.action.resolve")}
                </Button>
                <Button size="sm" variant="danger" onClick={() => act(r.id, "escalated")}>
                  {t("admin.action.escalate")}
                </Button>
              </div>
            </Card>
          );
        })}
      </ul>
    </div>
  );
}
