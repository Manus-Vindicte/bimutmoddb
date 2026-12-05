"use client";
/** Drafts-Liste: Zustände, Fertigstellung, Import-Herkunft, neuer Entwurf (Modal). */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import type { Draft } from "@/contracts/studio";
import { createDraft } from "@/services/studio";
import { useDemoState } from "@/services/store";
import { Badge, Button, Card, EmptyState, Field, Input, ProgressBar, Select, buttonClass, cx } from "@/ui/primitives";
import { Modal } from "@/ui/interactive";
import { DraftStateBadge, ImportKindBadge, SectionKeyLabel } from "./badges";
import { Plus, Upload } from "lucide-react";

export function DraftsList() {
  const { t } = useI18n();
  const router = useRouter();
  const drafts = useDemoState().drafts;
  const [modal, setModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onCreate = (name: string, kind: Draft["kind"], importKind: Draft["importKind"]) => {
    const res = createDraft(name, kind, importKind);
    if (!res.ok) { setError(res.error.message); return; }
    setError(null);
    setModal(false);
    router.push(`/studio/drafts/${res.data.id}`);
  };

  return (
    <div className="space-y-gap-card">
      <div className="flex flex-wrap items-center justify-between gap-row-md">
        <p className="max-w-prose text-fluid-sm text-ink-secondary">
          Entwürfe sind getrennt nach Herkunft: nativ oder normalisierter Import (Demo-Zustand).
        </p>
        <div className="flex flex-wrap gap-row-sm">
          <Link href="/studio/ingest" className={buttonClass("primary", "sm")}><Upload className="size-4" aria-hidden /> Mod einreichen</Link>
          <Button variant="secondary" size="sm" onClick={() => { setModal(true); setError(null); }}>
            <Plus className="size-4" aria-hidden /> {t("studio.draft.new")}
          </Button>
        </div>
      </div>

      {drafts.length === 0 ? (
        <EmptyState title="Keine Entwürfe." hint="Lege einen neuen Entwurf an (Demo-Simulation)." />
      ) : (
        <ul className="space-y-row-lg">
          {drafts.map((d) => (
            <Card as="li" key={d.id} className="p-pad-md">
              <div className="flex flex-wrap items-center gap-row-md">
                <Link href={`/studio/drafts/${d.id}`} className="text-fluid-base font-semibold hover:text-accent">{d.name}</Link>
                <DraftStateBadge state={d.state} />
                <ImportKindBadge importKind={d.importKind} />
                <Badge tone="neutral">{d.kind === "mod" ? "Mod" : "Modpack"}</Badge>
                <span className="ml-auto text-fluid-2xs text-ink-muted">aktualisiert {d.updatedAt}</span>
              </div>

              <p className="mt-row-sm max-w-prose text-fluid-sm text-ink-secondary">{d.summary}</p>
              {d.packageAsset && (
                <p className="mt-row-sm flex flex-wrap items-center gap-x-row-md gap-y-1 text-fluid-xs text-ink-secondary">
                  <span className="font-medium">Paket:</span> <span className="break-all">{d.packageAsset.filename}</span>
                  <Badge tone="success">lokal gespeichert</Badge>
                  <span>{(d.packageAsset.size / (1024 * 1024)).toFixed(1)} MB</span>
                </p>
              )}

              <div className="mt-row-md flex items-center gap-row-md">
                <span className="shrink-0 text-fluid-2xs uppercase tracking-wide text-ink-muted">{t("studio.draft.completion")}</span>
                <div className="flex-1"><ProgressBar value={d.completion} label={`${t("studio.draft.completion")}: ${d.name}`} /></div>
                <span className="text-fluid-xs font-medium text-ink-secondary">{d.completion}%</span>
              </div>

              <div className="mt-row-md flex flex-wrap items-center gap-row-md">
                {d.sections.filter((s) => !s.done).map((s) => (
                  <Badge key={s.key} tone="warning" title={s.missing.join(" · ")}>
                    {t("studio.draft.missing")}: <SectionKeyLabel sectionKey={s.key} />
                  </Badge>
                ))}
                <Link href={`/studio/drafts/${d.id}`} className={cx("ml-auto text-fluid-xs text-accent underline-offset-2 hover:underline")}>
                  Editor öffnen →
                </Link>
              </div>
            </Card>
          ))}
        </ul>
      )}

      <NewDraftModal open={modal} onClose={() => setModal(false)} error={error} onCreate={onCreate} />
    </div>
  );
}

function NewDraftModal({ open, onClose, error, onCreate }: {
  open: boolean; onClose: () => void; error: string | null;
  onCreate: (name: string, kind: Draft["kind"], importKind: Draft["importKind"]) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Draft["kind"]>("mod");
  const [importKind, setImportKind] = useState<Draft["importKind"]>("native");

  return (
    <Modal open={open} onClose={onClose} title={t("studio.draft.new")}>
      <div className="space-y-row-lg">
        <Field label="Name" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Grubenlampe Plus 1.8" />
        </Field>
        <Field label="Art" required>
          <Select value={kind} onChange={(e) => setKind(e.target.value as Draft["kind"])}>
            <option value="mod">Mod</option>
            <option value="modpack">Modpack</option>
          </Select>
        </Field>
        <Field label="Herkunft" required hint="Import-Routen werden getrennt behandelt (Demo).">
          <Select value={importKind} onChange={(e) => setImportKind(e.target.value as Draft["importKind"])}>
            <option value="native">{t("studio.draft.native")}</option>
            <option value="normalized_import">{t("studio.draft.import")}</option>
          </Select>
        </Field>
        {error && <p className="text-fluid-sm text-danger" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t("common.cancel")}</Button>
          <Button variant="primary" onClick={() => onCreate(name, kind, importKind)}>{t("studio.draft.new")}</Button>
        </div>
      </div>
    </Modal>
  );
}
