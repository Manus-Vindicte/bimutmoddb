"use client";
/** Bibliothek: angelegte Projekte, anpinnen, entfernen (Demo-State). */
import Link from "next/link";
import { useI18n } from "@/i18n/I18nProvider";
import { useDemoState } from "@/services/store";
import { removeFromLibrary, togglePin } from "@/services/workspace";
import { listProjectsByIds } from "@/services/catalog";
import type { ProjectSummary } from "@/contracts/project";
import { EmptyState, buttonClass } from "@/ui/primitives";
import { FluidReveal, SpotlightBox } from "@/ui/motion";
import { ProjectCover } from "@/ui/media";
import { Pin, PinOff, Trash2 } from "lucide-react";
import { IconButton, kindHref, kindLabel } from "./shared";
import { KindBadge } from "@/ui/domain/project-card";

export function LibraryView() {
  const { t } = useI18n();
  const state = useDemoState();

  const byId = new Map(listProjectsByIds(state.library.map((e) => e.projectId)).map((p) => [p.id, p]));
  const rows = [...state.library]
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.addedAt.localeCompare(a.addedAt))
    .map((entry) => ({ entry, project: byId.get(entry.projectId) }))
    .filter((x): x is { entry: typeof x.entry; project: ProjectSummary } => !!x.project);

  if (rows.length === 0) {
    return (
      <EmptyState
        title={t("ws.library.empty")}
        hint="Projekte landen hier über die Schaltfläche „In meine Bibliothek“ auf ihrer Projektseite."
        action={<Link href="/mods" className={buttonClass("secondary", "sm")}>Zum Katalog</Link>}
      />
    );
  }

  return (
    <FluidReveal immediate>
      <ul className="space-y-row-md" aria-label="Bibliothek">
        {rows.map(({ entry, project }) => (
          <SpotlightBox as="li" key={entry.projectId} className="group flex flex-wrap items-center gap-row-md rounded-xl border border-border bg-surface p-pad-sm shadow-[var(--shadow-card)]">
            <Link href={`${kindHref(project.kind)}/${project.slug}`} className="w-20 shrink-0 overflow-hidden rounded-md" aria-label={project.name}>
              <ProjectCover hue={project.coverHue} label={project.name} variant="compact" />
            </Link>
            <div className="min-w-48 flex-1">
              <div className="flex flex-wrap items-center gap-row-sm">
                <Link href={`${kindHref(project.kind)}/${project.slug}`} className="font-semibold text-fluid-base transition-colors group-hover:text-accent">
                  {project.name}
                </Link>
                <KindBadge kind={project.kind} />
                {entry.pinned && <span className="inline-flex items-center gap-1 text-fluid-2xs font-medium text-accent"><Pin className="size-3" aria-hidden />angeheftet</span>}
              </div>
              <p className="mt-0.5 line-clamp-1 text-fluid-xs text-ink-secondary">{project.summary}</p>
              <p className="text-fluid-2xs text-ink-muted">{kindLabel(project.kind)} · hinzugefügt {entry.addedAt}</p>
            </div>
            <div className="flex items-center gap-row-sm">
              <IconButton
                label={entry.pinned ? t("ws.unpin") : t("ws.pin")}
                onClick={() => togglePin(entry.projectId)}
              >
                {entry.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
              </IconButton>
              <IconButton
                label={`${project.name} ${t("ws.remove")}`}
                danger
                onClick={() => removeFromLibrary(entry.projectId)}
              >
                <Trash2 className="size-4" />
              </IconButton>
            </div>
          </SpotlightBox>
        ))}
      </ul>
    </FluidReveal>
  );
}
