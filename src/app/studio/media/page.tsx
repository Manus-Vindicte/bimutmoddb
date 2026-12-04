"use client";
/** Medien-Seite im Creator Hub. */
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { MediaView } from "@/ui/domain/studio/media-view";

export default function StudioMediaPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="studio" title={t("studio.media")}>
      <MediaView />
    </SectionShell>
  );
}
