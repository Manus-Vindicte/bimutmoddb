"use client";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { NotificationsView } from "@/ui/domain/workspace/notifications-view";

export default function WorkspaceNotificationsPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="workspace" title={t("ws.notifications")}>
      <NotificationsView />
    </SectionShell>
  );
}
