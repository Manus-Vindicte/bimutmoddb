import { DraftEditor } from "@/ui/domain/studio/draft-editor";
import { SectionShell } from "@/ui/shell/shells";

/** Draft-Editor: dynamische Route mit Server-Wrapper (Param) + Client-Editor. */
export default async function StudioDraftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <SectionShell area="studio" title="Entwurf bearbeiten">
      <DraftEditor draftId={id} />
    </SectionShell>
  );
}
