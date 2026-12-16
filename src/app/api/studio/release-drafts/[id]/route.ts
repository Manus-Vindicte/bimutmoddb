import { releaseDraftHandlers } from "@/services/release-draft-api";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return releaseDraftHandlers.getOwnById(request, id);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return releaseDraftHandlers.syncOwn(request, id);
}
