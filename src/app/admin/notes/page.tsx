"use client";
/** Admin: Community-Notes aller Projekte — Status sichtbar, Aktionen Flag/Withdraw/Restore. */
import { useState } from "react";
import { FIXTURE_PROJECTS, FIXTURE_USERS } from "@/fixtures/registry";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { useDemoState } from "@/services/store";
import { mergedNotes } from "@/services/community";
import { moderateNote } from "@/services/admin";
import { Badge, Button, Card, EmptyState, cx } from "@/ui/primitives";
import { ActionError, RoleHint } from "@/ui/domain/admin";
import type { NoteKind, NoteStatus } from "@/contracts/review";
import type { StringKey } from "@/i18n/de";

const KIND_KEY: Record<NoteKind, StringKey> = {
  correction: "note.kind.correction", compatibility: "note.kind.compatibility", heads_up: "note.kind.heads_up",
};
const KIND_TONE: Record<NoteKind, "info" | "accent" | "warning"> = {
  correction: "info", compatibility: "accent", heads_up: "warning",
};
const STATUS_KEY: Record<NoteStatus, StringKey> = {
  visible: "note.status.visible", flagged: "note.status.flagged", withdrawn: "note.status.withdrawn",
};
const STATUS_TONE: Record<NoteStatus, "neutral" | "warning" | "danger"> = {
  visible: "neutral", flagged: "warning", withdrawn: "danger",
};

function authorName(id: string) { return FIXTURE_USERS.find((u) => u.id === id)?.displayName ?? id; }

export default function AdminNotesPage() {
  const { t } = useI18n();
  useDemoState(); // Re-Render bei State-Änderungen (Aktionen lesen intern den Store)
  const [error, setError] = useState<string | null>(null);

  const act = (noteId: string, status: NoteStatus) => {
    const res = moderateNote(noteId, status);
    setError(res.ok ? null : res.error.message);
  };

  // Notes je Projekt: Fixtures + eigene Notes, inkl. Overrides (community.mergedNotes).
  const groups = FIXTURE_PROJECTS
    .map((p) => ({ project: p, notes: mergedNotes(p.notes) }))
    .filter((g) => g.notes.length > 0);

  return (
    <SectionShell area="admin" title={t("admin.notes")}>
      <div className="space-y-gap-card">
        <RoleHint />
        <ActionError error={error} onDismiss={() => setError(null)} />

        {groups.length === 0 ? (
          <EmptyState title="Keine Community-Notes vorhanden." />
        ) : (
          groups.map(({ project, notes }) => (
            <Card key={project.id} className="p-pad-md">
              <h2 className="text-fluid-base font-semibold">
                {project.name} <span className="text-fluid-2xs font-normal text-ink-muted">· {notes.length} Notes</span>
              </h2>
              <ul className="mt-row-md space-y-row-md">
                {notes.map((n) => (
                  <li key={n.id} className={cx("rounded-md border border-border p-3", n.status !== "visible" && "bg-surface-raised")}>
                    <div className="flex flex-wrap items-center gap-2 text-fluid-2xs text-ink-muted">
                      <span className="font-mono">{n.id}</span>
                      <Badge tone={KIND_TONE[n.kind]}>{t(KIND_KEY[n.kind])}</Badge>
                      <Badge tone={STATUS_TONE[n.status]}>{t(STATUS_KEY[n.status])}</Badge>
                      <span>· {authorName(n.authorId)}</span>
                      <span>· {n.createdAt}</span>
                    </div>
                    {n.status !== "withdrawn" ? (
                      <p className={cx("mt-1 text-fluid-sm text-ink-secondary", n.status === "flagged" && "opacity-70")}>{n.body}</p>
                    ) : (
                      <p className="mt-1 text-fluid-sm italic text-ink-muted">Inhalt ausgeblendet (zurückgezogen).</p>
                    )}
                    <div className="mt-row-sm flex flex-wrap items-center gap-2">
                      <Button size="sm" variant="secondary" onClick={() => act(n.id, "flagged")} title="Note markieren">Flag</Button>
                      <Button size="sm" variant="secondary" onClick={() => act(n.id, "withdrawn")} title="Note zurückziehen">Withdraw</Button>
                      <Button size="sm" variant="ghost" onClick={() => act(n.id, "visible")} title="Note wieder sichtbar machen">Restore</Button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ))
        )}
      </div>
    </SectionShell>
  );
}
