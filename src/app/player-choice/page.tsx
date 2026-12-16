import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/ui/shell/shells";
import { buttonClass, EmptyState } from "@/ui/primitives";

export const metadata: Metadata = {
  title: "Player Choice",
  description:
    "Vintage Story mit strukturierten Empfehlungsaspekten und geteilten Spielerfahrungen – sichtbar getrennt von der redaktionellen Auswahl.",
};

/**
 * Player Choice (PT-BMD-016): Die Route zeigt keine Fixture-Erfahrungen,
 * Demo-Rankings oder erfundenen Empfehlungen mehr. Ohne echte Bewertungen
 * bleibt der Platz ehrlich leer; die Aspekte kommen aus echten Daten, sobald
 * Spieler:innen begründet bewerten.
 */
export default function PlayerChoicePage() {
  return (
    <PublicShell>
      <div className="space-y-gap-page">
        <header className="flex flex-wrap items-end justify-between gap-row-md">
          <div>
            <p className="mb-1.5 inline-flex items-center gap-2 text-fluid-2xs font-semibold uppercase tracking-[0.12em] text-accent">
              <span aria-hidden className="inline-block h-px w-5 bg-accent" />
              Community-Entdeckung
            </p>
            <h1 className="display-title text-fluid-3xl font-bold leading-[var(--lh-tight)]">Player Choice</h1>
            <p className="mt-1 max-w-prose text-fluid-sm text-ink-secondary">
              Spieler begründen ihre Empfehlungen. Was läuft gut? Was stört im Spiel?
            </p>
          </div>
        </header>

        <EmptyState
          title="Noch keine Spielerbewertungen"
          hint="Mit den ersten Bewertungen entsteht hier die Community-Rangliste."
          action={<div className="flex flex-wrap justify-center gap-2">
            <Link href="/how-it-works" className={buttonClass("secondary", "sm")}>Ranking verstehen</Link>
            <Link href="/mods" className={buttonClass("primary", "sm")}>Mods entdecken</Link>
          </div>}
        />
      </div>
    </PublicShell>
  );
}
