import { notFound } from "next/navigation";
import { getProjectDetail } from "@/services/catalog";
import { ProjectDetailView } from "@/ui/domain/project-detail";

export default async function CollectionDetailPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { slug } = await params;
  const { tab } = await searchParams;
  const res = getProjectDetail(slug, "collection");
  if (!res.ok) notFound();
  return <ProjectDetailView slug={slug} kind="collection" tab={tab} />;
}
