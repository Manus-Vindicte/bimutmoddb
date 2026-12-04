import { PublicShell } from "@/ui/shell/shells";
import { Card, SectionHeading } from "@/ui/primitives";

export const metadata = { title: "Über" };

export default function AboutPage() {
  return (
    <PublicShell>
      <SectionHeading title="Über Bismut ModDB (Konzept)" sub="Zweck und Grenzen dieser Demo." />
      <Card className="max-w-2xl space-y-row-lg p-pad-lg text-fluid-sm text-ink-secondary">
        <p><strong>Bismut ModDB</strong> ist die konzeptuelle öffentliche Plattform der Bismut-Modding-Umgebung für Vintage Story: Katalog, Community, Creator-Werkzeuge, persönlicher Bereich und Intelligence/Moderation.</p>
        <p>Diese Version ist eine <strong>Konzept-Demo (V0.1)</strong> für die gemeinsame Backend-Planung: Alle Inhalte sind deterministische Fixtures, alle Abläufe sind lokale Simulationen. Es gibt keine echten Accounts, Downloads, Analysen oder Veröffentlichungen.</p>
        <p>Design: <strong>Mineral Design System</strong> — Steinoberflächen, Erz-Akzente, Dark/Light/System, drei Dichtestufen, DE/EN. WCAG 2.2 AA als Qualifikationsziel.</p>
        <p>Die Route-Struktur ist im Projekt dokumentiert (docs/ROUTE_REGISTRY.md) und vorläufig — spätere Owner-Entscheidungen haben Vorrang.</p>
      </Card>
    </PublicShell>
  );
}
