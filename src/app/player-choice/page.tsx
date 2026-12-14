import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/ui/shell/shells";
import { buttonClass, EmptyState } from "@/ui/primitives";

export const metadata: Metadata = {
  title: "Player Choice",
  description:
    "Community-Entdeckung mit strukturierten Empfehlungsaspekten und geteilten Spielerfahrungen – sichtbar getrennt von der redaktionellen Auswahl.",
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
            <p className="eyebrow">Community-Entdeckung</p>
            <h1 className="display-title text-fluid-3xl font-bold leading-[var(--lh-tight)]">Player Choice</h1>
            <p className="mt-1 max-w-prose text-fluid-sm text-ink-secondary">
              Empfehlungen aus dem, was Spieler:innen tatsächlich erleben. Community-Rankings und
              redaktionelle Auswahl stehen gleichberechtigt und klar getrennt nebeneinander.
            </p>
          </div>
        </header>

        <EmptyState
          title="Noch keine echten Erfahrungen"
          hint="Bismut zeigt hier keine Demo-Bewertungen, erfundenen Rankings oder Beispiel-Projekte. Sobald Spieler:innen Mods begründet bewerten, erscheinen Aspekte, Trade-offs und Rankings aus echten Daten."
          action={<Link href="/how-it-works" className={buttonClass("secondary", "sm")}>Wie das Ranking entsteht</Link>}
        />
      </div>
    </PublicShell>
  );
}
