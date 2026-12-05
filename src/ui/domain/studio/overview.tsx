"use client";
/** Studio-Übersicht: Kacheln für Drafts, Releases, Integrationen und Team. */
import Link from "next/link";
import { useI18n } from "@/i18n/I18nProvider";
import { useDemoState } from "@/services/store";
import { FIXTURE_STUDIO_TEAM } from "@/fixtures/registry";
import type { ReleaseState } from "@/contracts/studio";
import { buttonClass, ProgressBar, StatBlock, cx } from "@/ui/primitives";
import { FluidReveal, SpotlightBox } from "@/ui/motion";
import { Avatar } from "@/ui/media";
import { DraftStateBadge, ImportKindBadge, IntegrationStateBadge, ReleaseStateBadge, RoleBadge, userHue, userName } from "./badges";

const RELEASE_STATES: ReleaseState[] = ["published", "validated", "validating", "issues", "blocked"];

export function StudioOverview() {
  const { t } = useI18n();
  const state = useDemoState();
  const team = FIXTURE_STUDIO_TEAM;

  const releaseCounts = RELEASE_STATES.map((s) => ({ state: s, count: state.releases.filter((r) => r.state === s).length }));
  const latestReleases = [...state.releases].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);
  const readyDrafts = state.drafts.filter((d) => d.state === "ready").length;

  return (
    <FluidReveal immediate className="space-y-gap-card">
      <p className="max-w-prose text-fluid-sm text-ink-secondary">
        Demo-Creator-Perspektive: Adelheid Steinmetzin (u1). Alle Zahlen und Quittungen sind illustrativ.
      </p>

      <SpotlightBox className="flex flex-wrap items-center justify-between gap-row-md rounded-xl border border-accent/30 bg-accent/5 p-pad-md">
        <div>
          <h2 className="text-fluid-base font-semibold">Ein Mod beginnt mit deinem Paket</h2>
          <p className="mt-row-xs max-w-prose text-fluid-sm text-ink-secondary">ZIP oder DLL lokal einlesen und als Entwurf für Beschreibung, Medien und Release vorbereiten.</p>
        </div>
        <Link href="/studio/ingest" className={buttonClass("primary")}>Mod einreichen <span aria-hidden>→</span></Link>
      </SpotlightBox>

      <div className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock label={t("studio.drafts")} value={state.drafts.length} hint={`${readyDrafts} bereit`} />
        <StatBlock label={t("studio.releases")} value={state.releases.length} hint={`${releaseCounts.find((x) => x.state === "published")?.count ?? 0} veröffentlicht`} />
        <StatBlock label={t("studio.integrations")} value={state.integrations.filter((i) => i.state === "connected").length} hint="verbunden" />
        <StatBlock label={t("studio.teams")} value={team.members.length} hint="Mitglieder" />
      </div>

      <div className="grid gap-gap-card lg:grid-cols-2">
        {/* Drafts */}
        <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
          <div className="mb-row-lg flex items-center justify-between gap-row-md">
            <h2 className="text-fluid-lg font-semibold">{t("studio.drafts")}</h2>
            <Link href="/studio/drafts" className="text-fluid-xs font-medium text-accent underline-offset-2 hover:underline">alle ansehen</Link>
          </div>
          <ul className="space-y-row-md">
            {state.drafts.map((d) => (
              <li key={d.id} className="rounded-lg border border-border bg-surface-raised/80 px-pad-sm py-row-md transition-colors hover:border-border-glow">
                <div className="flex flex-wrap items-center gap-row-md">
                  <Link href={`/studio/drafts/${d.id}`} className="text-fluid-sm font-semibold hover:text-accent">{d.name}</Link>
                  <DraftStateBadge state={d.state} />
                  <ImportKindBadge importKind={d.importKind} />
                  <span className="ml-auto tabular-nums text-fluid-2xs text-ink-muted">{t("studio.draft.completion")}: {d.completion}%</span>
                </div>
                <div className="mt-row-sm">
                  <ProgressBar value={d.completion} label={`${t("studio.draft.completion")} ${d.name}`} />
                </div>
              </li>
            ))}
          </ul>
        </SpotlightBox>

        {/* Releases */}
        <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
          <div className="mb-row-lg flex items-center justify-between gap-row-md">
            <h2 className="text-fluid-lg font-semibold">{t("studio.releases")}</h2>
            <Link href="/studio/releases" className="text-fluid-xs font-medium text-accent underline-offset-2 hover:underline">alle ansehen</Link>
          </div>
          <div className="mb-row-md flex flex-wrap gap-row-md">
            {releaseCounts.map(({ state: s, count }) => (
              <span key={s} className="inline-flex items-center gap-1">
                <ReleaseStateBadge state={s} />
                <span className="tabular-nums text-fluid-xs text-ink-secondary">× {count}</span>
              </span>
            ))}
          </div>
          <ul className="space-y-1.5">
            {latestReleases.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-row-md rounded-md px-2 py-1 text-fluid-sm transition-colors hover:bg-surface-raised">
                <Link href={`/studio/releases/${r.id}`} className="font-mono font-medium text-ink hover:text-accent">v{r.version}</Link>
                <ReleaseStateBadge state={r.state} />
                <span className="ml-auto tabular-nums text-fluid-2xs text-ink-muted">{r.updatedAt}</span>
              </li>
            ))}
          </ul>
        </SpotlightBox>

        {/* Integrationen */}
        <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
          <div className="mb-row-lg flex items-center justify-between gap-row-md">
            <h2 className="text-fluid-lg font-semibold">{t("studio.integrations")}</h2>
            <Link href="/studio/integrations" className="text-fluid-xs font-medium text-accent underline-offset-2 hover:underline">verwalten</Link>
          </div>
          <ul className="space-y-row-sm">
            {state.integrations.map((i) => (
              <li key={i.kind} className="flex flex-wrap items-center gap-row-md text-fluid-sm">
                <span className="font-medium">{i.label}</span>
                <IntegrationStateBadge state={i.state} />
                <span className={cx("ml-auto truncate text-fluid-2xs text-ink-muted")} title={i.detail}>{i.detail}</span>
              </li>
            ))}
          </ul>
        </SpotlightBox>

        {/* Team */}
        <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
          <div className="mb-row-lg flex items-center justify-between gap-row-md">
            <h2 className="text-fluid-lg font-semibold">{team.name}</h2>
            <Link href="/studio/teams" className="text-fluid-xs font-medium text-accent underline-offset-2 hover:underline">verwalten</Link>
          </div>
          <ul className="space-y-row-sm">
            {team.members.map((m) => (
              <li key={m.userId} className="flex items-center gap-row-md text-fluid-sm">
                <Avatar hue={userHue(m.userId)} name={userName(m.userId)} size={24} />
                <span className="font-medium">{userName(m.userId)}</span>
                <span className="ml-auto"><RoleBadge role={m.role} /></span>
              </li>
            ))}
          </ul>
        </SpotlightBox>
      </div>
    </FluidReveal>
  );
}
