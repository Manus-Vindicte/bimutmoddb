import { checkOnlineSyncAvailability, LauncherSyncProjectionSchema, parseJsonBody } from "@/services/launcher-sync";

export async function PUT(request: Request) {
  const parsed = await parseJsonBody(request, LauncherSyncProjectionSchema);
  if (!parsed.ok) return parsed.response;
  return checkOnlineSyncAvailability(request);
}
