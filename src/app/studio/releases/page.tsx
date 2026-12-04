"use client";
/** Releases-Liste im Creator Hub. */
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { ReleasesList } from "@/ui/domain/studio/releases";

export default function StudioReleasesPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="studio" title={t("studio.releases")}>
      <ReleasesList />
    </SectionShell>
  );
}
