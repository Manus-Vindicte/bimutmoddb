"use client";
/** Kollektions-Detail: Mitgliederliste + "Projekt hinzufügen"-Modal (Demo-State). */
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { useDemoState } from "@/services/store";
import { collectionAddProject, collectionRemoveProject } from "@/services/workspace";
import { listProjectsByIds } from "@/services/catalog";
import type { ProjectSummary } from "@/contracts/project";
import { Badge, Button, Card, EmptyState, SectionHeading, buttonClass } from "@/ui/primitives";
import { ProjectCover } from "@/ui/media";
import { Plus, Trash2 } from "lucide-react";
import { AddProjectModal, IconButton, kindHref, kindLabel } from "./shared";

export function CollectionDetailView({ slug }: { slug: string }) {
  const { t } = useI18n();
  const state = useDemoState();
  const [addOpen, setAddOpen] = useState(false);

  const col = state.userCollections.find((c) => c.slug === slug);
  if (!col) {
    return (
      <EmptyState
        title="Kollektion nicht gefunden."
        hint="Die Demo-Kollektionen leben im lokalen Demo-State. Vielleicht wurde die Demo zurückgesetzt?"
        action={<Link href="/workspace/collections" className={buttonClass("secondary", "sm")}>Zurück zu den Kollektionen</Link>}
      />
    );
  }

  const members = col.projectIds
    .map((id) => listProjectsByIds([id])[0])
    .filter((p): p is ProjectSummary => !!p);

  return (
    <div>
      <SectionHeading
        title={col.name}
        sub={col.description || "Ohne Beschreibung."}
        action={
          <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden /> {t("ws.col.addProject")}
          </Button>
        }
      />

      <div className="mb-gap-card flex flex-wrap items-center gap-row-md text-fluid-xs text-ink-muted">
        <Link href="/workspace/collections" className={buttonClass("ghost", "sm")}>← {t("ws.collections")}</Link>
        <Badge tone={col.visibility === "public" ? "success" : "neutral"}>
          {col.visibility === "public" ? t("ws.col.public") : t("ws.col.private")}
        </Badge>
        <span>{members.length} {members.length === 1 ? "Mitglied" : "Mitglieder"}</span>
        <span>angelegt {col.createdAt} · aktualisiert {col.updatedAt}</span>
        <span>Kuratiert von @{col.ownerHandle}</span>
      </div>

      {members.length === 0 ? (
        <EmptyState
          title="Diese Kollektion ist noch leer."
          hint="Füge Projekte aus dem Katalog hinzu — sie erscheinen hier als Mitglieder."
        />
      ) : (
        <Card className="divide-y divide-border">
          <ul aria-label="Mitglieder">
            {members.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-row-md p-pad-sm">
                <Link href={`${kindHref(p.kind)}/${p.slug}`} className="w-16 shrink-0" aria-label={p.name}>
                  <ProjectCover hue={p.coverHue} label={p.name} variant="compact" />
                </Link>
                <div className="min-w-40 flex-1">
                  <Link href={`${kindHref(p.kind)}/${p.slug}`} className="font-medium text-fluid-sm hover:text-accent">{p.name}</Link>
                  <p className="text-fluid-2xs text-ink-muted">{kindLabel(p.kind)} · {p.downloads.toLocaleString("de-DE")} Downloads</p>
                </div>
                <IconButton
                  label={`${p.name} aus Kollektion entfernen`}
                  danger
                  onClick={() => collectionRemoveProject(col.id, p.id)}
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <AddProjectModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={t("ws.col.addProject")}
        excludeIds={col.projectIds}
        emptyHint="Alle Katalog-Projekte sind bereits Mitglieder dieser Kollektion."
        onAdd={(projectId) => collectionAddProject(col.id, projectId)}
      />
    </div>
  );
}
