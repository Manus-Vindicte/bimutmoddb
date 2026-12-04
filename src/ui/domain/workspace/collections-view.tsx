"use client";
/** Kollektionen des Workspace: Kartenübersicht + "Neue Kollektion"-Formular (Modal). */
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { useDemoState } from "@/services/store";
import { createCollection } from "@/services/workspace";
import { Button, EmptyState, Field, Input, SectionHeading, Textarea, Select, cx } from "@/ui/primitives";
import { ProjectCover } from "@/ui/media";
import { Plus } from "lucide-react";
import { Modal } from "@/ui/interactive";

export function CollectionsView() {
  const { t } = useI18n();
  const state = useDemoState();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("private");
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setOpen(false);
    setName("");
    setDescription("");
    setVisibility("private");
    setError(null);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const res = createCollection(name, description, visibility);
    if (!res.ok) {
      setError(res.error.message);
      return;
    }
    reset();
  }

  return (
    <div>
      <SectionHeading
        title={t("ws.collections")}
        sub="Private und öffentliche Sammlungen — kuratiert von dir (Demo)."
        action={
          <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
            <Plus className="size-4" aria-hidden /> {t("ws.col.new")}
          </Button>
        }
      />

      {state.userCollections.length === 0 ? (
        <EmptyState
          title="Noch keine Kollektionen."
          hint="Lege eine Kollektion an, um Projekte thematisch zu sammeln."
          action={<Button variant="secondary" size="sm" onClick={() => setOpen(true)}>{t("ws.col.new")}</Button>}
        />
      ) : (
        <ul className="grid gap-gap-card sm:grid-cols-2">
          {state.userCollections.map((c) => (
            <li key={c.id} className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--shadow-card)]">
              <Link href={`/workspace/collections/${c.slug}`} aria-label={c.name} className="block">
                <ProjectCover hue={c.coverHue} label={c.name} variant="standard" />
              </Link>
              <div className="space-y-row-sm p-pad-sm">
                <div className="flex items-start justify-between gap-row-sm">
                  <Link href={`/workspace/collections/${c.slug}`} className="font-semibold text-fluid-base hover:text-accent">
                    {c.name}
                  </Link>
                  <span className={cx(
                    "inline-flex items-center rounded-full border px-2 py-0.5 text-fluid-2xs font-semibold",
                    c.visibility === "public"
                      ? "bg-[var(--success-soft)] text-[var(--success)] border-transparent"
                      : "bg-surface-raised text-ink-secondary border-border",
                  )}>
                    {c.visibility === "public" ? t("ws.col.public") : t("ws.col.private")}
                  </span>
                </div>
                <p className="line-clamp-2 text-fluid-xs text-ink-secondary">{c.description}</p>
                <p className="text-fluid-2xs text-ink-muted">
                  {c.projectIds.length} {c.projectIds.length === 1 ? "Projekt" : "Projekte"} · aktualisiert {c.updatedAt}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={open} onClose={reset} title={t("ws.col.new")}>
        <form onSubmit={submit} className="space-y-row-lg">
          <Field label={t("ws.col.name")} required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Serverrunde Frühjahr" aria-label={t("ws.col.name")} />
          </Field>
          <Field label={t("ws.col.desc")}>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Worum geht es in der Sammlung?" aria-label={t("ws.col.desc")} />
          </Field>
          <Field label={t("ws.col.visibility")}>
            <Select value={visibility} onChange={(e) => setVisibility(e.target.value as "public" | "private")} aria-label={t("ws.col.visibility")}>
              <option value="private">{t("ws.col.private")}</option>
              <option value="public">{t("ws.col.public")}</option>
            </Select>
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
