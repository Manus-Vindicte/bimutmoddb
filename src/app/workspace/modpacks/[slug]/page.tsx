"use client";
import { useParams } from "next/navigation";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { BuilderDetailView } from "@/ui/domain/workspace/builder-detail-view";

export default function WorkspaceModpackDetailPage() {
  const params = useParams<{ slug: string }>();
  const { t } = useI18n();
  return (
    <SectionShell area="workspace" title={t("ws.modpacks")}>
      <BuilderDetailView slug={params.slug} />
    </SectionShell>
  );
}
