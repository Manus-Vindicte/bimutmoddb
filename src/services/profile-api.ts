/**
 * Profil-API-Logik (PT-BMD-010), getrennt vom Next-Route-Modul, damit die
 * Handler ohne Route-Export-Vertrag testbar sind.
 *
 * - Account-ID ausschliesslich aus der verifizierten Session (401 sonst).
 * - Nur `profileType` ("user" | "creator") ist schreibbar; keine Rollen,
 *   Grants, Moderations- oder Publikationsrechte.
 * - Ohne PostgreSQL-Konfiguration antwortet der Speicherpfad fail-closed 503.
 */
import { NextResponse } from "next/server";
import { ProfileTypeSchema } from "@/contracts/profile";
import { getPool } from "@/services/db";
import { createProfileRepository, ProfileStorageUnavailableError, type ProfileRepository } from "@/services/profile-repository";
import { resolveVerifiedAccountId } from "@/services/web-session";

interface ProfileRouteDeps {
  resolveAccountId: (request: Request) => Promise<string | null>;
  repository: ProfileRepository;
}

export function createProfileHandlers({ resolveAccountId, repository }: ProfileRouteDeps) {
  async function authorized(request: Request): Promise<{ accountId: string } | { response: NextResponse }> {
    const accountId = await resolveAccountId(request);
    if (!accountId) {
      return { response: NextResponse.json({ error: "Anmeldung erforderlich." }, { status: 401 }) };
    }
    return { accountId };
  }

  async function GET(request: Request) {
    const auth = await authorized(request);
    if ("response" in auth) return auth.response;
    try {
      const profile = await repository.get(auth.accountId);
      return NextResponse.json({ profile });
    } catch (error) {
      if (error instanceof ProfileStorageUnavailableError) {
        return NextResponse.json({ error: "Profil-Speicher nicht konfiguriert." }, { status: 503 });
      }
      throw error;
    }
  }

  async function PUT(request: Request) {
    const auth = await authorized(request);
    if ("response" in auth) return auth.response;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Ungültiger JSON-Body." }, { status: 400 });
    }
    const profileType = ProfileTypeSchema.safeParse(
      body && typeof body === "object" ? (body as { profileType?: unknown }).profileType : undefined,
    );
    if (!profileType.success) {
      return NextResponse.json({ error: "Ungültiger Profiltyp." }, { status: 400 });
    }

    try {
      const profile = await repository.upsert(auth.accountId, profileType.data);
      return NextResponse.json({ profile });
    } catch (error) {
      if (error instanceof ProfileStorageUnavailableError) {
        return NextResponse.json({ error: "Profil-Speicher nicht konfiguriert." }, { status: 503 });
      }
      throw error;
    }
  }

  return { GET, PUT };
}

export const profileHandlers = createProfileHandlers({
  resolveAccountId: resolveVerifiedAccountId,
  repository: createProfileRepository(getPool()),
});
