/**
 * Gemeinsamer Cross-Vertrag für Online-Pairing & Post-Sync zwischen Bismut ModDB
 * und dem Bismut Launcher (fail-closed solange Web-Auth & DB nicht konfiguriert sind).
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/services/db";
import { resolveVerifiedAccountId } from "@/services/web-session";

export const LauncherPairExchangeSchema = z.object({
  code: z.string().trim().min(4).max(256),
  deviceName: z.string().trim().min(1).max(120).optional(),
});

export const LauncherSyncProjectionSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.string().trim().min(1),
  profiles: z.array(z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1),
    kind: z.string().trim().min(1),
  })),
  instances: z.array(z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1),
    profileId: z.string().trim().min(1),
    version: z.string().trim().min(1),
    packId: z.string().trim().min(1).nullable().optional(),
    state: z.string().trim().min(1),
    modCount: z.number().int().nonnegative(),
  })),
  installedMods: z.array(z.object({
    modId: z.union([z.number().int().positive(), z.string().trim().min(1)]),
    version: z.string().trim().min(1).nullable().optional(),
    packId: z.string().trim().min(1).nullable().optional(),
    instanceId: z.string().trim().min(1),
    state: z.string().trim().min(1),
  })),
});

export const LauncherPendingActionSchema = z.object({
  requestId: z.string().trim().min(1),
  type: z.enum(["install_mod", "sync_pack"]),
  modId: z.number().int().positive(),
  version: z.string().trim().min(1).optional(),
  targetProfileId: z.string().trim().min(1).optional(),
  targetInstanceId: z.string().trim().min(1).optional(),
  createdAt: z.string().trim().min(1),
});

export const LauncherSyncAckSchema = z.object({
  requestId: z.string().trim().min(1).max(128),
  status: z.enum(["applied", "rejected", "failed"]),
  targetProfileId: z.string().trim().min(1).max(128).optional(),
  targetInstanceId: z.string().trim().min(1).max(128).optional(),
});

/** Fail-closed Guard für Online-Sync-Endpunkte ohne aktive Web-Auth & DB. */
export async function checkOnlineSyncAvailability(request: Request): Promise<NextResponse> {
  const pool = getPool();
  const accountId = await resolveVerifiedAccountId(request);
  if (!pool || !accountId) {
    return NextResponse.json(
      {
        error: "Online-Sync erfordert eine verifizierte Bismut-Web-Session und aktive Datenbankverbindung.",
        code: "online_sync_unconfigured",
        status: "unpaired",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json(
    {
      error: "Online-Sync-Persistenz ist noch nicht implementiert.",
      code: "online_sync_unconfigured",
      status: "unpaired",
    },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

export async function parseJsonBody<T>(request: Request, schema: z.ZodType<T>): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  try {
    const raw = await request.json();
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Ungültiger Payload für den Launcher-Sync-Vertrag." },
          { status: 400, headers: { "Cache-Control": "no-store" } },
        ),
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Erwartet wird gültiges JSON." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }
}
