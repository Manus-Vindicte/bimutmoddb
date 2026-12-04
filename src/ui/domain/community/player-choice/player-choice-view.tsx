"use client";
/**
 * Player Choice: eigenständige Community-Entdeckung.
 * Komponiert Aspekte, geteilte Erfahrungen, Community-Rankings und kuratierte
 * Empfehlungen. Alle Zahlen und Reihenfolgen kommen aus dem Read-Model in
 * services/catalog.ts - die UI filtert und visualisiert nur.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import type { ProjectSummary } from "@/contracts/project";
import type { PlayerAspect } from "@/contracts/discovery";
import { buttonClass, Badge, StatBlock } from "@/ui/primitives";
import { WeightedDiscovery } from "@/ui/domain/weighted-discovery";
import { AnimatedNumber, FluidAurora, FluidReveal } from "@/ui/motion";
import { ArrowDown, Compass, MessageSquareQuote, ShieldCheck, UsersRound } from "lucide-react";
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

  const sharedExperiences = useMemo(
    () => data.experiences.reduce((sum, experience) => sum + experience.count, 0),
    [data.experiences],
  );

  return (
    <div className="space-y-gap-page">
      {/* Community-Hero */}
      <section
        className="hero-scope animate-reveal relative overflow-hidden rounded-xl border border-white/15 shadow-[var(--shadow-elevated)]"
        style={{ background: "var(--hero-grad)", color: "#f4f1ea" }}
        aria-labelledby="player-choice-title"
      >
        <FluidAurora tone="hero" />
        <div aria-hidden className="mineral-grid-bg pointer-events-none absolute inset-0 opacity-75" />

        <div className="relative grid gap-pad-lg p-pad-lg lg:grid-cols-[1.45fr_1fr] lg:items-center">
          <div>
            <div className="glass-surface inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-fluid-2xs font-semibold tracking-wide text-[#f6d9b3] backdrop-blur-md">
              <UsersRound className="size-3.5" aria-hidden />
              <span>Spielerfahrungen prägen die Entdeckung</span>
            </div>

            <h1
              id="player-choice-title"
              className="display-title mt-4 text-fluid-4xl font-bold leading-[var(--lh-tight)] text-white"
            >
              Player Choice
            </h1>

            <p className="mt-4 max-w-prose text-fluid-lg leading-relaxed text-white/85">
              Empfehlungen aus dem, was Spieler:innen tatsächlich erleben: nachvollziehbare
              Aspekte, positive Erfahrungen und offene Trade-offs. Community-Rankings und
              redaktionelle Auswahl stehen gleichberechtigt und klar getrennt nebeneinander.
            </p>

            <div className="mt-pad-md flex flex-wrap gap-2.5">
              <a
                href="#erfahrungen"
                className={buttonClass("primary", "lg", "!bg-white !text-[#182923] shadow-md hover:!bg-[#eef7f3]")}
              >
                Erfahrungen ansehen <ArrowDown className="size-4" aria-hidden />
              </a>
              <a
                href="#rankings"
                className={buttonClass(
                  "secondary",
                  "lg",
                  "glass-surface !border-white/30 !bg-white/10 !text-white backdrop-blur-md hover:!bg-white/20",
                )}
              >
                Community-Rankings
              </a>
            </div>

            <p className="mt-4 flex flex-wrap items-center gap-2 text-fluid-2xs text-white/70">
              <span>Alle Signale sind fiktive Demo-Daten.</span>
              <span aria-hidden>·</span>
              <Link href="/mods?sort=reviews" className="underline underline-offset-2 hover:text-white">
                Katalog nach Bewertungen
              </Link>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 self-center">
            <StatBlock
              variant="glass"
              label="Erfahrungen"
              value={<AnimatedNumber value={sharedExperiences} />}
              hint="geteilt"
            />
            <StatBlock
              variant="glass"
              label="Aspekte"
              value={<AnimatedNumber value={data.aspects.length} />}
              hint="strukturiert"
            />
            <StatBlock
              variant="glass"
              label="Rankings"
              value={<AnimatedNumber value={data.rankings.length} />}
              hint="Community"
            />
          </div>
        </div>
      </section>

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

      {/* Persönliche Gewichtung bleibt von den Community-Rankings getrennt. */}
      <FluidReveal immediate delay={90}>
        <WeightedDiscovery projects={discoveryProjects} />
      </FluidReveal>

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
