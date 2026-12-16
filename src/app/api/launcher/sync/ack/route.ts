import { checkOnlineSyncAvailability, LauncherSyncAckSchema, parseJsonBody } from "@/services/launcher-sync";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, LauncherSyncAckSchema);
  if (!parsed.ok) return parsed.response;
  return checkOnlineSyncAvailability(request);
}
