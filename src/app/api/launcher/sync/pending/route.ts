import { checkOnlineSyncAvailability } from "@/services/launcher-sync";

export async function GET(request: Request) {
  return checkOnlineSyncAvailability(request);
}
