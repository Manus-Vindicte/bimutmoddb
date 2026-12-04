"use client";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { CollectionsView } from "@/ui/domain/workspace/collections-view";

export default function WorkspaceCollectionsPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="workspace" title={t("ws.collections")}>
      <CollectionsView />
    </SectionShell>
  );
}
