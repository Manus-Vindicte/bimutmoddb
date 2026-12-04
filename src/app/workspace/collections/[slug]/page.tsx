"use client";
import { useParams } from "next/navigation";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { CollectionDetailView } from "@/ui/domain/workspace/collection-detail-view";

export default function WorkspaceCollectionDetailPage() {
  const params = useParams<{ slug: string }>();
  const { t } = useI18n();
  return (
    <SectionShell area="workspace" title={t("ws.collections")}>
      <CollectionDetailView slug={params.slug} />
    </SectionShell>
  );
}
