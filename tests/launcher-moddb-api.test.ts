import { beforeEach, describe, expect, it, vi } from "vitest";
import { getVintageMod, resetVintageModdbCachesForTests } from "@/services/vintage-moddb";
import { resetLauncherRateLimitForTests } from "@/services/launcher-moddb-api";
import { GET as getModsRoute } from "@/app/api/mods/route";
import { GET as getModDetailRoute } from "@/app/api/mod/[id]/route";
import { GET as getGameVersionsRoute } from "@/app/api/gameversions/route";
import { GET as getCommentsRoute } from "@/app/api/comments/[assetid]/route";
import { buildInstallDeepLink, buildPairDeepLink, buildSyncDeepLink } from "@/services/launcher-deep-link";
import { POST as pairExchangeRoute } from "@/app/api/launcher/pair/exchange/route";
import { PUT as syncStateRoute } from "@/app/api/launcher/sync/state/route";
import { GET as syncPendingRoute } from "@/app/api/launcher/sync/pending/route";
import { POST as syncAckRoute } from "@/app/api/launcher/sync/ack/route";

const SAMPLE_MODS = [
  {
    modid: 1,
    assetid: 101,
    name: "Alpha Magic",
    summary: "Arcane spells",
    author: "Mage",
    urlalias: "alphamagic",
    modidstrs: ["alphamagic"],
    side: "both",
    type: "mod",
    logo: "https://moddbcdn.vintagestory.at/alpha.png",
    downloads: 1200,
    follows: 45,
    trendingpoints: 18,
    comments: 6,
    tags: ["Magic", "Utility"],
    lastreleased: "2026-12-10 12:00:00",
  },
  {
    modid: 2,
    assetid: 205,
    name: "Beta Pack",
    summary: "Coop pack",
    author: "Curator",
    urlalias: "betapack",
    modidstrs: ["betapack"],
    side: "client",
    type: "mod",
    logo: "https://evil.example.com/blocked.png",
    downloads: 5400,
    follows: 120,
    trendingpoints: 4,
    comments: 22,
    tags: ["Modpack", "Survival"],
    lastreleased: "2026-12-12 08:30:00",
  },
  {
    modid: 3,
    assetid: 150,
    name: "Gamma Server Helper",
    summary: "Admin utilities",
    author: "Ops",
    urlalias: "gammaserver",
    modidstrs: ["gammaserver"],
    side: "server",
    type: "other",
    logo: null,
    downloads: 800,
    follows: 12,
    trendingpoints: 30,
    comments: 2,
    tags: ["Server-Specific"],
    lastreleased: "2026-12-08 09:00:00",
  },
];

beforeEach(() => {
  vi.unstubAllGlobals();
  resetVintageModdbCachesForTests();
  resetLauncherRateLimitForTests();
});

describe("launcher read-only JSON API (/api/mods, /api/mod/[id], /api/gameversions, /api/comments/[assetid])", () => {
  it("lists, sorts, filters, paginates and classifies mods on GET /api/mods", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ statuscode: "200", mods: SAMPLE_MODS }), { status: 200 })),
    );

    const res = await getModsRoute(
      new Request("https://moddb.bismutsystem.com/api/mods?orderby=follows&orderdirection=desc&page=1&pageSize=2"),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    const body = await res.json();
    expect(body).toMatchObject({ total: 3, count: 3, page: 1, pageSize: 2 });
    expect(body.mods).toHaveLength(2);
    expect(body.mods[0]).toMatchObject({
      modid: 2,
      id: 2,
      assetid: 205,
      author: "Curator",
      authorname: "Curator",
      logo: null, // unsafe host filtered out
      contentKind: "modpack",
      formatId: "vs-modpack-manifest",
      follows: 120,
    });
    expect(body.mods[1]).toMatchObject({
      modid: 1,
      logo: "https://moddbcdn.vintagestory.at/alpha.png",
      contentKind: "mod",
      formatId: "vs-mod",
    });
    expect(JSON.stringify(body)).not.toContain("/media/");
  });

  it("filters by gameversion name, side, type, tags and search text cleanly", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes("/gameversions")) {
        return new Response(
          JSON.stringify({ statuscode: "200", gameversions: [{ tagid: 901, name: "1.21.5" }] }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ statuscode: "200", mods: SAMPLE_MODS }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await getModsRoute(
      new Request("https://moddb.bismutsystem.com/api/mods?text=Magic&gameversion=1.21.5&tags=Magic&side=both&type=mod"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(1);
    expect(body.mods[0].modid).toBe(1);
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes("gameversions%5B%5D=901"))).toBe(true);
  });

  it("returns 400 validation errors for invalid query parameters on /api/mods", async () => {
    const badPageSize = await getModsRoute(new Request("https://moddb.bismutsystem.com/api/mods?pageSize=200"));
    expect(badPageSize.status).toBe(400);

    const badOrder = await getModsRoute(new Request("https://moddb.bismutsystem.com/api/mods?orderby=secret_col"));
    expect(badOrder.status).toBe(400);
  });

  it("serves sanitized detail with direct https media and release URLs on GET /api/mod/[id]", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes("/api/mod/13423")) {
          return new Response(
            JSON.stringify({
              statuscode: "200",
              mod: {
                modid: 13423,
                assetid: 79284,
                name: "Alegacy Steamworks",
                summary: "Steam tech",
                text: '<p>Hello <script>alert(1)</script><img src="https://moddbcdn.vintagestory.at/screen.png" /></p>',
                author: "Tels",
                urlalias: "alegacysteamworks",
                logofile: "https://moddbcdn.vintagestory.at/logo.gif",
                homepageurl: "https://alegacy.online/",
                sourcecodeurl: "javascript:alert(1)",
                created: "2025-01-01 00:00:00",
                lastreleased: "2026-12-07 14:27:08",
                lastmodified: "2026-12-07 14:27:08",
                side: "both",
                type: "mod",
                downloads: 1000,
                follows: 50,
                trendingpoints: 10,
                comments: 4,
                tags: ["Technology"],
                releases: [
                  {
                    releaseid: 69977,
                    modversion: "2.1.0",
                    tags: ["1.22.1", "1.22.2"],
                    created: "2026-12-07 14:27:08",
                    mainfile: "https://moddbcdn.vintagestory.at/AlegacySteamworks.zip",
                    filename: "AlegacySteamworks.zip",
                    fileid: 145988,
                    downloads: 1067,
                    changelog: "<p>Release note</p>",
                  },
                ],
                screenshots: [
                  {
                    fileid: 138995,
                    mainfile: "https://moddbcdn.vintagestory.at/making.gif",
                    filename: "making.gif",
                    thumbnailfilename: "https://moddbcdn.vintagestory.at/making_thumb.gif",
                    created: "2026-11-14 19:50:28",
                  },
                ],
              },
            }),
            { status: 200 },
          );
        }
        return new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } });
      }),
    );

    const res = await getModDetailRoute(
      new Request("https://moddb.bismutsystem.com/api/mod/13423"),
      { params: Promise.resolve({ id: "13423" }) },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.mod).toMatchObject({
      modid: 13423,
      assetid: 79284,
      version: "2.1.0",
      latestVersion: "2.1.0",
      gameversions: ["1.22.1", "1.22.2"],
      supportedVersions: ["1.22.1", "1.22.2"],
      logo: "https://moddbcdn.vintagestory.at/logo.gif",
      homepageurl: "https://alegacy.online/",
      sourcecodeurl: null,
      created: "2025-01-01 00:00:00",
    });
    expect(body.mod.text).toContain("https://moddbcdn.vintagestory.at/screen.png");
    expect(body.mod.text).not.toContain("/media/");
    expect(body.mod.text).not.toContain("<script");
    expect(body.mod.releases[0]).toMatchObject({
      releaseid: 69977,
      modversion: "2.1.0",
      mainfile: "https://moddbcdn.vintagestory.at/AlegacySteamworks.zip",
      sha256: null,
    });
    expect(body.mod.screenshots[0]).toMatchObject({
      fileid: 138995,
      mainfile: "https://moddbcdn.vintagestory.at/making.gif",
    });

    const invalid = await getModDetailRoute(
      new Request("https://moddb.bismutsystem.com/api/mod/abc"),
      { params: Promise.resolve({ id: "abc" }) },
    );
    expect(invalid.status).toBe(400);
  });

  it("serves gameversions and asset comments and propagates 429 + Retry-After", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes("/gameversions")) {
          return new Response(
            JSON.stringify({ statuscode: "200", gameversions: [{ tagid: 1, name: "1.20.0" }, { tagid: 2, name: "1.21.5" }] }),
            { status: 200 },
          );
        }
        if (url.includes("/comments/79284")) {
          return new Response(
            JSON.stringify({
              statuscode: "200",
              comments: [{ commentid: 500, assetid: 79284, userid: 42, text: "<p>Nice</p>", created: "2026-12-12 00:00:00", lastmodified: null }],
            }),
            { status: 200 },
          );
        }
        return new Response("rate limit", { status: 429, headers: { "Retry-After": "45" } });
      }),
    );

    const gvRes = await getGameVersionsRoute(new Request("https://moddb.bismutsystem.com/api/gameversions"));
    expect(gvRes.status).toBe(200);
    const gvBody = await gvRes.json();
    expect(gvBody.gameversions.map((v: { name: string }) => v.name)).toEqual(["1.21.5", "1.20.0"]);

    const commentsRes = await getCommentsRoute(
      new Request("https://moddb.bismutsystem.com/api/comments/79284"),
      { params: Promise.resolve({ assetid: "79284" }) },
    );
    expect(commentsRes.status).toBe(200);
    const commentsBody = await commentsRes.json();
    expect(commentsBody.comments).toHaveLength(1);
    expect(commentsBody.comments[0]).toMatchObject({ commentid: 500, assetid: 79284 });

    const limitedRes = await getCommentsRoute(
      new Request("https://moddb.bismutsystem.com/api/comments/99999"),
      { params: Promise.resolve({ assetid: "99999" }) },
    );
    expect(limitedRes.status).toBe(429);
    expect(limitedRes.headers.get("retry-after")).toBe("45");
  });

  it("builds bismut:// deep-links and keeps online-sync routes fail-closed until auth & DB are configured", async () => {
    expect(buildInstallDeepLink({ modId: 13423, version: "2.1.0", releaseId: 69977, modName: "Alegacy Steamworks" }))
      .toBe("bismut://install?modId=13423&source=moddb-web&version=2.1.0&releaseId=69977&modName=Alegacy+Steamworks");

    expect(buildPairDeepLink({ code: "PAIR-1234", requestId: "req-1" }))
      .toBe("bismut://pair?code=PAIR-1234&origin=https%3A%2F%2Fmoddb.bismutsystem.com&requestId=req-1");
    expect(() => buildPairDeepLink({ code: "PAIR-1234", origin: "http://evil.local" })).toThrow();

    expect(buildSyncDeepLink({ requestId: "sync-9" })).toBe("bismut://sync?source=moddb-web&requestId=sync-9");

    const badExchange = await pairExchangeRoute(new Request("https://moddb.bismutsystem.com/api/launcher/pair/exchange", {
      method: "POST",
      body: JSON.stringify({ code: "x" }),
    }));
    expect(badExchange.status).toBe(400);

    const exchangeRes = await pairExchangeRoute(new Request("https://moddb.bismutsystem.com/api/launcher/pair/exchange", {
      method: "POST",
      body: JSON.stringify({ code: "VALID-CODE-123" }),
    }));
    expect(exchangeRes.status).toBe(503);
    expect(await exchangeRes.json()).toMatchObject({ code: "online_sync_unconfigured", status: "unpaired" });

    const stateRes = await syncStateRoute(new Request("https://moddb.bismutsystem.com/api/launcher/sync/state", {
      method: "PUT",
      body: JSON.stringify({
        schemaVersion: 1,
        generatedAt: "2026-12-16T10:00:00Z",
        profiles: [{ id: "p1", name: "Default", kind: "vanilla" }],
        instances: [{ id: "i1", name: "Main", profileId: "p1", version: "1.21.5", packId: null, state: "ready", modCount: 4 }],
        installedMods: [{ modId: 13423, version: "2.1.0", instanceId: "i1", state: "installed" }],
      }),
    }));
    expect(stateRes.status).toBe(503);

    const pendingRes = await syncPendingRoute(new Request("https://moddb.bismutsystem.com/api/launcher/sync/pending"));
    expect(pendingRes.status).toBe(503);

    const ackRes = await syncAckRoute(new Request("https://moddb.bismutsystem.com/api/launcher/sync/ack", {
      method: "POST",
      body: JSON.stringify({ requestId: "req-1", status: "applied", targetProfileId: "p1", targetInstanceId: "i1" }),
    }));
    expect(ackRes.status).toBe(503);
  });

  it("resolves relative ModDB mainfile paths via fileid fallback to https://mods.vintagestory.at/download?fileid=...", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes("/api/mod/11626")) {
          return new Response(
            JSON.stringify({
              statuscode: "200",
              mod: {
                modid: 11626,
                assetid: 68031,
                name: "NewfiesPlayerList",
                summary: "Player list",
                text: "<p>Player list mod</p>",
                author: "Newfie",
                urlalias: "newfiesplayerlist",
                side: "client",
                type: "mod",
                downloads: 500,
                follows: 10,
                trendingpoints: 2,
                comments: 0,
                tags: ["Utility"],
                releases: [
                  {
                    releaseid: 9001,
                    modversion: "1.1.2",
                    tags: ["1.21.5"],
                    created: "2026-12-01 10:00:00",
                    mainfile: "/download//NewfiesPlayerListV1.1.2.zip",
                    filename: "NewfiesPlayerListV1.1.2.zip",
                    fileid: 129140,
                  },
                ],
                screenshots: [],
              },
            }),
            { status: 200 },
          );
        }
        return new Response("<html></html>", { status: 200 });
      }),
    );

    const apiRes = await getModDetailRoute(
      new Request("https://moddb.bismutsystem.com/api/mod/11626"),
      { params: Promise.resolve({ id: "11626" }) },
    );
    expect(apiRes.status).toBe(200);
    const apiBody = await apiRes.json();
    expect(apiBody.mod.releases[0]).toMatchObject({
      releaseid: 9001,
      fileid: 129140,
      mainfile: "https://mods.vintagestory.at/download?fileid=129140",
    });

    const webDetail = await getVintageMod(11626);
    expect(webDetail.ok).toBe(true);
    if (webDetail.ok) {
      expect(webDetail.data.releases[0].fileUrl).toBe("https://mods.vintagestory.at/download?fileid=129140");
    }
  });
});
