"use client";
/** Drafts-Liste im Creator Hub. */
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { DraftsList } from "@/ui/domain/studio/drafts";

export default function StudioDraftsPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="studio" title={t("studio.drafts")}>
      <DraftsList />
    </SectionShell>
  );
}
