/**
 * Player-Choice-Vorschau (PT-BMD-004-A1): kompakter, server-renderter
 * Einstieg in die Community-Entdeckung auf der Startseite. Wiederverwendet
 * die bestehenden Read-Models und Projektkarten; die volle Funktionalität
 * bleibt auf /player-choice.
 */
import Link from "next/link";
import type { ProjectSummary } from "@/contracts/project";
import { Badge, Card } from "@/ui/primitives";
import { ProjectCard } from "@/ui/domain/project-card";
import { ArrowUpRight, Quote } from "lucide-react";
import { ASPECT_ICONS, SENTIMENT_META, type PlayerChoiceData } from "./player-choice-data";

export function PlayerChoicePreview({ data, projects }: { data: PlayerChoiceData; projects: ProjectSummary[] }) {
  const ranking = data.rankings[0];
  const topProjects = ranking?.items.slice(0, 3) ?? [];
  const nameById = new Map(projects.map((project) => [project.id, project.name]));
  const experiences = data.experiences.slice(0, 3);

  return (
    <section aria-labelledby="home-player-choice-title" className="mb-gap-card">
      <div className="mb-row-md flex flex-wrap items-end justify-between gap-row-md">
        <div>
          <p className="eyebrow">Community-Entdeckung</p>
          <h2 id="home-player-choice-title" className="display-title text-fluid-2xl font-bold">Player Choice</h2>
          <p className="mt-0.5 max-w-prose text-fluid-xs text-ink-secondary">
            Empfehlungen aus geteilten Spielerfahrungen — Community-Rankings und redaktionelle Auswahl klar getrennt.
          </p>
        </div>
        <Link href="/player-choice" className="inline-flex items-center gap-1 text-fluid-xs font-semibold text-accent hover:underline">
          Alle Empfehlungen und Rankings <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <div className="grid items-start gap-gap-card lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
        <Card className="p-pad-md">
          {ranking ? (
            <>
              <div className="mb-row-md flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-fluid-sm font-bold">{ranking.title}</h3>
                <Badge tone="accent">Community</Badge>
              </div>
              <ol className="grid list-none gap-row-md" aria-label={`${ranking.title}: Top-Projekte`}>
                {topProjects.map((project, index) => (
                  <ProjectCard key={project.id} p={project} variant="compact" rank={index + 1} />
                ))}
              </ol>
              <p className="mt-row-md text-fluid-2xs text-ink-muted">{ranking.description}</p>
            </>
          ) : (
            <p className="text-fluid-sm text-ink-muted">Keine Community-Rankings vorhanden.</p>
          )}
        </Card>

        <Card className="p-pad-md">
          <h3 className="mb-row-md text-fluid-sm font-bold">Frische Spielerfahrungen</h3>
          <ul className="grid list-none gap-row-md">
            {experiences.map((experience) => {
              const meta = SENTIMENT_META[experience.sentiment];
              const AspectIcon = ASPECT_ICONS[experience.aspect];
              return (
                <li key={experience.id} className="flex items-start gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-raised text-ink-muted" aria-hidden>
                    <Quote className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-fluid-xs leading-relaxed text-ink-secondary">„{experience.summary}“</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-fluid-2xs text-ink-muted">
                      <span className="font-semibold">{nameById.get(experience.projectId) ?? experience.projectId}</span>
                      <span className="inline-flex items-center gap-1"><AspectIcon className="size-3" aria-hidden />{experience.aspect}</span>
                      <Badge tone={meta.tone}>{meta.shortLabel} · {experience.count}×</Badge>
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </section>
  );
}
