"use client";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { FollowingView } from "@/ui/domain/workspace/following-view";

export default function WorkspaceFollowingPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="workspace" title={t("ws.following")}>
      <FollowingView />
    </SectionShell>
  );
}
