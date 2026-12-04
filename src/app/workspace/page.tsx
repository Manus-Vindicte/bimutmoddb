"use client";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { LibraryView } from "@/ui/domain/workspace/library-view";

export default function WorkspacePage() {
  const { t } = useI18n();
  return (
    <SectionShell area="workspace" title={t("ws.title")}>
      <LibraryView />
    </SectionShell>
  );
}
