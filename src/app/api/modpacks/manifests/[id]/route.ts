import { modpackManifestHandlers } from "@/services/modpack-manifest-api";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return modpackManifestHandlers.getOwnById(request, id);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return modpackManifestHandlers.patchOwnVisibility(request, id);
}
