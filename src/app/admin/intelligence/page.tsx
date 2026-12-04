"use client";
/** Admin: Intelligence — Analyseplan L0–L5, Budget, Jobs einreihen/abschließen, Cache-Hinweis. */
import { useState } from "react";
import { FIXTURE_ANALYSIS_PLAN, FIXTURE_PROJECTS } from "@/fixtures/registry";
import type { JobLevel } from "@/contracts/admin";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { useDemoState } from "@/services/store";
import { finishJob, queueJob } from "@/services/admin";
import { Badge, Button, Card, EmptyState, Field, ProgressBar, Select, cx } from "@/ui/primitives";
import { ActionError, JobStateBadge, LevelChip, RoleHint } from "@/ui/domain/admin";

const LEVELS: JobLevel[] = [0, 1, 2, 3, 4, 5];

export default function AdminIntelligencePage() {
  const { t } = useI18n();
  const state = useDemoState();
  const [target, setTarget] = useState(FIXTURE_PROJECTS[0]?.name ?? "");
  const [level, setLevel] = useState<JobLevel>(1);
  const [error, setError] = useState<string | null>(null);

  const budget = state.intelBudget;
  const budgetPct = budget.total > 0 ? (budget.remaining / budget.total) * 100 : 0;
  const budgetBlocked = budget.remaining <= 0;

  const enqueue = () => {
    const project = FIXTURE_PROJECTS.find((p) => p.name === target);
    const res = queueJob(target, project?.id, level);
    setError(res.ok ? null : res.error.message);
  };

  const complete = (jobId: string, outcome: "done" | "failed") => {
    const res = finishJob(jobId, outcome);
    setError(res.ok ? null : res.error.message);
  };

  return (
    <SectionShell area="admin" title={t("admin.intelligence")}>
      <div className="space-y-gap-card">
        <RoleHint />
        <ActionError error={error} onDismiss={() => setError(null)} />

        {/* Budget */}
        <Card className="p-pad-md">
          <div className="flex flex-wrap items-center justify-between gap-row-md">
            <h2 className="text-fluid-lg font-semibold">{t("admin.intelligence.budget")}</h2>
            {budgetBlocked && <Badge tone="danger">{t("admin.intelligence.budget.blocked")}</Badge>}
          </div>
          <p className="mt-row-sm text-fluid-sm text-ink-secondary">
            {budget.remaining} / {budget.total} Punkte übrig (Quartal, Demo). Level 0–5 kosten 0/1/2/4/8/12 Punkte.
          </p>
          <div className="mt-row-md">
            <ProgressBar value={budgetPct} label={t("admin.intelligence.budget")} />
          </div>
        </Card>

        {/* Analyseplan */}
        <Card className="overflow-x-auto p-pad-md">
          <h2 className="mb-row-lg text-fluid-lg font-semibold">{t("admin.intelligence.plan")}</h2>
          <table className="w-full min-w-[640px] border-collapse text-left text-fluid-sm">
            <thead>
              <tr className="border-b border-border text-fluid-2xs uppercase tracking-wide text-ink-muted">
                <th scope="col" className="py-2 pr-4">Stufe</th>
                <th scope="col" className="py-2 pr-4">Beschreibung</th>
                <th scope="col" className="py-2 pr-4">Typische Kosten</th>
                <th scope="col" className="py-2">Zustand</th>
              </tr>
            </thead>
            <tbody>
              {FIXTURE_ANALYSIS_PLAN.map((p) => (
                <tr key={p.level} className="border-b border-border last:border-b-0">
                  <td className="py-2 pr-4 font-semibold whitespace-nowrap">{p.label}</td>
                  <td className="py-2 pr-4 text-ink-secondary">{p.description}</td>
                  <td className="py-2 pr-4 whitespace-nowrap text-ink-secondary">{p.typicalCost}</td>
                  <td className="py-2">
                    <PlanStateBadge state={p.state} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {/* Job einreihen */}
        <Card className="p-pad-md">
          <h2 className="mb-row-lg text-fluid-lg font-semibold">{t("admin.intelligence.queue")}</h2>
          <div className="grid gap-row-md sm:grid-cols-[2fr_1fr_auto] sm:items-end">
            <Field label="Ziel (Projekt)">
              <Select value={target} onChange={(e) => setTarget(e.target.value)}>
                {FIXTURE_PROJECTS.map((p) => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Level">
              <Select value={level} onChange={(e) => setLevel(Number(e.target.value) as JobLevel)}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>L{l}</option>
                ))}
              </Select>
            </Field>
            <Button variant="primary" onClick={enqueue}>{t("admin.intelligence.queue")}</Button>
          </div>
        </Card>

        {/* Jobs */}
        <div>
          <h2 className="mb-row-lg text-fluid-lg font-semibold">{t("admin.intelligence")} — Jobs ({state.jobs.length})</h2>
          {state.jobs.length === 0 ? (
            <EmptyState title="Keine Analyse-Jobs vorhanden." />
          ) : (
            <ul className="space-y-row-md">
              {state.jobs.map((j) => (
                <Card as="li" key={j.id} className={cx("p-pad-sm", j.state === "cache_hit" && "border-accent bg-accent-soft")}>
                  <div className="flex flex-wrap items-center gap-2 text-fluid-2xs text-ink-muted">
                    <span className="font-mono">{j.id}</span>
                    <LevelChip level={j.level} />
                    <JobStateBadge state={j.state} />
                    <span>· {j.target}</span>
                    <span className="ml-auto">{j.createdAt}</span>
                  </div>
                  {j.resultSummary && <p className="mt-row-sm text-fluid-sm text-ink-secondary">{j.resultSummary}</p>}
                  {j.costNote && <p className="text-fluid-2xs text-ink-muted">{j.costNote}</p>}
                  {j.state === "running" && (
                    <div className="mt-row-md flex flex-wrap items-center gap-2">
                      <Button size="sm" variant="primary" onClick={() => complete(j.id, "done")}>
                        {t("admin.intelligence.finish")}: fertig
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => complete(j.id, "failed")}>
                        {t("admin.intelligence.finish")}: fehlgeschlagen
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </ul>
          )}
          <p className="mt-row-md text-fluid-2xs text-ink-muted">
            Cache: Derselbe Auftrag (Projekt + Level, bereits „fertig“) liefert einen Cache-Treffer — Budget unverändert (Demo).
          </p>
        </div>
      </div>
    </SectionShell>
  );
}

function PlanStateBadge({ state }: { state: "available" | "blocked" | "not_assessed" }) {
  const { t } = useI18n();
  if (state === "available") return <Badge tone="success">verfügbar</Badge>;
  if (state === "blocked") return <Badge tone="danger">{t("admin.intelligence.budget.blocked")}</Badge>;
  return <Badge tone="neutral">{t("admin.intelligence.state.not_assessed")}</Badge>;
}
