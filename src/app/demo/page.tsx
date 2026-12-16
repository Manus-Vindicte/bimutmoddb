import { PublicShell } from "@/ui/shell/shells";
import { Card, SectionHeading } from "@/ui/primitives";

export const metadata = { title: "Demo-Info" };

export default function DemoPage() {
  return (
    <PublicShell>
      <SectionHeading
        as="h1"
        title="Was ist hier los?"
        sub="Erklärung der Demo-Umgebung, ihrer Grenzen und des Zurücksetzens."
      />
      <Card className="max-w-2xl space-y-row-lg p-pad-lg text-fluid-sm text-ink-secondary">
        <p><strong>Alles ist fiktiv.</strong> Personen, Projekte, Reviews, Vertrauens- und Analysewerte sind lokale Beispiele.</p>
        <p><strong>Interaktionen sind lokal.</strong> +1, Reviews, Publish, Moderation, Builder — Zustand liegt im Browser (localStorage) und kann jederzeit über das Demo-Banner zurückgesetzt werden.</p>
        <p><strong>Grenzen:</strong> kein echtes Backend, keine reale Auth, keine echten Downloads oder Installationshandoffs, keine externen Service-Aufrufe, kein öffentliches Deployment.</p>
        <p><strong>Wo Produktentscheidungen noch offen sind</strong> (z. B. zur Teilnahme an der Community), zeigt die Demo mehrere Möglichkeiten auf der Kontoseite.</p>
        <p><strong>Zurücksetzen:</strong> Demo-Banner oben → „Demo zurücksetzen“.</p>
      </Card>
    </PublicShell>
  );
}
