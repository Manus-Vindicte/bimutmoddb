"use client";
/**
 * Player Choice: eigenständige Community-Entdeckung.
 * Komponiert Aspekte, geteilte Erfahrungen, Community-Rankings und kuratierte
 * Empfehlungen. Alle Zahlen und Reihenfolgen kommen aus dem Read-Model in
 * services/catalog.ts - die UI filtert und visualisiert nur.
 * PT-BMD-004-A1: kein Hero, keine permanente Gewichtungserklärung —
 * Ranking-Erklärung über den How-it-works-Dialog, persönliche Gewichtung im
 * kompakten Popover.
 */
import { useState } from "react";
import type { ProjectSummary } from "@/contracts/project";
import type { PlayerAspect } from "@/contracts/discovery";
import { Badge } from "@/ui/primitives";
import { HowItWorksDialog } from "@/ui/domain/how-it-works-dialog";
import { WeightingPopover } from "@/ui/domain/weighting-popover";
import { FluidReveal } from "@/ui/motion";
import { Compass, MessageSquareQuote, ShieldCheck } from "lucide-react";
import type { PlayerChoiceData } from "./player-choice-data";
import { AspectOverview } from "./aspect-overview";
import { ExperienceFeed } from "./experience-feed";
import { CommunityRankings } from "./community-rankings";
import { RecommendationSplit } from "./recommendation-split";

export function PlayerChoiceView({
  data,
  projects,
  discoveryProjects,
}: {
  data: PlayerChoiceData;
  projects: ProjectSummary[];
  discoveryProjects: ProjectSummary[];
}) {
  const [aspect, setAspect] = useState<PlayerAspect["key"] | null>(null);

  return (
    <div className="space-y-gap-page">
      {/* Kompakter Seitenkopf statt Hero (PT-BMD-004-A1) */}
      <header className="flex flex-wrap items-end justify-between gap-row-md">
        <div>
          <p className="eyebrow">Community-Entdeckung</p>
          <h1 id="player-choice-title" className="display-title text-fluid-3xl font-bold leading-[var(--lh-tight)]">
            Player Choice
          </h1>
          <p className="mt-1 max-w-prose text-fluid-sm text-ink-secondary">
            Empfehlungen aus dem, was Spieler:innen tatsächlich erleben. Community-Rankings und
            redaktionelle Auswahl stehen gleichberechtigt und klar getrennt nebeneinander.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <HowItWorksDialog />
          <WeightingPopover projects={discoveryProjects} />
        </div>
      </header>

      {/* Aspekte + Erfahrungen */}
      <div id="erfahrungen" className="scroll-mt-20 space-y-gap-page">
        <FluidReveal immediate delay={40}>
          <AspectOverview aspects={data.aspects} active={aspect} onSelect={setAspect} />
        </FluidReveal>

        <FluidReveal immediate delay={60}>
          <ExperienceFeed
            experiences={data.experiences}
            aspects={data.aspects}
            projects={projects}
            aspect={aspect}
            onResetAspect={() => setAspect(null)}
          />
        </FluidReveal>
      </div>

      {/* Community-Rankings */}
      <div id="rankings" className="scroll-mt-20">
        <FluidReveal immediate delay={80}>
          <CommunityRankings
            rankings={data.rankings}
            experiences={data.experiences}
            aspects={data.aspects}
          />
        </FluidReveal>
      </div>

      {/* Persönliche Gewichtung: kompaktes Popover im Seitenkopf, keine
          permanente Erklärsektion mehr (PT-BMD-004-A1). */}

      {/* Kuratierte Empfehlungen (getrennt von Rankings) */}
      <FluidReveal immediate delay={100}>
        <RecommendationSplit
          community={data.community}
          editorial={data.editorial}
          aspects={data.aspects}
          experiences={data.experiences}
        />
      </FluidReveal>

      {/* Transparenz */}
      <FluidReveal delay={120}>
        <section aria-label="Prinzipien dieser Seite" className="grid gap-gap-card sm:grid-cols-3">
          {[
            {
              icon: <MessageSquareQuote className="size-5" aria-hidden />,
              title: "Begründung statt Sterne",
              text: "Jede Empfehlung nennt einen Aspekt und ein konkretes Projekt - keine anonyme Durchschnittsnote.",
            },
            {
              icon: <ShieldCheck className="size-5" aria-hidden />,
              title: "Positiv und kritisch",
              text: "Trade-offs stehen gleichwertig neben positiven Erfahrungen. Beides gehört zu einer ehrlichen Empfehlung.",
            },
            {
              icon: <Compass className="size-5" aria-hidden />,
              title: "Zwei Perspektiven, klar getrennt",
              text: "Community-Rankings und kuratierte Empfehlungen haben je eine eigene Herleitung.",
            },
          ].map((principle) => (
            <div
              key={principle.title}
              className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]"
            >
              <div className="mb-row-md grid size-11 place-items-center rounded-lg bg-accent-soft text-accent shadow-sm">
                {principle.icon}
              </div>
              <h2 className="text-fluid-base font-bold">{principle.title}</h2>
              <p className="mt-1.5 text-fluid-sm leading-relaxed text-ink-secondary">{principle.text}</p>
            </div>
          ))}
        </section>
      </FluidReveal>

      <p className="flex flex-wrap items-center gap-2 text-fluid-2xs text-ink-muted">
        <Badge tone="neutral">Demo</Badge>
        <span>
          Player Choice ist ein eigenständiger Community-Bereich. Popularität bleibt ein
          Anzeigewert, nie eine Autorität.
        </span>
      </p>
    </div>
  );
}
