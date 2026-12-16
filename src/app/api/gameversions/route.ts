import {
  checkLauncherRateLimit,
  getLauncherGameVersions,
  launcherErrorResponse,
  launcherSuccessResponse,
} from "@/services/launcher-moddb-api";

export async function GET(request: Request) {
  const guard = checkLauncherRateLimit(request, "gameversions");
  if (!guard.ok) return launcherErrorResponse(guard.error);

  const result = await getLauncherGameVersions();
  if (!result.ok) return launcherErrorResponse(result.error);
  return launcherSuccessResponse(result.data, "public, max-age=300");
}
