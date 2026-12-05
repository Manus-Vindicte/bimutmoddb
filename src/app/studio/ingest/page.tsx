"use client";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { ModIntake } from "@/ui/domain/studio/mod-intake";

export default function ModIngestPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="studio" title="Mod einreichen">
      <ModIntake backLabel={t("studio.drafts")} />
    </SectionShell>
  );
}
