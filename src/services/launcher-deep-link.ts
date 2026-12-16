/**
 * Gemeinsamer Deep-Link-Vertrag (`bismut://`) zwischen Bismut ModDB Web
 * und dem nativen Bismut Launcher. Pure, client- & server-sichere Helfer.
 */

export const BISMUT_PAIRING_ORIGIN = "https://moddb.bismutsystem.com";

export interface InstallDeepLinkInput {
  modId: number;
  version?: string | null;
  releaseId?: number | null;
  profileId?: string | null;
  instanceId?: string | null;
  requestId?: string | null;
  modName?: string | null;
}

export function buildInstallDeepLink(input: InstallDeepLinkInput): string {
  if (!Number.isSafeInteger(input.modId) || input.modId < 1) {
    throw new Error("modId muss eine positive ganze Zahl sein.");
  }
  const params = new URLSearchParams();
  params.set("modId", String(input.modId));
  params.set("source", "moddb-web");
  if (input.version?.trim()) params.set("version", input.version.trim());
  if (typeof input.releaseId === "number" && Number.isSafeInteger(input.releaseId) && input.releaseId > 0) {
    params.set("releaseId", String(input.releaseId));
  }
  if (input.profileId?.trim()) params.set("profileId", input.profileId.trim());
  if (input.instanceId?.trim()) params.set("instanceId", input.instanceId.trim());
  if (input.requestId?.trim()) params.set("requestId", input.requestId.trim());
  if (input.modName?.trim()) params.set("modName", input.modName.trim().slice(0, 120));
  return `bismut://install?${params.toString()}`;
}

export function buildPairDeepLink(input: {
  code: string;
  origin?: string;
  requestId?: string | null;
}): string {
  const code = input.code.trim();
  if (!code) throw new Error("Pairing-Code darf nicht leer sein.");
  const origin = (input.origin ?? BISMUT_PAIRING_ORIGIN).trim();
  if (origin !== BISMUT_PAIRING_ORIGIN) {
    throw new Error(`Ungültiger Pairing-Origin: nur ${BISMUT_PAIRING_ORIGIN} erlaubt.`);
  }
  const params = new URLSearchParams();
  params.set("code", code);
  params.set("origin", origin);
  if (input.requestId?.trim()) params.set("requestId", input.requestId.trim());
  return `bismut://pair?${params.toString()}`;
}

export function buildSyncDeepLink(input: { requestId?: string | null } = {}): string {
  const params = new URLSearchParams();
  params.set("source", "moddb-web");
  if (input.requestId?.trim()) params.set("requestId", input.requestId.trim());
  return `bismut://sync?${params.toString()}`;
}
