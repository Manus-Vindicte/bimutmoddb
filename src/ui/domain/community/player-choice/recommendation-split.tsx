"use client";
/**
 * Player Choice: Empfehlungen mit Begründung.
 * Zwei bewusst getrennte Perspektiven - redaktionell kuratiert und aus
 * Community-Erfahrungen abgeleitet. Keine der beiden Gruppen ist ein Ranking.
 */
import type { PlayerAspect, PlayerExperience, PlayerRecommendation } from "@/contracts/discovery";
import { Badge, SectionHeading, cx } from "@/ui/primitives";
import { ProjectCard } from "@/ui/domain/project-card";
import { Feather, UsersRound } from "lucide-react";
import {
  ASPECT_ICONS,
  PERSPECTIVE_META,
  recommendationAspectKeys,
  recommendationExperienceCount,
} from "./player-choice-data";

export function RecommendationSplit({
  community,
  editorial,
  aspects,
  experiences,
}: {
  community: PlayerRecommendation[];
  editorial: PlayerRecommendation[];
  aspects: PlayerAspect[];
  experiences: PlayerExperience[];
}) {
  const groups: {
    key: PlayerRecommendation["perspective"];
    title: string;
    hint: string;
    icon: typeof UsersRound;
    items: PlayerRecommendation[];
  }[] = [
    {
      key: "community",
      title: "Aus Community-Erfahrungen",
      hint: "Fasst zusammen, was Spieler:innen zu diesen Projekten geteilt haben.",
      icon: UsersRound,
      items: community,
    },
    {
      key: "editorial",
      title: "Redaktionell kuratiert",
      hint: "Eigene Kriterien der Redaktion - unabhängig von Reichweite und Rankings.",
      icon: Feather,
      items: editorial,
    },
  ];

  return (
    <section id="player-choice-empfehlungen" aria-label="Empfehlungen mit Begründung">
      <SectionHeading
        eyebrow="Kuratierte Empfehlungen"
        title="Empfehlungen mit Begründung"
        sub="Zwei getrennte Wege zu einer Empfehlung: aus geteilten Erfahrungen abgeleitet oder redaktionell kuratiert. Beide stehen gleichwertig nebeneinander - keiner ist ein Ranking."
      />

      <div className="grid gap-gap-card lg:grid-cols-2">
        {groups.map((group) => {
          const GroupIcon = group.icon;
          const meta = PERSPECTIVE_META[group.key];
          return (
            <div
              key={group.key}
              className={cx(
                "rounded-xl border bg-surface p-pad-md shadow-[var(--shadow-card)]",
                group.key === "community" ? "border-accent/40" : "border-border",
              )}
            >
              <div className="flex flex-wrap items-center gap-2 border-b border-border pb-row-md">
                <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
                  <GroupIcon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-fluid-base font-bold">{group.title}</h3>
                  <p className="mt-0.5 text-fluid-2xs text-ink-muted">{group.hint}</p>
                </div>
                <Badge tone={meta.tone}>{meta.label}</Badge>
              </div>

              <ul className="mt-row-lg space-y-gap-card">
                {group.items.map((recommendation) => {
                  const aspectKeys = recommendationAspectKeys(recommendation, experiences);
                  const experienceCount = recommendationExperienceCount(recommendation, experiences);
                  return (
                    <li
                      key={recommendation.id}
                      className="rounded-lg border border-border bg-surface-raised/50 p-pad-sm"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-row-sm">
                        <h4 className="text-fluid-sm font-bold text-ink">{recommendation.title}</h4>
                        {group.key === "community" && experienceCount > 0 && (
                          <span className="tabular-nums text-fluid-2xs text-ink-muted">
                            {experienceCount.toLocaleString("de-DE")} geteilte Erfahrungen
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-fluid-sm leading-relaxed text-ink-secondary">
                        {recommendation.rationale}
                      </p>

                      {aspectKeys.length > 0 && (
                        <div className="mt-row-sm flex flex-wrap gap-1.5">
                          {aspectKeys.map((key) => {
                            const aspect = aspects.find((entry) => entry.key === key);
                            const AspectIcon = ASPECT_ICONS[key];
                            return (
                              <span
                                key={key}
                                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-fluid-2xs text-ink-secondary"
                              >
                                <AspectIcon className="size-3 text-accent" aria-hidden />
                                {aspect?.label ?? key}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      <ul className="mt-row-md space-y-1 border-t border-border pt-row-sm">
                        {recommendation.items.map((project) => (
                          <ProjectCard key={project.id} p={project} variant="compact" />
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <p className="mt-row-md text-fluid-2xs text-ink-muted">
        Community-Empfehlungen fassen vorhandene Rückmeldungen zusammen. Die redaktionelle Auswahl
        folgt eigenen Kriterien und ist bewusst nicht aus den Rankings abgeleitet.
      </p>
    </section>
  );
}
