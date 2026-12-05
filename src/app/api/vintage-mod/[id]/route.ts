import { NextResponse } from "next/server";
import { getVintageMod } from "@/services/vintage-moddb";

/**
 * Lokaler, read-only Detail-Endpunkt für das In-Place-Expand der Mod-Karten.
 * Ruft die offizielle Vintage-ModDB-API über den bestehenden, gecachten
 * Adapter ab (5-Minuten-Cache, Größenlimit) und verlässt nie den Rahmen der
 * Website: Der Browser spricht nur mit unserem eigenen Server.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Ungültige Mod-ID." }, { status: 400 });
  }

  const result = await getVintageMod(Number(id));
  if (!result.ok) {
    const status = result.error.code === "not_found"
      ? 404
      : result.error.code === "unavailable"
        ? 503
        : result.error.code === "validation"
          ? 400
          : 502;
    return NextResponse.json({ error: result.error.message }, { status });
  }

  return NextResponse.json(
    { mod: result.data },
    { headers: { "Cache-Control": "private, max-age=120" } },
  );
}
