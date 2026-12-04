"use client";
/** Admin: alle Meldungen (Fixtures + nutzergenerierte) mit Zustand und Aktionen. */
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { RoleHint, ReportsBoard } from "@/ui/domain/admin";

export default function AdminReportsPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="admin" title={t("admin.reports")}>
      <div className="space-y-gap-card">
        <RoleHint />
        <ReportsBoard />
      </div>
    </SectionShell>
  );
}
