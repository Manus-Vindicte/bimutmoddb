"use client";
/** Admin: Moderations-Queue — offene Meldungen nach Queue-Priorität (high zuerst). */
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { RoleHint, ReportsBoard } from "@/ui/domain/admin";

export default function AdminModerationPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="admin" title={t("admin.moderation")}>
      <div className="space-y-gap-card">
        <RoleHint />
        <ReportsBoard queueOnly />
      </div>
    </SectionShell>
  );
}
