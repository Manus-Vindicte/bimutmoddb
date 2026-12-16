import type { Locale } from "@/contracts/common";
import { translate } from "@/i18n/dictionary";

/**
 * Kurzlabel für das offizielle ModDB-`side`-Feld (D-096: lokalisierbar).
 * Eine Quelle für Karten, Mod-Detail und Show-Panel.
 */
export function sideLabel(side: string, locale: Locale = "de"): string {
  const value = side.trim().toLowerCase();
  if (value === "server") return "Server-only";
  if (value === "client") return "Client-only";
  if (value === "both" || value === "universal") return "Universal";
  return translate(locale, "side.unknown");
}
