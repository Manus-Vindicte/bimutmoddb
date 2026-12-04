"use client";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { ModpacksView } from "@/ui/domain/workspace/modpacks-view";

export default function WorkspaceModpacksPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="workspace" title={t("ws.modpacks")}>
      <ModpacksView />
    </SectionShell>
  );
}
