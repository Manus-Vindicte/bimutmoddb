import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("media cache (D-072)", () => {
  it("delivers the image even when the cache directory is not writable", async () => {
    // Eine regulaere Datei als Cache-Verzeichnis erzwingt einen Schreibfehler
    // (serverloses/readonly-Dateisystem, z. B. Vercel). Die Auslieferung darf
    // trotzdem nicht mit einem Fehler abbrechen (Live-Befund: 502 statt Bild).
    const dir = mkdtempSync(path.join(tmpdir(), "bismut-media-"));
    const blocker = path.join(dir, "not-a-directory");
    writeFileSync(blocker, "x");
    vi.stubEnv("MEDIA_CACHE_DIR", blocker);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new Uint8Array([137, 80, 78, 71]), {
      status: 200,
      headers: { "content-type": "image/png" },
    })));

    vi.resetModules();
    const { getMedia } = await import("@/services/media-cache");
    const media = await getMedia("https://1.1.1.1/logo.png");

    expect(media.contentType).toBe("image/png");
    expect(media.body.byteLength).toBe(4);
    expect(media.cache).toBe("miss");
  });

  it("treats a zero-byte cache entry as a miss and refetches", async () => {
    // Live-Befund 2026-12-15: Eine leere Upstream-Antwort hinterliess einen
    // 0-Byte-Eintrag, der als Hit mit leerem Body ausgeliefert wurde
    // (Bild-Decode-Fehler im Browser). Solche Einträge werden verworfen.
    const dir = mkdtempSync(path.join(tmpdir(), "bismut-media-"));
    const url = "https://1.1.1.1/logo.png";
    const hash = createHash("sha256").update(url).digest("hex");
    writeFileSync(path.join(dir, `${hash}.bin`), "");
    writeFileSync(path.join(dir, `${hash}.json`), JSON.stringify({ contentType: "image/png", size: 4 }));
    vi.stubEnv("MEDIA_CACHE_DIR", dir);
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([137, 80, 78, 71]), {
      status: 200,
      headers: { "content-type": "image/png" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    vi.resetModules();
    const { getMedia } = await import("@/services/media-cache");
    const media = await getMedia(url);

    expect(fetchMock).toHaveBeenCalled();
    expect(media.body.byteLength).toBe(4);
    expect(media.cache).toBe("miss");
    expect(readFileSync(path.join(dir, `${hash}.bin`)).byteLength).toBe(4);
  });
});
