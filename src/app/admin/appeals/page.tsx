"use client";
/** Admin: Appeals — Statement, Zustand, Stattgeben/Ablehnen (decideAppeal). */
import { useState } from "react";
import type { Appeal, AppealState } from "@/contracts/admin";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { useDemoState } from "@/services/store";
import { decideAppeal } from "@/services/admin";
import { Badge, Button, Card, EmptyState, type BadgeTone } from "@/ui/primitives";
import { ActionError, RoleHint } from "@/ui/domain/admin";

const APPEAL_STATE_LABEL: Record<AppealState, string> = { open: "offen", accepted: "stattgegeben", rejected: "abgelehnt" };
const APPEAL_STATE_TONE: Record<AppealState, BadgeTone> = { open: "warning", accepted: "success", rejected: "neutral" };
const SUBJECT_KIND_LABEL: Record<Appeal["subjectKind"], string> = {
  review: "Review", note: "Note", project: "Projekt", user: "Nutzer",
};

export default function AdminAppealsPage() {
  const { t } = useI18n();
  const state = useDemoState();
  const [error, setError] = useState<string | null>(null);

  const act = (appealId: string, decision: Exclude<AppealState, "open">) => {
    const res = decideAppeal(appealId, decision);
    setError(res.ok ? null : res.error.message);
  };

  return (
    <SectionShell area="admin" title={t("admin.appeals")}>
      <div className="space-y-gap-card">
        <RoleHint />
        <ActionError error={error} onDismiss={() => setError(null)} />

        {state.appeals.length === 0 ? (
          <EmptyState title="Keine Appeals vorhanden." />
        ) : (
          <ul className="space-y-row-md">
            {state.appeals.map((a) => (
              <Card as="li" key={a.id} className={a.state !== "open" ? "p-pad-sm opacity-80" : "p-pad-sm"}>
                <div className="flex flex-wrap items-center gap-2 text-fluid-2xs text-ink-muted">
                  <span className="font-mono">{a.id}</span>
                  <Badge tone="neutral">{SUBJECT_KIND_LABEL[a.subjectKind]}</Badge>
                  <Badge tone={APPEAL_STATE_TONE[a.state]}>{APPEAL_STATE_LABEL[a.state]}</Badge>
                  <span className="ml-auto">
                    eingereicht {a.createdAt}
                    {a.decidedAt ? ` · entschieden ${a.decidedAt}` : ""}
                  </span>
                </div>
                <p className="mt-row-sm text-fluid-sm font-semibold">{a.subjectLabel}</p>
                <p className="mt-1 max-w-prose text-fluid-sm text-ink-secondary">„{a.statement}“</p>
                {a.state === "open" && (
                  <div className="mt-row-md flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="primary" onClick={() => act(a.id, "accepted")}>
                      {t("admin.appeal.accept")}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => act(a.id, "rejected")}>
                      {t("admin.appeal.reject")}
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </ul>
        )}
      </div>
    </SectionShell>
  );
}
