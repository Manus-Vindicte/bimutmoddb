/**
 * Fail-closed API-Handler für private Release-Entwürfe.
 * Kein öffentlicher Lese-/Suchzugriff, kein Publish durch Sync, keine ZIP-Uploads.
 */
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { CreateReleaseDraftSchema, SyncReleaseDraftSchema } from "@/contracts/release-draft";
import { getPool } from "@/services/db";
import {
  createReleaseDraftRepository,
  ReleaseDraftStorageUnavailableError,
  type ReleaseDraftRepository,
} from "@/services/release-draft-repository";
import { resolveVerifiedAccountId } from "@/services/web-session";

interface ReleaseDraftRouteDeps {
  resolveAccountId: (request: Request) => Promise<string | null>;
  repository: ReleaseDraftRepository;
}

function storageUnavailable() {
  return NextResponse.json(
    { error: "Release-Entwurf-Speicher nicht konfiguriert." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

export function createReleaseDraftHandlers({ resolveAccountId, repository }: ReleaseDraftRouteDeps) {
  async function requireOwner(request: Request): Promise<{ accountId: string } | { response: NextResponse }> {
    const accountId = await resolveAccountId(request);
    if (!accountId) {
      return {
        response: NextResponse.json(
          { error: "Anmeldung erforderlich." },
          { status: 401, headers: { "Cache-Control": "no-store" } },
        ),
      };
    }
    return { accountId };
  }

  async function listOwn(request: Request) {
    const auth = await requireOwner(request);
    if ("response" in auth) return auth.response;
    try {
      const drafts = await repository.listByOwner(auth.accountId);
      return NextResponse.json({ drafts }, { status: 200, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ReleaseDraftStorageUnavailableError) return storageUnavailable();
      throw error;
    }
  }

  async function createOwn(request: Request) {
    const auth = await requireOwner(request);
    if ("response" in auth) return auth.response;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Ungültiger JSON-Body." }, { status: 400 });
    }

    const parsed = CreateReleaseDraftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Ungültiger Release-Entwurf." }, { status: 400 });
    }

    const data = parsed.data;
    if (data.externalModId !== null && !data.externalMappingVerified) {
      return NextResponse.json(
        { error: "Externe Mod-ID ist nur bei verifizierter Zuordnung zulässig." },
        { status: 400 },
      );
    }

    try {
      const existing = await repository.listByOwner(auth.accountId);
      const duplicate = existing.find((item) =>
        item.title.trim().toLowerCase() === data.title.toLowerCase()
        && item.version.trim().toLowerCase() === data.version.toLowerCase(),
      );
      if (duplicate) {
        return NextResponse.json(
          { error: "Ein Release-Entwurf mit diesem Titel und dieser Version existiert bereits." },
          { status: 409, headers: { "Cache-Control": "no-store" } },
        );
      }

      const draft = await repository.create({
        draftId: `draft_${randomUUID()}`,
        ownerAccountId: auth.accountId,
        title: data.title,
        version: data.version,
        changelog: data.changelog,
        gameVersions: data.gameVersions,
        packageSha256: data.packageSha256 ? data.packageSha256.toLowerCase() : null,
        externalModId: data.externalModId,
        externalMappingVerified: data.externalModId !== null && data.externalMappingVerified,
      });
      return NextResponse.json({ draft }, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ReleaseDraftStorageUnavailableError) return storageUnavailable();
      throw error;
    }
  }

  async function getOwnById(request: Request, draftId: string) {
    const auth = await requireOwner(request);
    if ("response" in auth) return auth.response;
    try {
      const draft = await repository.getByIdForOwner(draftId.trim(), auth.accountId);
      if (!draft) return NextResponse.json({ error: "Release-Entwurf nicht gefunden." }, { status: 404 });
      return NextResponse.json({ draft }, { status: 200, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ReleaseDraftStorageUnavailableError) return storageUnavailable();
      throw error;
    }
  }

  async function syncOwn(request: Request, draftId: string) {
    const auth = await requireOwner(request);
    if ("response" in auth) return auth.response;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Ungültiger JSON-Body." }, { status: 400 });
    }

    const parsed = SyncReleaseDraftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Sync akzeptiert nur Entwurfs-Metadaten (kein Publish, keine externen IDs)." },
        { status: 400 },
      );
    }

    try {
      if (parsed.data.expectedRevisionHash) {
        const current = await repository.getByIdForOwner(draftId.trim(), auth.accountId);
        if (!current) return NextResponse.json({ error: "Release-Entwurf nicht gefunden." }, { status: 404 });
        if (current.revisionHash.toLowerCase() !== parsed.data.expectedRevisionHash.toLowerCase()) {
          return NextResponse.json(
            {
              error: "Konkurrierende Änderung erkannt (Revision veraltet).",
              code: "revision_conflict",
              currentRevisionHash: current.revisionHash,
            },
            { status: 409, headers: { "Cache-Control": "no-store" } },
          );
        }
      }

      const draft = await repository.syncMetadata(draftId.trim(), auth.accountId, {
        title: parsed.data.title,
        version: parsed.data.version,
        changelog: parsed.data.changelog,
        gameVersions: parsed.data.gameVersions,
        packageSha256: parsed.data.packageSha256 === undefined
          ? undefined
          : parsed.data.packageSha256
            ? parsed.data.packageSha256.toLowerCase()
            : null,
      });
      if (!draft) return NextResponse.json({ error: "Release-Entwurf nicht gefunden." }, { status: 404 });
      return NextResponse.json({ draft }, { status: 200, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ReleaseDraftStorageUnavailableError) return storageUnavailable();
      throw error;
    }
  }

  return { listOwn, createOwn, getOwnById, syncOwn };
}

export const releaseDraftHandlers = createReleaseDraftHandlers({
  resolveAccountId: resolveVerifiedAccountId,
  repository: createReleaseDraftRepository(getPool()),
});
