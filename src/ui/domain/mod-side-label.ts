/**
 * Deutsches Kurzlabel für das offizielle ModDB-`side`-Feld.
 * Eine Quelle für Karten, Mod-Detail und Show-Panel.
 */
export function sideLabel(side: string): string {
  const value = side.trim().toLowerCase();
  if (value === "server") return "Server-only";
  if (value === "client") return "Client-only";
  if (value === "both" || value === "universal") return "Universal";
  return "Seite unbekannt";
}
