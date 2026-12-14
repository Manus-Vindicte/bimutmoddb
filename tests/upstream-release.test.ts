/** Upstream-Readback (PT-BMD-011): Spiegel-Match, Zustände, Endpunkt-Vertrag. */
import { describe, expect, it } from "vitest";
import { err, ok } from "@/contracts/common";
import type { UpstreamReleaseCheck } from "@/contracts/upstream-release";
import { confirmationState, matchUpstreamRelease } from "@/services/upstream-release";
import { createReleaseStatusHandler } from "@/services/upstream-release-api";

const RELEASES = [{ id: 11, version: "1.6.0" }, { id: 10, version: "1.5.2" }];

const CHECK: UpstreamReleaseCheck = {
  modId: 13423,
  version: "1.0.0",
  state: "published_verified",
  releaseId: 5,
  sourceUrl: "https://mods.vintagestory.at/mod/13423",
  checkedAt: "2026-12-14T00:00:00.000Z",
  detail: "Test",
};

describe("Upstream-Release-Abgleich", () => {
  it("erkennt nur das spiegelgleiche Versionspaar", () => {
    expect(matchUpstreamRelease(RELEASES, "1.6.0")?.id).toBe(11);
    expect(matchUpstreamRelease(RELEASES, " 1.6.0 ")?.id).toBe(11);
    expect(matchUpstreamRelease(RELEASES, "1.6")).toBeNull();
    expect(matchUpstreamRelease(RELEASES, "")).toBeNull();
  });

  it("trennt Entwurf, eingereicht-ausstehend und offiziell bestaetigt", () => {
    expect(confirmationState(true, false)).toBe("published_verified");
    expect(confirmationState(true, true)).toBe("published_verified");
    expect(confirmationState(false, true)).toBe("submitted_pending");
    expect(confirmationState(false, false)).toBe("draft");
  });
});

describe("Release-Status-Endpunkt", () => {
  it("lehnt ungueltige Mod-ID und Version ab", async () => {
    const handler = createReleaseStatusHandler({ lookup: async () => ok(CHECK) });
    expect((await handler(new Request("http://localhost/api/studio/release-status?modId=abc&version=1.0.0"))).status).toBe(400);
    expect((await handler(new Request("http://localhost/api/studio/release-status?modId=13423"))).status).toBe(400);
  });

  it("bildet Upstream-Fehler auf HTTP-Status ab", async () => {
    const handler = createReleaseStatusHandler({ lookup: async () => err("not_found", "Mod nicht gefunden.") });
    expect((await handler(new Request("http://localhost/api/studio/release-status?modId=999999&version=1.0.0"))).status).toBe(404);
  });

  it("liefert den belegten Status inklusive Release-ID", async () => {
    const handler = createReleaseStatusHandler({ lookup: async () => ok(CHECK) });
    const response = await handler(new Request("http://localhost/api/studio/release-status?modId=13423&version=1.0.0"));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.check.releaseId).toBe(5);
    expect(body.check.state).toBe("published_verified");
  });
});
