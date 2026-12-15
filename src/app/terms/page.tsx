import { PublicShell } from "@/ui/shell/shells";
import { Card, SectionHeading } from "@/ui/primitives";

export const metadata = { title: "AGB (Demo)" };

export default function TermsPage() {
  return (
    <PublicShell>
      <SectionHeading as="h1" title="Nutzungsbedingungen (Demo-Platzhalter)" sub="Keine realen Vertragsbedingungen — reine Struktur-Darstellung." />
      <Card className="max-w-2xl space-y-row-lg p-pad-lg text-fluid-sm text-ink-secondary">
        <p>1. Diese Seite ist eine Konzept-Demo; es existieren keine Nutzungsverhältnisse.</p>
        <p>2. Alle hochgeladenen (fiktiven) Inhalte bleiben bei ihren (fiktiven) Urhebern; Lizenzen werden beispielhaft dargestellt.</p>
        <p>3. Moderation, Trust und Analysen sind illustrative Zustände ohne automatisierte Entscheidungen.</p>
        <p>4. Es werden keine personenbezogenen Daten verarbeitet; der Demo-State liegt ausschließlich lokal im Browser.</p>
      </Card>
    </PublicShell>
  );
}
