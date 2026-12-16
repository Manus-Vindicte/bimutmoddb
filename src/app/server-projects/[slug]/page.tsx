import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { listVintageDiscoveryPool } from "@/services/vintage-moddb";
import { proposeProjects } from "@/services/server-projects";
import { PublicShell } from "@/ui/shell/shells";
import { LiveModCard } from "@/ui/domain/live-mod-card";
import { Card } from "@/ui/primitives";

export const metadata = { title: "Projektvorschlag · Server-Projekte" };

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pool = await listVintageDiscoveryPool();
  const group = pool.ok ? proposeProjects(pool.data).find(item => item.slug === slug) : null;
  if (pool.ok && !group) notFound();
  return (
    <PublicShell wide>
      <Link href="/server-projects" className="inline-flex items-center gap-2 text-fluid-sm font-semibold text-accent">
        <ArrowLeft className="size-4" aria-hidden />Server-Projekte
      </Link>
      {group ? (
        <section className="mt-gap-card">
          <p className="text-fluid-xs font-semibold uppercase tracking-wide text-accent">Zuordnungsvorschlag · unbestätigt</p>
          <h1 className="display-title text-fluid-3xl font-bold">{group.name}</h1>
          <p className="mb-gap-card text-fluid-sm text-ink-secondary">
            {group.members.length} Mods · {[...new Set(group.members.map(({ mod }) => mod.author))].join(" · ")}
          </p>
          <h2 className="sr-only">Enthaltene Mods</h2>
          <ul className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {group.members.map(({ mod, reason, indirect }) => (
              <li key={mod.id} className="flex min-w-0 flex-col gap-2">
                <p className="break-words text-fluid-xs text-ink-secondary">
                  <span className="font-semibold text-accent">{indirect ? "Indiz" : "Namensfund"}</span> · {reason}
                </p>
                <ul className="grid flex-1"><LiveModCard mod={mod} serverContext /></ul>
              </li>
            ))}
          </ul>
        </section>
      ) : <Card className="mt-gap-card p-pad-md"><p role="alert">Projektvorschläge sind gerade nicht verfügbar.</p></Card>}
    </PublicShell>
  );
}
