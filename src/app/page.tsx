import type { Metadata } from "next";
import { HomeDiscoverySections } from "@/ui/domain/home-discovery";
import { HomeTops } from "@/ui/domain/home-tops";
import { PublicShell } from "@/ui/shell/shells";
import { Card } from "@/ui/primitives";

export const metadata: Metadata = { title: "Mods entdecken" };

/**
 * Startseite (D-047/D-048): Kuratierte Einstiege mit zwei Spalten. Links die
 * Discovery-Rails (Aufsteigend, Neue Releases, Updates), rechts die
 * Seitenleiste mit Player Choice und Top Mods/Autoren.
 *
 * PT-BMD-014: Die Player-Choice-Vorschau kommt nicht mehr aus Fixtures.
 * Ohne echte Bewertungen bleibt der Platz ehrlich leer – echte VS-Daten
 * (Discovery, Top Mods, Top Autoren) bleiben unverändert.
 */
export default function HomePage() {
  return (
    <PublicShell wide>
      <h1 className="sr-only">Bismut ModDB — Mods entdecken</h1>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-gap-page 2xl:grid-cols-[minmax(0,1fr)_var(--sidebar-width)]">
        <HomeDiscoverySections />

        <aside aria-label="Kuratierte Panels" className="space-y-gap-page">
          <Card className="p-pad-md">
            <h2 className="display-title text-fluid-xl font-bold leading-[var(--lh-tight)]">Player Choice</h2>
            <p className="mt-row-sm text-fluid-sm text-ink-secondary">
              Noch keine echten Bewertungen. Sobald Spieler:innen Mods begründet bewerten, erscheinen hier Aspekte
              und Trade-offs – Bismut zeigt an dieser Stelle keine Demo-Erfahrungen.
            </p>
          </Card>
          <HomeTops variant="panel" />
        </aside>
      </div>
    </PublicShell>
  );
}
