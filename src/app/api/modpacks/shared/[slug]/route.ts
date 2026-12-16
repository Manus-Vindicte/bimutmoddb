import { modpackManifestHandlers } from "@/services/modpack-manifest-api";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return modpackManifestHandlers.getSharedBySlug(slug);
}
