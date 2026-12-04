import { ReleaseDetailView } from "@/ui/domain/studio/release-detail";
import { SectionShell } from "@/ui/shell/shells";

/** Release-Detail: dynamische Route mit Server-Wrapper (Param) + Client-View. */
export default async function StudioReleasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <SectionShell area="studio" title="Release-Detail">
      <ReleaseDetailView releaseId={id} />
    </SectionShell>
  );
}
