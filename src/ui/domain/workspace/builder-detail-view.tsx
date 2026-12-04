"use client";
/** Builder-Detail: Reihenfolge, Pins, Konflikte, Manifest/Lockfile, Handoff-Simulation. */
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { useDemoState } from "@/services/store";
import {
  builderAdd, builderRemove, builderReorder, builderSetStateFromConflicts,
  builderTogglePin, computeConflicts, generateLockfile, simulateHandoff,
} from "@/services/workspace";
import { listProjectsByIds } from "@/services/catalog";
import type { ProjectSummary } from "@/contracts/project";
import { Badge, Button, Card, EmptyState, SectionHeading, buttonClass } from "@/ui/primitives";
import { ProjectCover } from "@/ui/media";
import { ArrowDown, ArrowUp, Pin, PinOff, Plus, Trash2, Rocket } from "lucide-react";
import { AddProjectModal, DraftStateBadge, IconButton, conflictKindLabel, kindHref, kindLabel } from "./shared";

export function BuilderDetailView({ slug }: { slug: string }) {
  const { t } = useI18n();
  const state = useDemoState();
  const [addOpen, setAddOpen] = useState(false);
  const [handoffError, setHandoffError] = useState<string | null>(null);

  const draft = state.modpackDrafts.find((d) => d.slug === slug);
  if (!draft) {
    return (
      <EmptyState
        title="Entwurf nicht gefunden."
        hint="Entwürfe leben im lokalen Demo-State. Vielleicht wurde die Demo zurückgesetzt?"
        action={<Link href="/workspace/modpacks" className={buttonClass("secondary", "sm")}>Zurück zum Modpack Builder</Link>}
      />
    );
  }

  const projects = draft.projectIds
    .map((id) => listProjectsByIds([id])[0])
    .filter((p): p is ProjectSummary => !!p);

  /** Mutation ausführen und danach den Konflikt-/Zustands-Sync anstoßen. */
  const draftId = draft.id;
  function act(fn: () => void) {
    fn();
    builderSetStateFromConflicts(draftId);
  }

  const conflicts = computeConflicts(draft);
  const lockfile = generateLockfile(draft);
  const handoffs = state.handoffs.filter((h) => h.modpackDraftId === draft.id);

  function runHandoff() {
    const res = simulateHandoff(draftId);
    if (!res.ok) {
      setHandoffError(res.error.message);
      return;
    }
    setHandoffError(null);
  }

  return (
    <div className="space-y-gap-page">
      <SectionHeading
        title={draft.name}
        sub={draft.notes || "Kein Notizenfeld ausgefüllt."}
        action={
          <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden /> {t("ws.builder.add")}
          </Button>
        }
      />

      <div className="mb-row-lg flex flex-wrap items-center gap-row-md text-fluid-xs text-ink-muted">
        <Link href="/workspace/modpacks" className={buttonClass("ghost", "sm")}>← {t("ws.modpacks")}</Link>
        <DraftStateBadge state={draft.state} />
        <span>Reihenfolge = Builder-Reihenfolge · aktualisiert {draft.updatedAt}</span>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          title="Noch keine Projekte im Paket."
          hint="Nimm mindestens ein Projekt auf — dann erscheinen Reihenfolge, Pins und Lockfile-Einträge."
        />
      ) : (
        <Card className="p-pad-sm">
          <ul aria-label="Projekte im Entwurf">
            {projects.map((p, i) => {
              const pinned = !!draft.locks[p.id]?.pinned;
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-row-md rounded-md px-pad-sm py-row-md">
                  <span className="w-6 text-fluid-2xs text-ink-muted" aria-label={`Position ${i + 1}`}>{i + 1}</span>
                  <Link href={`${kindHref(p.kind)}/${p.slug}`} className="w-16 shrink-0" aria-label={p.name}>
                    <ProjectCover hue={p.coverHue} label={p.name} variant="compact" />
                  </Link>
                  <div className="min-w-40 flex-1">
                    <Link href={`${kindHref(p.kind)}/${p.slug}`} className="font-medium text-fluid-sm hover:text-accent">{p.name}</Link>
                    <p className="text-fluid-2xs text-ink-muted">{kindLabel(p.kind)}{pinned ? ` · ${t("ws.builder.locked")}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-row-sm">
                    <IconButton
                      label={`${p.name}: Pin ${pinned ? "lösen" : "setzen"}`}
                      onClick={() => act(() => builderTogglePin(draft.id, p.id))}
                    >
                      {pinned ? <PinOff className="size-4 text-accent" /> : <Pin className="size-4" />}
                    </IconButton>
                    <IconButton
                      label={`${p.name} ${t("ws.builder.moveUp")}`}
                      disabled={i === 0}
                      onClick={() => act(() => builderReorder(draft.id, i, i - 1))}
                    >
                      <ArrowUp className="size-4" />
                    </IconButton>
                    <IconButton
                      label={`${p.name} ${t("ws.builder.moveDown")}`}
                      disabled={i === projects.length - 1}
                      onClick={() => act(() => builderReorder(draft.id, i, i + 1))}
                    >
                      <ArrowDown className="size-4" />
                    </IconButton>
                    <IconButton
                      label={`${p.name} aus Entwurf entfernen`}
                      danger
                      onClick={() => act(() => builderRemove(draft.id, p.id))}
                    >
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {/* Konflikte & Abhängigkeitszustände (deterministische Demo-Regeln) */}
      <section aria-label={t("ws.builder.conflicts")}>
        <h2 className="mb-row-md text-fluid-lg font-semibold">{t("ws.builder.conflicts")}</h2>
        {conflicts.length === 0 ? (
          <p className="rounded-md border border-dashed border-border bg-surface-raised px-pad-md py-row-lg text-fluid-sm text-ink-secondary">
            {t("ws.builder.conflicts.none")}
          </p>
        ) : (
          <ul className="space-y-row-md">
            {conflicts.map((c, i) => (
              <li key={i} className="rounded-lg border border-border bg-surface p-pad-sm">
                <div className="flex flex-wrap items-center gap-row-sm">
                  <Badge tone={c.severity === "error" ? "danger" : "warning"}>
                    {c.severity === "error" ? "Fehler" : "Hinweis"}
                  </Badge>
                  <Badge tone="neutral">{conflictKindLabel(c.kind)}</Badge>
                  <span className="text-fluid-sm font-medium">{c.a} ↔ {c.b}</span>
                </div>
                <p className="mt-1 text-fluid-xs text-ink-secondary">{c.note}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Manifest / Lockfile */}
      <section aria-label={t("ws.builder.lockfile")}>
        <h2 className="mb-row-md text-fluid-lg font-semibold">{t("ws.builder.lockfile")}</h2>
        {lockfile.entries.length === 0 ? (
          <p className="rounded-md border border-dashed border-border bg-surface-raised px-pad-md py-row-lg text-fluid-sm text-ink-secondary">
            Kein Eintrag — Manifest entsteht mit dem ersten Projekt.
          </p>
        ) : (
          <Card className="overflow-x-auto p-pad-sm">
            <table className="dense-table text-left text-fluid-sm">
              <caption className="sr-only">Lockfile-Einträge mit Projekt, Version und Pin-Status</caption>
              <thead>
                <tr className="border-b border-border text-fluid-2xs uppercase tracking-wide text-ink-muted">
                  <th scope="col" className="py-1.5 pr-4">Projekt-ID</th>
                  <th scope="col" className="py-1.5 pr-4">Version</th>
                  <th scope="col" className="py-1.5 pr-4">Pin-Status</th>
                </tr>
              </thead>
              <tbody>
                {lockfile.entries.map((e) => {
                  const p = projects.find((x) => x.id === e.projectId);
                  return (
                    <tr key={e.projectId} className="border-b border-border last:border-0">
                      <td className="py-1.5 pr-4">
                        <span className="font-mono text-fluid-xs">{e.projectId}</span>
                        {p && <span className="ml-2 text-ink-secondary">{p.name}</span>}
                      </td>
                      <td className="py-1.5 pr-4 font-mono text-fluid-xs">{e.versionId ?? "—"}</td>
                      <td className="py-1.5 pr-4">
                        {e.pinned ? <Badge tone="success">{t("ws.builder.locked")}</Badge> : <Badge tone="neutral">offen</Badge>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-row-md text-fluid-2xs text-ink-muted">
              Pins frieren die angezeigte Version ein; offene Einträge folgen der neuesten stabilen Version (Demo-Logik).
            </p>
          </Card>
        )}
      </section>

      {/* Launcher-Handoff (Simulation) */}
      <section aria-label={t("ws.builder.handoff")}>
        <h2 className="mb-row-md text-fluid-lg font-semibold">{t("ws.builder.handoff")}</h2>
        <div className="flex flex-wrap items-center gap-row-lg">
          <Button variant="primary" size="md" onClick={runHandoff}>
            <Rocket className="size-4" aria-hidden /> {t("ws.builder.handoff")}
          </Button>
          <p className="max-w-prose text-fluid-xs text-ink-muted">{t("ws.builder.handoffNote")}</p>
        </div>
        {handoffError && <p className="mt-row-md text-fluid-sm text-danger" role="alert">{handoffError}</p>}

        <h3 className="mb-row-md mt-gap-card text-fluid-base font-semibold">{t("ws.builder.handoffs")}</h3>
        {handoffs.length === 0 ? (
          <p className="rounded-md border border-dashed border-border bg-surface-raised px-pad-md py-row-lg text-fluid-sm text-ink-secondary">
            Kein Handoff für diesen Entwurf protokolliert.
          </p>
        ) : (
          <ul className="space-y-row-md">
            {handoffs.map((h) => (
              <li key={h.id} className="rounded-lg border border-border bg-surface p-pad-sm">
                <div className="flex flex-wrap items-center gap-row-sm">
                  <Badge tone="info">{h.state === "simulated" ? "simuliert" : "nicht verfügbar"}</Badge>
                  <span className="text-fluid-2xs text-ink-muted">{h.at}</span>
                  <Badge tone="neutral" title={t("ws.builder.handoffNote")}>Demo</Badge>
                </div>
                <p className="mt-1 text-fluid-xs text-ink-secondary">{h.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AddProjectModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={t("ws.builder.add")}
        excludeIds={draft.projectIds}
        emptyHint="Alle Katalog-Projekte sind bereits im Entwurf."
        onAdd={(projectId) => act(() => builderAdd(draft.id, projectId))}
      />
    </div>
  );
}
