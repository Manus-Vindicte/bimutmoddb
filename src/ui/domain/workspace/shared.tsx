"use client";
/** Gemeinsame Bausteine des persönlichen Workspace (Library, Collections, Builder). */
import { useEffect, useState, type FormEvent } from "react";
import { listCatalog } from "@/services/catalog";
import type { ModpackDraft, ConflictKind } from "@/contracts/workspace";
import type { ProjectKind } from "@/contracts/project";
import { Badge, Button, buttonClass, Field, Select, cx } from "@/ui/primitives";
import { Modal } from "@/ui/interactive";

export function kindLabel(kind: ProjectKind): string {
  return kind === "mod" ? "Mod" : kind === "modpack" ? "Modpack" : "Kollektion";
}

export function kindHref(kind: ProjectKind): string {
  return kind === "mod" ? "/mods" : kind === "modpack" ? "/modpacks" : "/collections";
}

/** Zustands-Badge der Builder-Entwürfe (deutsche Demo-Texte, inline). */
export function DraftStateBadge({ state }: { state: ModpackDraft["state"] }) {
  const map: Record<ModpackDraft["state"], { label: string; tone: "neutral" | "warning" | "success" | "info" }> = {
    draft: { label: "Entwurf", tone: "neutral" },
    validated_with_warnings: { label: "Validiert mit Hinweisen", tone: "warning" },
    ready: { label: "Bereit", tone: "success" },
    handoff_simulated: { label: "Handoff simuliert", tone: "info" },
  };
  const { label, tone } = map[state];
  return <Badge tone={tone}>{label}</Badge>;
}

export function conflictKindLabel(kind: ConflictKind): string {
  return kind === "duplicate_module" ? "Doppeltes Modul" : kind === "incompatibility" ? "Unverträglichkeit" : "Fehlende Abhängigkeit";
}

/**
 * "Projekt hinzufügen"-Modal über den ganzen Katalog
 * (listCatalog({pageSize: 999})); bereits enthaltene Projekte werden gefiltert.
 */
export function AddProjectModal({
  open, onClose, title, excludeIds, onAdd, emptyHint,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  excludeIds?: string[];
  onAdd: (projectId: string) => void;
  emptyHint: string;
}) {
  const [sel, setSel] = useState("");
  const res = listCatalog({ pageSize: 999, sort: "alphabetical" });
  const available = (res.ok ? res.data.items : []).filter((p) => !excludeIds?.includes(p.id));

  useEffect(() => {
    if (open) setSel("");
  }, [open]);

  if (!open) return null;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!sel) return;
    onAdd(sel);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={title}>
      {available.length === 0 ? (
        <p className="text-fluid-sm text-ink-secondary">{emptyHint}</p>
      ) : (
        <form onSubmit={submit}>
          <Field label="Projekt" required>
            <Select value={sel} onChange={(e) => setSel(e.target.value)} aria-label="Projekt wählen">
              <option value="" disabled>Projekt wählen…</option>
              {available.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({kindLabel(p.kind)})
                </option>
              ))}
            </Select>
          </Field>
          <div className="mt-row-lg flex justify-end gap-row-md">
            <Button variant="ghost" type="button" onClick={onClose}>Abbrechen</Button>
            <Button variant="primary" type="submit" disabled={!sel}>Hinzufügen</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/** Ikonischer Ghost-Button mit aria-label (Zugänglichkeit für Icon-Aktionen). */
export function IconButton({
  label, onClick, disabled, danger, children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cx(
        "rounded-md p-1.5 text-ink-secondary hover:bg-surface-raised hover:text-ink",
        "disabled:opacity-40 disabled:pointer-events-none",
        danger && "hover:text-danger",
      )}
    >
      {children}
    </button>
  );
}

export const linkQuietClass = buttonClass("quiet", "sm");
