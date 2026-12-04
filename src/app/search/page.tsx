import type { Metadata } from "next";
import Link from "next/link";
import { globalSearch } from "@/services/search";
import { PublicShell } from "@/ui/shell/shells";
import { Card, EmptyState, SectionHeading, cx } from "@/ui/primitives";
import { ProjectCard } from "@/ui/domain/project-card";
import { buttonClass } from "@/ui/primitives";

export const metadata: Metadata = { title: "Suche" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const res = globalSearch(q);
  const nothing = !res.projects.length && !res.people.length && !res.teams.length;

  return (
    <PublicShell>
      <SectionHeading title={q ? `Suche: „${q}“` : "Globale Suche"} sub="Projekte, Personen und Teams in den Demo-Fixtures." />
      {nothing && q ? (
        <EmptyState title={`Keine Ergebnisse für „${q}“.`} hint="Demo-Datensatz: probiere z. B. „Lampe“, „Acker“ oder „Mara“." action={<Link href="/mods" className={buttonClass("secondary", "sm")}>Zum Katalog</Link>} />
      ) : (
        <div className="space-y-gap-page">
          {res.projects.length > 0 && (
            <section aria-label="Projekte">
              <h2 className="mb-row-lg text-fluid-lg font-semibold">Projekte ({res.projects.length})</h2>
              <ul className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-3">
                {res.projects.map((p) => <ProjectCard key={p.id} p={p} />)}
              </ul>
            </section>
          )}
          <div className="grid gap-gap-card sm:grid-cols-2">
            {res.people.length > 0 && (
              <Card className="p-pad-md">
                <h2 className="mb-row-md text-fluid-lg font-semibold">Personen</h2>
                <ul className="space-y-1">
                  {res.people.map((u) => (
                    <li key={u.handle}>
                      <Link href={`/u/${u.handle}`} className={cx("block rounded-md px-2 py-1.5 text-fluid-sm hover:bg-surface-raised")}>
                        {u.displayName} <span className="text-fluid-2xs text-ink-muted">· {u.kind}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {res.teams.length > 0 && (
              <Card className="p-pad-md">
                <h2 className="mb-row-md text-fluid-lg font-semibold">Teams</h2>
                <ul className="space-y-1">
                  {res.teams.map((t) => (
                    <li key={t.slug}>
                      <Link href={`/teams/${t.slug}`} className={cx("block rounded-md px-2 py-1.5 text-fluid-sm hover:bg-surface-raised")}>{t.name}</Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        </div>
      )}
    </PublicShell>
  );
}
