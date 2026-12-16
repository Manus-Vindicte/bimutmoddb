import { checkOnlineSyncAvailability, LauncherPairExchangeSchema, parseJsonBody } from "@/services/launcher-sync";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, LauncherPairExchangeSchema);
  if (!parsed.ok) return parsed.response;
  return checkOnlineSyncAvailability(request);
}
