import {
  checkLauncherRateLimit,
  getLauncherComments,
  launcherErrorResponse,
  launcherSuccessResponse,
} from "@/services/launcher-moddb-api";

export async function GET(request: Request, { params }: { params: Promise<{ assetid: string }> }) {
  const guard = checkLauncherRateLimit(request, "comments");
  if (!guard.ok) return launcherErrorResponse(guard.error);

  const { assetid } = await params;
  const result = await getLauncherComments(assetid);
  if (!result.ok) return launcherErrorResponse(result.error);
  return launcherSuccessResponse(result.data, "public, max-age=120");
}
