"use client";
/** Studio-Übersicht (Creator Hub). */
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { StudioOverview } from "@/ui/domain/studio/overview";

export default function StudioPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="studio" title={t("studio.title")}>
      <StudioOverview />
    </SectionShell>
  );
}
