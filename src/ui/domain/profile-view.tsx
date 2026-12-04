"use client";
/** Öffentliches Nutzerprofil + Creatorprofil (PT Wave 2.3) — Portfolio-Header + Follow. */
import Link from "next/link";
import { notFound } from "next/navigation";
import { creatorProfile, findUser, userProjects, evidenceByIds } from "@/services/people";
import { listProjectsByIds } from "@/services/catalog";
import { useI18n } from "@/i18n/I18nProvider";
import { PublicShell } from "@/ui/shell/shells";
import { Avatar } from "@/ui/media";
import { Badge, Card, EmptyState, StatBlock } from "@/ui/primitives";
import { FluidAurora, FluidReveal, SpotlightBox } from "@/ui/motion";
import { ProjectCard } from "@/ui/domain/project-card";
import { FollowButton } from "@/ui/domain/community";
import { Link2, ShieldCheck } from "lucide-react";
import { getDemoState } from "@/services/store";

export function UserProfileView({ handle, asCreator }: { handle: string; asCreator: boolean }) {
  const { t } = useI18n();
  const follows = getDemoState().follows;

  if (asCreator) {
    const res = creatorProfile(handle);
    if (!res.ok) notFound();
    const c = res.data;
    const projects = listProjectsByIds(c.projects);
    const evidence = evidenceByIds(c.publicEvidence);
    const trustLabel = t(`profile.trust.level.${c.trust.level}` as never);

    return (
      <div className="space-y-gap-page">
        <header className="animate-reveal relative overflow-hidden rounded-xl border border-border bg-surface p-pad-lg shadow-[var(--shadow-card)]">
          <FluidAurora tone="area" />
          <div className="relative grid gap-gap-card lg:grid-cols-[auto_1fr]">
            <div className="flex flex-col items-center gap-2.5">
              <div className="rounded-full p-1 ring-2 ring-accent/30">
                <Avatar hue={c.avatarHue} name={c.displayName} size={96} />
              </div>
              <FollowButton userId={c.id} handle={c.handle} />
              {follows.includes(c.id) && <Badge tone="accent">{t("unfollow")}</Badge>}
            </div>
            <div>
              <div className="mb-1 text-fluid-2xs font-semibold uppercase tracking-[0.12em] text-accent">Creator Portfolio</div>
              <h1 className="display-title text-fluid-3xl font-bold">{c.displayName}</h1>
              <p className="text-fluid-sm text-ink-muted">@{c.handle} · {t("profile.joined")} {c.joinedAt}</p>
              {c.bio && <p className="mt-2.5 max-w-prose text-fluid-sm leading-relaxed text-ink-secondary">{c.bio}</p>}
              <div className="mt-row-lg grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <StatBlock label={t("profile.stats.mods")} value={c.stats.mods} />
                <StatBlock label={t("profile.stats.pack")} value={c.stats.modpacks} />
                <StatBlock label={t("profile.stats.col")} value={c.stats.collections} />
                <StatBlock label={t("profile.stats.totalDownloads")} value={c.projectsTotalDownloads.toLocaleString("de-DE")} />
              </div>
              <div className="mt-row-md grid grid-cols-2 gap-2.5">
                <StatBlock label={t("profile.stats.avg")} value={c.stats.avgRating ?? "—"} hint={c.stats.avgRating === null ? "keine Reviews" : "über alle Projekte"} />
                <StatBlock label={t("profile.stats.response")} value={c.stats.responseRate === null ? "—" : `${c.stats.responseRate} %`} />
              </div>
            </div>
          </div>
        </header>

        <FluidReveal delay={60}>
          <section aria-label={t("profile.trust")}>
            <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
              <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold">
                <ShieldCheck className="size-5 text-trust" /> {t("profile.trust")} <Badge tone="trust">{trustLabel}</Badge>
              </h2>
              {c.trust.factors.length === 0 ? (
                <p className="text-fluid-sm text-ink-muted">{c.trust.note}</p>
              ) : (
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {c.trust.factors.map((f) => (
                    <li key={f.label} className="flex items-center justify-between rounded-lg border border-border bg-surface-raised/60 px-3.5 py-2.5 text-fluid-sm">
                      <span className="text-ink-secondary">{f.label}</span>
                      <span className="font-semibold tabular-nums">{f.value}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-row-md text-fluid-2xs text-ink-muted">{t("profile.trust.note")}</p>
            </SpotlightBox>
          </section>
        </FluidReveal>

        <FluidReveal delay={90}>
          <section aria-label={t("profile.linkedServices")}>
            <Card className="p-pad-md">
              <h2 className="mb-row-md text-fluid-lg font-semibold">{t("profile.linkedServices")}</h2>
              <ul className="space-y-2">
                {c.linkedServices.map((s) => (
                  <li key={s.kind} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-raised/50 px-3.5 py-2.5 text-fluid-sm">
                    <span className="inline-flex items-center gap-2"><Link2 className="size-4 text-accent" aria-hidden /> {s.label}</span>
                    <span className="flex items-center gap-2">
                      {s.note && <span className="text-fluid-2xs text-ink-muted">{s.note}</span>}
                      <Badge tone={s.state === "linked" || s.state === "verified" ? "success" : s.state === "pending" ? "warning" : "neutral"}>
                        {s.state === "linked" ? "verknüpft" : s.state === "verified" ? "verifiziert" : s.state === "pending" ? "ausstehend" : s.state === "unverified" ? "unverifiziert" : "nicht vorhanden"}
                      </Badge>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        </FluidReveal>

        <FluidReveal delay={120}>
          <section aria-label={t("profile.projects")}>
            <h2 className="mb-row-lg display-title text-fluid-xl font-bold">{t("profile.projects")} ({projects.length})</h2>
            {projects.length === 0 ? <EmptyState title="Keine öffentlichen Projekte" /> : (
              <ul className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((p) => <ProjectCard key={p.id} p={p} />)}
              </ul>
            )}
          </section>
        </FluidReveal>

        {evidence.length > 0 && (
          <FluidReveal delay={140}>
            <section aria-label={t("profile.evidence")}>
              <h2 className="mb-row-lg display-title text-fluid-xl font-bold">{t("profile.evidence")}</h2>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {evidence.map((e) => (
                  <li key={e.id}>
                    <Link href={`/evidence/${e.id}`} className="fluid-press block rounded-xl border border-border bg-surface p-3.5 shadow-[var(--shadow-card)] hover:border-border-glow hover:bg-surface-raised">
                      <span className="text-fluid-sm font-semibold">{e.title}</span>
                      <span className="mt-0.5 block text-fluid-2xs text-ink-muted">{e.kind} · {e.createdAt} · illustrativ</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </FluidReveal>
        )}
      </div>
    );
  }

  const res = findUser(handle);
  if (!res.ok) notFound();
  const u = res.data;
  const projects = userProjects(u.id);

  return (
    <div className="space-y-gap-page">
      <header className="animate-reveal relative overflow-hidden rounded-xl border border-border bg-surface p-pad-lg shadow-[var(--shadow-card)]">
        <FluidAurora tone="area" />
        <div className="relative grid gap-gap-card lg:grid-cols-[auto_1fr]">
          <Avatar hue={u.avatarHue} name={u.displayName} size={96} />
          <div>
            <h1 className="display-title text-fluid-3xl font-bold">{u.displayName}</h1>
            <p className="text-fluid-sm text-ink-muted">@{u.handle} · {u.kind} · {t("profile.joined")} {u.joinedAt}</p>
            {u.bio && <p className="mt-2 max-w-prose text-fluid-sm text-ink-secondary">{u.bio}</p>}
            <div className="mt-row-lg"><FollowButton userId={u.id} handle={u.handle} /></div>
          </div>
        </div>
      </header>
      <section aria-label={t("profile.projects")}>
        <h2 className="mb-row-lg display-title text-fluid-xl font-bold">{t("profile.projects")} ({projects.length})</h2>
        {projects.length === 0 ? <EmptyState title="Keine öffentlichen Projekte" hint="Spielerprofile zeigen keine Creator-Statistiken." /> : (
          <ul className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => <ProjectCard key={p.id} p={p} />)}
          </ul>
        )}
      </section>
    </div>
  );
}

export function UserProfileShell({ handle, asCreator }: { handle: string; asCreator: boolean }) {
  return (
    <PublicShell>
      <UserProfileView handle={handle} asCreator={asCreator} />
    </PublicShell>
  );
}
