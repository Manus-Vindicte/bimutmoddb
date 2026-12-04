import Link from "next/link";
import { notFound } from "next/navigation";
import { teamProfile } from "@/services/people";
import { listProjectsByIds } from "@/services/catalog";
import { FIXTURE_USERS } from "@/fixtures/registry";
import { PublicShell } from "@/ui/shell/shells";
import { Avatar } from "@/ui/media";
import { Badge, Breadcrumbs, Card, EmptyState } from "@/ui/primitives";
import { ProjectCard } from "@/ui/domain/project-card";

export default async function TeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const res = teamProfile(slug);
  if (!res.ok) notFound();
  const t = res.data;
  const projects = listProjectsByIds(t.projects);

  return (
    <PublicShell>
      <Breadcrumbs items={[{ label: "Teams" }, { label: t.name }]} />
      <header className="mt-row-lg grid gap-gap-card lg:grid-cols-[auto_1fr]">
        <Avatar hue={t.avatarHue} name={t.name} size={88} />
        <div>
          <h1 className="text-fluid-3xl font-bold">{t.name}</h1>
          <p className="text-fluid-sm text-ink-muted">Team · gegründet {t.foundedAt}</p>
          <p className="mt-2 max-w-prose text-fluid-sm text-ink-secondary">{t.bio}</p>
        </div>
      </header>

      <section className="mt-gap-page" aria-label="Mitglieder">
        <h2 className="mb-row-lg text-fluid-lg font-semibold">Mitglieder ({t.members.length})</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {t.members.map((m) => {
            const u = FIXTURE_USERS.find((x) => x.id === m.userId);
            if (!u) return null;
            return (
              <li key={m.userId}>
                <Link href={`/u/${u.handle}`} className="flex items-center gap-3 rounded-md border border-border p-3 hover:bg-surface-raised">
                  <Avatar hue={u.avatarHue} name={u.displayName} size={36} />
                  <span>
                    <span className="block text-fluid-sm font-medium">{u.displayName}</span>
                    <Badge tone={m.role === "owner" ? "accent" : m.role === "maintainer" ? "info" : "neutral"}>{m.role}</Badge>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-gap-page" aria-label="Team-Projekte">
        <h2 className="mb-row-lg text-fluid-lg font-semibold">Projekte ({projects.length})</h2>
        {projects.length === 0 ? <EmptyState title="Keine Projekte" /> : (
          <ul className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => <ProjectCard key={p.id} p={p} />)}
          </ul>
        )}
      </section>
    </PublicShell>
  );
}
