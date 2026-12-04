"use client";
/** Projekt-Aktionen: Bibliothek, Download-Simulation, Meldung (Client). */
import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import * as workspace from "@/services/workspace";
import { useDemoState } from "@/services/store";
import { Button } from "@/ui/primitives";
import { ReportModal } from "@/ui/domain/community";
import { BookmarkPlus, BookmarkCheck, Download, Flag, Check } from "lucide-react";

export function ProjectActions({ projectId, name }: { projectId: string; name: string }) {
  const { t } = useI18n();
  const state = useDemoState();
  const [report, setReport] = useState(false);
  const [dlNote, setDlNote] = useState(false);
  const inLib = state.library.some((e) => e.projectId === projectId);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant={inLib ? "secondary" : "primary"}
        onClick={() => (inLib ? workspace.removeFromLibrary(projectId) : workspace.addToLibrary(projectId))}
      >
        {inLib ? <BookmarkCheck className="size-4" aria-hidden /> : <BookmarkPlus className="size-4" aria-hidden />}
        {inLib ? t("project.inLibrary") : t("project.addLibrary")}
      </Button>
      <Button size="sm" variant="secondary" onClick={() => { setDlNote(true); window.setTimeout(() => setDlNote(false), 2200); }}>
        <Download className="size-4" aria-hidden /> {t("project.downloadSim")}
      </Button>
      <Button size="sm" variant="quiet" onClick={() => setReport(true)}>
        <Flag className="size-3.5" aria-hidden /> {t("review.report")}
      </Button>
      {dlNote && <span className="inline-flex items-center gap-1 text-fluid-2xs text-success"><Check className="size-3" /> {t("project.downloadNote")}</span>}
      <ReportModal
        open={report}
        onClose={() => setReport(false)}
        subject={{ kind: "project", subjectId: projectId, subjectLabel: name }}
      />
    </div>
  );
}
