import {
  checkLauncherRateLimit,
  getLauncherModDetail,
  launcherErrorResponse,
  launcherSuccessResponse,
} from "@/services/launcher-moddb-api";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = checkLauncherRateLimit(request, "mod-detail");
  if (!guard.ok) return launcherErrorResponse(guard.error);

  const { id } = await params;
  const result = await getLauncherModDetail(id);
  if (!result.ok) return launcherErrorResponse(result.error);
  return launcherSuccessResponse(result.data, "public, max-age=120");
}
