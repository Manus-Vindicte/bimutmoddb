/**
 * Client-sichere Helfer fuer den Bild-Proxy (D-054).
 *
 * Die ModDB liefert Logos, Screenshots und Beschreibungsbilder von externen
 * Hosts. Statt sie direkt im Browser zu laden (Blur, Fremd-CDN, neue Tabs),
 * kodieren wir die Original-URL in einen lokalen Pfad. Der Route-Handler
 * `/media/[key]` holt das Bild einmal, legt es im Dateisystem ab und liefert es
 * danach aus dem eigenen Cache.
 */

const BLOCKED_HOSTNAMES = new Set(["localhost", "localhost.localdomain"]);
const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".home.arpa", ".lan"];

/** Nur oeffentliche https-Bilder ohne Zugangsdaten und ohne Sonderport. */
export function isProxyableMediaUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:"
      && !url.username
      && !url.password
      && (url.port === "" || url.port === "443")
      && !BLOCKED_HOSTNAMES.has(host)
      && !BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

/** Original-URL -> lokaler Pfad `/media/<base64url>` (ohne Query, ohne Hash). */
export function buildMediaProxyPath(raw: string): string {
  if (!isProxyableMediaUrl(raw)) return "";
  const bytes = new TextEncoder().encode(raw);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const encoded = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `/media/${encoded}`;
}

/** Lokaler Pfad -> Original-URL; null bei manipulierten oder fremden Keys. */
export function decodeMediaProxyKey(key: string): string | null {
  if (!/^[A-Za-z0-9_-]{8,4096}$/.test(key)) return null;
  try {
    const padded = key.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (key.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const value = new TextDecoder().decode(bytes);
    return isProxyableMediaUrl(value) ? value : null;
  } catch {
    return null;
  }
}
