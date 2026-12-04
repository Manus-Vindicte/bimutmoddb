import { PublicShell } from "@/ui/shell/shells";
import { Card, SectionHeading } from "@/ui/primitives";
import { FIXTURE_REVISION } from "@/fixtures/registry";

export const metadata = { title: "Demo-Info" };

export default function DemoPage() {
  return (
    <PublicShell>
      <SectionHeading
        title="Was ist hier los?"
        sub="Erklärung der Demo-Umgebung, ihrer Grenzen und des Zurücksetzens."
      />
      <Card className="max-w-2xl space-y-row-lg p-pad-lg text-fluid-sm text-ink-secondary">
        <p><strong>Alles ist fiktiv.</strong> Personen, Projekte, Reviews, Trust-Werte, Analysen, Quittungen — deterministische Fixtures mit Registry-Revision <code className="font-mono text-fluid-xs">{FIXTURE_REVISION}</code>.</p>
        <p><strong>Interaktionen sind lokal.</strong> +1, Reviews, Publish, Moderation, Builder — Zustand liegt im Browser (localStorage) und kann jederzeit über das Demo-Banner zurückgesetzt werden.</p>
        <p><strong>Grenzen:</strong> kein echtes Backend, keine reale Auth, keine echten Downloads oder Installationshandoffs, keine externen Service-Aufrufe, kein öffentliches Deployment.</p>
        <p><strong>Wo Policies offen sind</strong> (z. B. Community-Eligibility), zeigt die Demo alternative Fixtures statt einer erfundenen Entscheidung — sichtbar auf /account.</p>
        <p><strong>Zurücksetzen:</strong> Demo-Banner oben → „Demo zurücksetzen“.</p>
      </Card>
    </PublicShell>
  );
}
