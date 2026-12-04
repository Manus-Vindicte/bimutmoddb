"use client";
/** Modpack-Builder-Liste: Entwürfe mit Zustands-Badge + "Neues Modpack" (Modal). */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { useDemoState } from "@/services/store";
import { createModpackDraft } from "@/services/workspace";
import { Button, EmptyState, Field, Input, SectionHeading } from "@/ui/primitives";
import { Plus, ArrowRight } from "lucide-react";
import { Modal } from "@/ui/interactive";
import { DraftStateBadge } from "./shared";

export function ModpacksView() {
  const { t } = useI18n();
  const router = useRouter();
  const state = useDemoState();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setOpen(false);
    setName("");
    setError(null);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const res = createModpackDraft(name);
    if (!res.ok) {
      setError(res.error.message);
      return;
    }
    reset();
    router.push(`/workspace/modpacks/${res.data.slug}`);
  }

  return (
    <div>
      <SectionHeading
        title={t("ws.modpacks")}
        sub="Entwürfe bündeln Projekte in Reihenfolge, mit Pins, Konfliktprüfung und simuliertem Launcher-Handoff."
        action={
          <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
            <Plus className="size-4" aria-hidden /> {t("ws.builder.new")}
          </Button>
        }
      />

      {state.modpackDrafts.length === 0 ? (
        <EmptyState
          title="Keine Modpack-Entwürfe."
          hint="Lege einen Entwurf an und nimm Projekte aus dem Katalog auf."
          action={<Button variant="secondary" size="sm" onClick={() => setOpen(true)}>{t("ws.builder.new")}</Button>}
        />
      ) : (
        <ul className="space-y-row-md" aria-label="Modpack-Entwürfe">
          {state.modpackDrafts.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-row-md rounded-lg border border-border bg-surface p-pad-sm">
              <div className="min-w-48 flex-1">
                <div className="flex flex-wrap items-center gap-row-sm">
                  <Link href={`/workspace/modpacks/${d.slug}`} className="font-semibold text-fluid-base hover:text-accent">{d.name}</Link>
                  <DraftStateBadge state={d.state} />
                </div>
                <p className="mt-0.5 text-fluid-2xs text-ink-muted">
                  {d.projectIds.length} {d.projectIds.length === 1 ? "Projekt" : "Projekte"} · angelegt {d.createdAt} · aktualisiert {d.updatedAt}
                </p>
                {d.notes && <p className="mt-0.5 line-clamp-1 text-fluid-xs text-ink-secondary">{d.notes}</p>}
              </div>
              <Link href={`/workspace/modpacks/${d.slug}`} className="inline-flex items-center gap-1 text-fluid-sm text-accent hover:underline underline-offset-2">
                Builder öffnen <ArrowRight className="size-4" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Modal open={open} onClose={reset} title={t("ws.builder.new")}>
        <form onSubmit={submit} className="space-y-row-lg">
          <Field label="Name" required hint="Der Entwurf ist erstmal privat und wird nirgends veröffentlicht.">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Winterneuanfang 2027" aria-label="Modpack-Name" />
          </Field>
          {error && <p className="text-fluid-sm text-danger" role="alert">{error}</p>}
          <div className="flex justify-end gap-row-md">
            <Button variant="ghost" type="button" onClick={reset}>{t("common.cancel")}</Button>
            <Button variant="primary" type="submit">{t("ws.col.create")}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
