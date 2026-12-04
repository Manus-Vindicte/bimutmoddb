import type { Metadata } from "next";
import { playerChoice } from "@/services/catalog";
import { PublicShell } from "@/ui/shell/shells";
import { SectionHeading, Badge } from "@/ui/primitives";
import { FluidReveal, SpotlightBox } from "@/ui/motion";
import { ProjectCard } from "@/ui/domain/project-card";
import { Compass } from "lucide-react";

export const metadata: Metadata = { title: "Player Choice" };

export default function PlayerChoicePage() {
  const groups = playerChoice();
  return (
    <PublicShell>
      <SectionHeading
        eyebrow="Kuratierte Empfehlungen"
        title="Player Choice"
        sub="Unabhängige Empfehlungen mit Begründung. Popularität ist ein Anzeigewert — nie eine Autorität. Keine Ranking-Logik in UI-Komponenten."
      />
      <FluidReveal immediate>
        <div className="grid gap-gap-card lg:grid-cols-2">
          {groups.map((g) => (
            <SpotlightBox key={g.rationale} className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
              <div className="mb-row-lg flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent"><Compass className="size-5" /></span>
                <Badge tone="accent">Begründung</Badge>
              </div>
              <p className="mb-row-lg text-fluid-sm leading-relaxed text-ink-secondary">{g.rationale}</p>
              <ul className="space-y-row-md">
                {g.items.map((p) => <ProjectCard key={p.id} p={p} variant="list" />)}
              </ul>
            </SpotlightBox>
          ))}
        </div>
      </FluidReveal>
      <p className="mt-gap-page text-fluid-2xs text-ink-muted">
        Empfehlungen sind kuratierte Demo-Gruppen; in der Produktarchitektur ohne Ranking-Autorität.
      </p>
    </PublicShell>
  );
}
