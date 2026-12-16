"use client";
/** Admin: Security Cases — Schweregrad, Zustandswechsel, Evidence-Verweise. */
import Link from "next/link";
import { useState } from "react";
import type { SecurityState } from "@/contracts/admin";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { useDemoState } from "@/services/store";
import { setSecurityCaseState } from "@/services/admin";
import { Card, EmptyState } from "@/ui/primitives";
import { ActionError, CaseStateBadge, RoleHint, SeverityBadge, CASE_STATE_LABEL } from "@/ui/domain/admin";

const ALL_STATES: SecurityState[] = ["triage", "investigating", "mitigated", "closed"];

export default function AdminSecurityPage() {
  const { t } = useI18n();
  const state = useDemoState();
  const [error, setError] = useState<string | null>(null);

  const act = (caseId: string, next: SecurityState) => {
    const res = setSecurityCaseState(caseId, next);
    setError(res.ok ? null : res.error.message);
  };

  return (
    <SectionShell area="admin" title={t("admin.security")}>
      <div className="space-y-gap-card">
        <RoleHint />
        <ActionError error={error} onDismiss={() => setError(null)} />

        {state.securityCases.length === 0 ? (
          <EmptyState title="Keine Security Cases vorhanden." />
        ) : (
          <ul className="space-y-row-md">
            {state.securityCases.map((c) => (
              <Card as="li" key={c.id} className="p-pad-sm">
                <div className="flex flex-wrap items-center gap-2 text-fluid-2xs text-ink-muted">
                  <span className="font-mono">{c.id}</span>
                  <SeverityBadge severity={c.severity} />
                  <CaseStateBadge state={c.state} />
                  <span className="ml-auto">{c.createdAt}</span>
                </div>
                <p className="mt-row-sm text-fluid-sm font-semibold">{c.title}</p>
                <p className="mt-1 max-w-prose text-fluid-sm text-ink-secondary">{c.note}</p>
                {c.evidenceIds.length > 0 && (
                  <p className="mt-row-sm text-fluid-sm text-ink-secondary">
                    {"Evidence: "}
                    {c.evidenceIds.map((id, i) => (
                      <span key={id}>
                        {i > 0 && ", "}
                        <Link href={`/evidence/${id}`} className="font-medium text-accent underline underline-offset-2 hover:no-underline">
                          {id}
                        </Link>
                      </span>
                    ))}
                  </p>
                )}
                <div className="mt-row-md flex flex-wrap items-center gap-2" role="group" aria-label={`Zustand für ${c.id}`}>
                  {ALL_STATES.filter((s) => s !== c.state).map((s) => (
                    <CaseTransitionButton key={s} label={t(CASE_STATE_LABEL[s])} onClick={() => act(c.id, s)} />
                  ))}
                </div>
              </Card>
            ))}
          </ul>
        )}
      </div>
    </SectionShell>
  );
}

function CaseTransitionButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center rounded-md border border-border-strong bg-surface px-2.5 py-1 text-fluid-xs font-medium text-ink hover:bg-surface-raised"
    >
      → {label}
    </button>
  );
}
