"use client";
/** Admin-Übersicht: Kennzahlen, Budget-Rest, Rollen-Hinweis und Einstiege. */
import Link from "next/link";
import { useI18n } from "@/i18n/I18nProvider";
import type { StringKey } from "@/i18n/de";
import { useDemoState } from "@/services/store";
import { SectionShell } from "@/ui/shell/shells";
import { Badge, Card, ProgressBar, StatBlock, cx } from "@/ui/primitives";
import { FluidReveal, SpotlightBox } from "@/ui/motion";
import { RoleHint } from "@/ui/domain/admin";
import { ArrowUpRight } from "lucide-react";

const LINKS: { href: string; key: StringKey; hint: string }[] = [
  { href: "/admin/reports", key: "admin.reports", hint: "Alle Meldungen mit Abschließen/Eskalieren." },
  { href: "/admin/moderation", key: "admin.moderation", hint: "Offene Meldungen in Queue-Priorität." },
  { href: "/admin/notes", key: "admin.notes", hint: "Notes aller Projekte prüfen und moderieren." },
  { href: "/admin/appeals", key: "admin.appeals", hint: "Appeals stattgeben oder ablehnen." },
  { href: "/admin/security", key: "admin.security", hint: "Security Cases mit Evidence-Verweisen." },
  { href: "/admin/intelligence", key: "admin.intelligence", hint: "Analyseplan L0–L5, Jobs, Budget, Cache." },
  { href: "/admin/sources", key: "admin.sources", hint: "Quellen-Vertrauen verwalten." },
  { href: "/admin/taxonomy", key: "admin.taxonomy", hint: "Kategorien und Tags pflegen." },
];

export default function AdminOverviewPage() {
  const { t } = useI18n();
  const state = useDemoState();

  const reportState = (id: string) => state.reportOverrides[id]?.state ?? state.reports.find((r) => r.id === id)?.state;
  const openReports = state.reports.filter((r) => reportState(r.id) === "open").length;
  const openAppeals = state.appeals.filter((a) => a.state === "open").length;
  const investigating = state.securityCases.filter((c) => c.state === "investigating").length;
  const runningJobs = state.jobs.filter((j) => j.state === "running").length;
  const budget = state.intelBudget;
  const budgetPct = budget.total > 0 ? (budget.remaining / budget.total) * 100 : 0;
  const budgetBlocked = budget.remaining <= 0;
  const isModerator = state.identity.role === "moderator";

  return (
    <SectionShell area="admin" title={t("admin.title")}>
      <FluidReveal immediate className="space-y-gap-card">
        <RoleHint />

        <div className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-4">
          <StatBlock label={t("admin.reports")} value={openReports} hint="offene Meldungen" tone={openReports > 0 ? "warning" : undefined} />
          <StatBlock label={t("admin.appeals")} value={openAppeals} hint="offene Appeals" tone={openAppeals > 0 ? "warning" : undefined} />
          <StatBlock label={t("admin.security")} value={investigating} hint="in Untersuchung" tone={investigating > 0 ? "info" : undefined} />
          <StatBlock label={t("admin.intelligence")} value={runningJobs} hint="Jobs laufen" tone={runningJobs > 0 ? "accent" : undefined} />
        </div>

        <Card className="p-pad-md">
          <div className="flex flex-wrap items-center justify-between gap-row-md">
            <h2 className="text-fluid-lg font-semibold">{t("admin.intelligence.budget")}</h2>
            {budgetBlocked && <Badge tone="danger">{t("admin.intelligence.budget.blocked")}</Badge>}
          </div>
          <p className="mt-row-sm tabular-nums text-fluid-sm text-ink-secondary">
            {budget.remaining} / {budget.total} Punkte übrig (Quartal, Demo).
          </p>
          <div className="mt-row-md">
            <ProgressBar value={budgetPct} label={t("admin.intelligence.budget")} />
          </div>
        </Card>

        <div>
          <h2 className="mb-row-lg text-fluid-lg font-semibold">Bereiche</h2>
          <ul className="grid gap-gap-card sm:grid-cols-2">
            {LINKS.map((l) => (
              <SpotlightBox as="li" key={l.href} className="group rounded-xl border border-border bg-surface shadow-[var(--shadow-card)]">
                <Link href={l.href} className={cx("flex h-full flex-col justify-between p-pad-md")}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-fluid-base font-bold text-ink transition-colors group-hover:text-accent">{t(l.key)}</span>
                    <ArrowUpRight className="size-4 text-ink-muted opacity-0 transition-all group-hover:opacity-100 group-hover:text-accent" aria-hidden />
                  </div>
                  <span className="mt-1 block text-fluid-sm text-ink-secondary">{l.hint}</span>
                </Link>
              </SpotlightBox>
            ))}
          </ul>
        </div>

        <p className="text-fluid-2xs text-ink-muted">
          Aktuelle Rolle: {isModerator ? "Moderationszugang durch die Plattform erteilt — Aktionen freigeschaltet." : `${state.identity.role} — Demo-Konten haben keinen Moderationszugang; geschützte Aktionen werden abgelehnt.`}
        </p>
      </FluidReveal>
    </SectionShell>
  );
}
