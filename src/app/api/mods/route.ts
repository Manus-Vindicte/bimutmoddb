import {
  checkLauncherRateLimit,
  launcherErrorResponse,
  launcherSuccessResponse,
  queryLauncherMods,
} from "@/services/launcher-moddb-api";

export async function GET(request: Request) {
  const guard = checkLauncherRateLimit(request, "mods");
  if (!guard.ok) return launcherErrorResponse(guard.error);

  const url = new URL(request.url);
  const result = await queryLauncherMods(url.searchParams);
  if (!result.ok) return launcherErrorResponse(result.error);
  return launcherSuccessResponse(result.data, "public, max-age=120");
}
