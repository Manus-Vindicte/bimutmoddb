/**
 * HTTP-Handler für den Upstream-Status (PT-BMD-011), getrennt vom
 * Next-Route-Modul, damit er ohne Route-Export-Vertrag testbar ist.
 */
import { NextResponse } from "next/server";
import { checkUpstreamRelease } from "@/services/upstream-release";

interface ReleaseStatusDeps {
  lookup: typeof checkUpstreamRelease;
}

export function createReleaseStatusHandler({ lookup }: ReleaseStatusDeps) {
  return async function GET(request: Request) {
    const url = new URL(request.url);
    const modId = (url.searchParams.get("modId") ?? "").trim();
    const version = (url.searchParams.get("version") ?? "").trim();
    const submitted = url.searchParams.get("submitted") === "1";

    if (!/^\d{1,9}$/.test(modId)) {
      return NextResponse.json({ error: "Ungültige Mod-ID." }, { status: 400 });
    }
    if (!version || version.length > 64) {
      return NextResponse.json({ error: "Ungültige Version." }, { status: 400 });
    }

    const result = await lookup({ modId: Number(modId), version, submitted });
    if (!result.ok) {
      const status = result.error.code === "not_found" ? 404 : result.error.code === "validation" ? 400 : 502;
      return NextResponse.json({ error: result.error.message }, { status });
    }
    return NextResponse.json({ check: result.data });
  };
}

export const releaseStatusHandler = createReleaseStatusHandler({ lookup: checkUpstreamRelease });
