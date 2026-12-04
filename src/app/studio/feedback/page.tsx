"use client";
/** Feedback (Reviews auf Creator-Projekte) im Creator Hub. */
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { FeedbackView } from "@/ui/domain/studio/feedback";

export default function StudioFeedbackPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="studio" title={t("studio.feedback")}>
      <FeedbackView />
    </SectionShell>
  );
}
