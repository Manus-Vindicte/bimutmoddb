import { notFound } from "next/navigation";
import { evidenceRecord } from "@/services/people";
import { FIXTURE_PROJECTS, FIXTURE_USERS } from "@/fixtures/registry";
import { PublicShell } from "@/ui/shell/shells";
import { Badge, Breadcrumbs, Card } from "@/ui/primitives";
import { ShieldCheck } from "lucide-react";

export default async function EvidencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = evidenceRecord(id);
  if (!res.ok) notFound();
  const e = res.data;
  const project = FIXTURE_PROJECTS.find((p) => p.id === e.projectId);
  const creator = FIXTURE_USERS.find((u) => u.id === e.creatorId);

  return (
    <PublicShell>
      <Breadcrumbs items={[
        { label: "Evidence" },
        { label: e.title },
      ]} />
      <Card className="mx-auto mt-gap-card max-w-2xl p-pad-lg">
        <div className="mb-row-lg flex items-center gap-2">
          <span className="grid size-10 place-items-center rounded-md bg-[var(--trust-soft)] text-[var(--trust)]"><ShieldCheck className="size-5" /></span>
          <Badge tone="trust">illustrativ · Demo</Badge>
        </div>
        <h1 className="text-fluid-2xl font-bold">{e.title}</h1>
        <p className="mt-2 text-fluid-sm text-ink-secondary">{e.summary}</p>

        <dl className="mt-pad-md space-y-2 text-fluid-sm">
          {Object.entries(e.payload).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-border pb-1">
              <dt className="font-mono text-fluid-xs text-ink-muted">{k}</dt>
              <dd className="font-medium">{String(v)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4"><dt className="font-mono text-fluid-xs text-ink-muted">kind</dt><dd>{e.kind}</dd></div>
          <div className="flex justify-between gap-4"><dt className="font-mono text-fluid-xs text-ink-muted">createdAt</dt><dd>{e.createdAt}</dd></div>
        </dl>

        {(project || creator) && (
          <p className="mt-pad-md text-fluid-xs text-ink-muted">
            {creator && <>Creator: <strong>{creator.displayName}</strong> · </>}
            {project && <>Projekt: <strong>{project.name}</strong> · </>}
            Alle Werte sind fiktive Fixture-Daten und keine realen Nachweise.
          </p>
        )}
      </Card>
    </PublicShell>
  );
}
