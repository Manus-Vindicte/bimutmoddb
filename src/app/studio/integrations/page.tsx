"use client";
/** Integrationen im Creator Hub. */
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { IntegrationsView } from "@/ui/domain/studio/integrations";

export default function StudioIntegrationsPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="studio" title={t("studio.integrations")}>
      <IntegrationsView />
    </SectionShell>
  );
}
