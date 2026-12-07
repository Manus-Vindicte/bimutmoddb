/**
 * Lokaler Bild-Proxy (D-054): `/media/<base64url-der-original-url>`.
 * Erstaufruf holt das Bild vom Original-Host, danach kommt es aus dem Cache.
 */
import { getMedia } from "@/services/media-cache";
import { decodeMediaProxyKey } from "@/services/media-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  const source = decodeMediaProxyKey(key);
  if (!source) return new Response("Unsupported media URL.", { status: 400 });

  try {
    const media = await getMedia(source);
    return new Response(new Uint8Array(media.body), {
      headers: {
        "Content-Type": media.contentType,
        "Content-Length": String(media.body.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "X-Media-Cache": media.cache,
      },
    });
  } catch {
    return new Response("Media unavailable.", { status: 502 });
  }
}
