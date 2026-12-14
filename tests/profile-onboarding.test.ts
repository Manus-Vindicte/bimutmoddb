/** Profil-Onboarding (PT-BMD-010): Session-Pflicht, zwei Profiltypen, keine Rechteerhöhung. */
import { describe, expect, it } from "vitest";
import { createProfileHandlers } from "@/services/profile-api";
import type { AccountProfile } from "@/contracts/profile";
import { ProfileStorageUnavailableError, type ProfileRepository } from "@/services/profile-repository";

function memoryRepository(): ProfileRepository & { rows: Map<string, AccountProfile> } {
  const rows = new Map<string, AccountProfile>();
  return {
    rows,
    async get(accountId) { return rows.get(accountId) ?? null; },
    async upsert(accountId, profileType) {
      const profile = { accountId, profileType, updatedAt: new Date().toISOString() };
      rows.set(accountId, profile);
      return profile;
    },
  };
}

function handlersWith(accountId: string | null, repository: ProfileRepository = memoryRepository()) {
  return {
    handlers: createProfileHandlers({ resolveAccountId: async () => accountId, repository }),
    repository,
  };
}

const getRequest = () => new Request("http://localhost/api/account/profile");
const putRequest = (body: unknown) => new Request("http://localhost/api/account/profile", {
  method: "PUT",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

describe("Profil-Onboarding", () => {
  it("gibt ohne verifizierte Session 401 zurück", async () => {
    const { handlers } = handlersWith(null);
    expect((await handlers.GET(getRequest())).status).toBe(401);
    expect((await handlers.PUT(putRequest({ profileType: "user" }))).status).toBe(401);
  });

  it("speichert beide Profiltypen für die Account-ID aus der Session", async () => {
    const { handlers, repository } = handlersWith("acc-1");
    const asRepo = repository as ReturnType<typeof memoryRepository>;

    const user = await handlers.PUT(putRequest({ profileType: "user" }));
    expect(user.status).toBe(200);
    expect(asRepo.rows.get("acc-1")?.profileType).toBe("user");

    const creator = await handlers.PUT(putRequest({ profileType: "creator" }));
    expect(creator.status).toBe(200);
    expect(asRepo.rows.get("acc-1")?.profileType).toBe("creator");

    const read = await handlers.GET(getRequest());
    expect(read.status).toBe(200);
    expect((await read.json()).profile.profileType).toBe("creator");
  });

  it("lehnt einen ungültigen Profiltyp ab", async () => {
    const { handlers, repository } = handlersWith("acc-1");
    const asRepo = repository as ReturnType<typeof memoryRepository>;
    expect((await handlers.PUT(putRequest({ profileType: "admin" }))).status).toBe(400);
    expect((await handlers.PUT(putRequest({}))).status).toBe(400);
    expect(asRepo.rows.size).toBe(0);
  });

  it("erhöht keine Rechte: Account-ID und Rollen aus dem Body werden ignoriert", async () => {
    const { handlers, repository } = handlersWith("acc-1");
    const asRepo = repository as ReturnType<typeof memoryRepository>;
    const response = await handlers.PUT(putRequest({
      accountId: "attacker",
      profileType: "creator",
      role: "moderator",
      grants: [{ projectId: "m1", role: "owner" }],
    }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(Object.keys(body.profile).sort()).toEqual(["accountId", "profileType", "updatedAt"]);
    expect(body.profile.accountId).toBe("acc-1");
    expect(asRepo.rows.get("attacker")).toBeUndefined();
    expect(asRepo.rows.get("acc-1")?.profileType).toBe("creator");
  });

  it("antwortet ohne Profil-Speicher fail-closed mit 503", async () => {
    const unavailable: ProfileRepository = {
      async get() { throw new ProfileStorageUnavailableError(); },
      async upsert() { throw new ProfileStorageUnavailableError(); },
    };
    const { handlers } = handlersWith("acc-1", unavailable);
    expect((await handlers.GET(getRequest())).status).toBe(503);
    expect((await handlers.PUT(putRequest({ profileType: "user" }))).status).toBe(503);
  });
});
