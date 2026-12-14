/**
 * Verifizierte Bismut-Web-Session (PT-BMD-010).
 *
 * Der Auth-Provider ist in diesem Checkout NICHT konfiguriert (siehe
 * docs/PT-BMD-AUTH-HANDOFF.md). Diese Funktion ist fail-closed: ohne
 * verifizierte Session gibt es keine Account-ID.
 *
 * Die Account-ID stammt ausschliesslich aus der Session, niemals aus dem
 * Request-Body oder Query-Parametern.
 */
export async function resolveVerifiedAccountId(_request: Request): Promise<string | null> {
  // Bewusst keine inoffizielle Vintage-Story-Anmeldung und kein Kopieren von
  // Electron-Cookies: der offizielle VS-Login bleibt getrennt (nur Publishing).
  return null;
}
