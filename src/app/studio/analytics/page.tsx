"use client";
/** Analytics (privat) im Creator Hub. */
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { AnalyticsView } from "@/ui/domain/studio/analytics";

export default function StudioAnalyticsPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="studio" title={t("studio.analytics")}>
      <AnalyticsView />
    </SectionShell>
  );
}
