"use client";
/** Teams im Creator Hub. */
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { TeamsView } from "@/ui/domain/studio/teams";

export default function StudioTeamsPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="studio" title={t("studio.teams")}>
      <TeamsView />
    </SectionShell>
  );
}
