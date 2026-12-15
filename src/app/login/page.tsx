import type { Metadata } from "next";
import { PublicShell } from "@/ui/shell/shells";
import { Card, SectionHeading } from "@/ui/primitives";

export const metadata: Metadata = { title: "Anmelden" };

/**
 * Login (PT-BMD-018): keine Demo-Personas mehr. Ohne konfigurierten
 * Auth-Provider gibt es keine echte Bismut-Web-Sitzung; der offizielle
 * Vintage-Story-Login bleibt getrennt und dient nur dem opt-in Publishing.
 */
export default function LoginPage() {
  return (
    <PublicShell>
      <SectionHeading as="h1"
        eyebrow="Bismut-Web-Konto"
        title="Anmelden"
        sub="Ein Konto für Bismut – getrennt vom Vintage-Story-Login."
      />
      <Card className="p-pad-md">
        <h2 className="text-fluid-lg font-semibold">Anmeldung in diesem Checkout nicht verfügbar</h2>
        <p className="mt-row-sm max-w-prose text-fluid-sm text-ink-secondary">
          Es ist kein Auth-Provider konfiguriert. Demo-Personas werden nicht mehr angeboten, weil sie
          keine echten Sitzungen sind.
        </p>
        <p className="mt-row-sm max-w-prose text-fluid-sm text-ink-secondary">
          Nach dem Login wählst du deinen Profiltyp (Nutzer oder Creator). Der Profiltyp ist keine Rolle
          und gibt keine Moderations- oder Veröffentlichungsrechte.
        </p>
        <p className="mt-row-sm max-w-prose text-fluid-2xs text-ink-muted">
          Der offizielle Vintage-Story-Login bleibt davon getrennt und dient ausschließlich dem opt-in Publishing.
        </p>
      </Card>
    </PublicShell>
  );
}
