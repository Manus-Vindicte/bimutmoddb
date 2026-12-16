/**
 * API-Logik für teilbare Modpack-Manifeste:
 * - Eigentümerzugriffe verlangen eine verifizierte Bismut-Web-Session (401 sonst).
 * - Ausdrücklich freigegebene Manifeste (`visibility === "shared"`) sind read-only
 *   über `shareSlug` abrufbar, ohne `ownerAccountId` preiszugeben.
 * - Ohne PostgreSQL-Verbindung antwortet jeder Pfad fail-closed mit 503.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  computeManifestSha256,
  CreateModpackManifestSchema,
  UpdateManifestVisibilitySchema,
  type SharedModpackManifestView,
} from "@/contracts/modpack-manifest";
import { getPool } from "@/services/db";
import {
  createModpackManifestRepository,
  ModpackManifestStorageUnavailableError,
  type ModpackManifestRepository,
} from "@/services/modpack-manifest-repository";
import { resolveVerifiedAccountId } from "@/services/web-session";

interface ManifestRouteDeps {
  resolveAccountId: (request: Request) => Promise<string | null>;
  repository: ModpackManifestRepository;
}

function generateShareSlug(): string {
  return randomBytes(9).toString("base64url");
}

function storageUnavailableResponse() {
  return NextResponse.json(
    { error: "Modpack-Manifest-Speicher nicht konfiguriert." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

export function createModpackManifestHandlers({ resolveAccountId, repository }: ManifestRouteDeps) {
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
      const manifests = await repository.listByOwner(auth.accountId);
      return NextResponse.json({ manifests }, { status: 200, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ModpackManifestStorageUnavailableError) return storageUnavailableResponse();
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

    const parsed = CreateModpackManifestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Ungültiges Modpack-Manifest." }, { status: 400 });
    }

    const { visibility, payload } = parsed.data;
    const manifestHash = computeManifestSha256(payload);
    const shareSlug = visibility === "shared" ? generateShareSlug() : null;

    try {
      const manifest = await repository.create({
        id: randomUUID(),
        ownerAccountId: auth.accountId,
        visibility,
        shareSlug,
        manifestHash,
        payload,
      });
      return NextResponse.json({ manifest }, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ModpackManifestStorageUnavailableError) return storageUnavailableResponse();
      throw error;
    }
  }

  async function getOwnById(request: Request, id: string) {
    const auth = await requireOwner(request);
    if ("response" in auth) return auth.response;
    if (!id.trim()) return NextResponse.json({ error: "Ungültige Manifest-ID." }, { status: 400 });
    try {
      const manifest = await repository.getByIdForOwner(id.trim(), auth.accountId);
      if (!manifest) return NextResponse.json({ error: "Manifest nicht gefunden." }, { status: 404 });
      return NextResponse.json({ manifest }, { status: 200, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ModpackManifestStorageUnavailableError) return storageUnavailableResponse();
      throw error;
    }
  }

  async function patchOwnVisibility(request: Request, id: string) {
    const auth = await requireOwner(request);
    if ("response" in auth) return auth.response;
    if (!id.trim()) return NextResponse.json({ error: "Ungültige Manifest-ID." }, { status: 400 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Ungültiger JSON-Body." }, { status: 400 });
    }

    const parsed = UpdateManifestVisibilitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Ungültige Sichtbarkeit." }, { status: 400 });
    }

    const nextVisibility = parsed.data.visibility;
    const nextShareSlug = nextVisibility === "shared" ? generateShareSlug() : null;

    try {
      const manifest = await repository.updateVisibility(id.trim(), auth.accountId, nextVisibility, nextShareSlug);
      if (!manifest) return NextResponse.json({ error: "Manifest nicht gefunden." }, { status: 404 });
      return NextResponse.json({ manifest }, { status: 200, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ModpackManifestStorageUnavailableError) return storageUnavailableResponse();
      throw error;
    }
  }

  async function getSharedBySlug(slug: string) {
    const normalized = slug.trim();
    if (!/^[A-Za-z0-9_-]{6,64}$/.test(normalized)) {
      return NextResponse.json({ error: "Ungültiger Freigabe-Slug." }, { status: 400 });
    }
    try {
      const record = await repository.getSharedBySlug(normalized);
      if (!record || record.visibility !== "shared" || !record.shareSlug) {
        return NextResponse.json({ error: "Freigegebenes Manifest nicht gefunden." }, { status: 404 });
      }
      const view: SharedModpackManifestView = {
        id: record.id,
        visibility: "shared",
        shareSlug: record.shareSlug,
        manifestHash: record.manifestHash,
        payload: record.payload,
        updatedAt: record.updatedAt,
      };
      return NextResponse.json({ manifest: view }, { status: 200, headers: { "Cache-Control": "public, max-age=60" } });
    } catch (error) {
      if (error instanceof ModpackManifestStorageUnavailableError) return storageUnavailableResponse();
      throw error;
    }
  }

  return { listOwn, createOwn, getOwnById, patchOwnVisibility, getSharedBySlug };
}

export const modpackManifestHandlers = createModpackManifestHandlers({
  resolveAccountId: resolveVerifiedAccountId,
  repository: createModpackManifestRepository(getPool()),
});
