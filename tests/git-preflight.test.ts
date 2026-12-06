import { describe, expect, it } from "vitest";
import { activityState, gitPreflight, parseGitRepoUrl } from "@/services/git-preflight";

describe("git preflight (D-038)", () => {
  it("parses only allowlisted repository URLs", () => {
    expect(parseGitRepoUrl("https://github.com/owner/repo")).toEqual({ host: "github", repo: "owner/repo" });
    expect(parseGitRepoUrl("https://www.github.com/owner/repo.git/")).toEqual({ host: "github", repo: "owner/repo" });
    expect(parseGitRepoUrl("https://gitlab.com/group/sub/repo")).toEqual({ host: "gitlab", repo: "group/sub/repo" });
    expect(parseGitRepoUrl("https://codeberg.org/owner/repo")).toEqual({ host: "codeberg", repo: "owner/repo" });
    expect(parseGitRepoUrl("https://example.com/owner/repo")).toBeNull();
    expect(parseGitRepoUrl("https://github.com/owner")).toBeNull();
    expect(parseGitRepoUrl("not a url")).toBeNull();
    expect(parseGitRepoUrl(null)).toBeNull();
  });

  it("classifies activity by age and archive state", () => {
    const now = new Date("2026-12-06T00:00:00Z");
    expect(activityState("2026-12-01T00:00:00Z", false, now)).toBe("active");
    expect(activityState("2026-06-01T00:00:00Z", false, now)).toBe("quiet");
    expect(activityState("2024-01-01T00:00:00Z", false, now)).toBe("inactive");
    expect(activityState("2026-12-01T00:00:00Z", true, now)).toBe("archived");
    expect(activityState(null, false, now)).toBe("inactive");
    expect(activityState("not-a-date", false, now)).toBe("inactive");
  });

  it("reads the GitHub payload and treats network failures as a result", async () => {
    const now = new Date("2026-12-06T00:00:00Z");
    const payload = { pushed_at: "2026-12-01T00:00:00Z", stargazers_count: 42, archived: false };
    const okFetch = (async () => new Response(JSON.stringify(payload), { status: 200 })) as unknown as typeof fetch;

    const result = await gitPreflight("https://github.com/owner/repo", okFetch, now);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.host).toBe("github");
      expect(result.data.state).toBe("active");
      expect(result.data.stars).toBe(42);
    }

    const offlineFetch = (async () => { throw new Error("offline"); }) as unknown as typeof fetch;
    const offline = await gitPreflight("https://github.com/other/repo", offlineFetch, now);
    expect(offline.ok && offline.data.state).toBe("unreachable");

    const invalid = await gitPreflight("https://example.com/x/y", okFetch, now);
    expect(invalid.ok).toBe(false);
  });
});
