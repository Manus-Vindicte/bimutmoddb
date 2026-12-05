/**
 * Player-Choice-Vorschau (PT-BMD-004-A1): kompakter, server-renderter
 * Einstieg in die Community-Entdeckung auf der Startseite. Wiederverwendet
 * die bestehenden Read-Models und Projektkarten; die volle Funktionalität
 * bleibt auf /player-choice.
 */
import type { ProjectSummary } from "@/contracts/project";
import { Badge, Card } from "@/ui/primitives";
import { ProjectCard } from "@/ui/domain/project-card";
import Link from "next/link";
import { ArrowRight, Quote } from "lucide-react";
import { ASPECT_ICONS, SENTIMENT_META, type PlayerChoiceData } from "./player-choice-data";

export function PlayerChoicePreview({ data, projects }: { data: PlayerChoiceData; projects: ProjectSummary[] }) {
  const ranking = data.rankings[0];
  const topProjects = ranking?.items.slice(0, 3) ?? [];
  const nameById = new Map(projects.map((project) => [project.id, project.name]));
  const experiences = data.experiences.slice(0, 3);

  return (
    <section aria-labelledby="home-player-choice-title" className="mb-gap-card space-y-gap-card">
      <header className="flex flex-wrap items-end justify-between gap-row-md">
        <div>
          <p className="text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">Community-Entdeckung</p>
          <h2 id="home-player-choice-title" className="display-title text-fluid-2xl font-bold leading-[var(--lh-tight)]">
            Player Choice
          </h2>
          <p className="mt-1 max-w-prose text-fluid-sm text-ink-secondary">
            Empfehlungen aus dem, was Spieler:innen tatsächlich erleben — Community-Rankings und kuratierte Auswahl klar getrennt.
          </p>
        </div>
        <Link
          href="/player-choice"
          className="inline-flex items-center gap-1.5 text-fluid-sm font-medium text-accent hover:underline"
        >
          Alle ansehen <ArrowRight className="size-4" aria-hidden />
        </Link>
      </header>

      <div className="grid items-start gap-gap-card lg:grid-cols-3">
        <Card className="glass-surface p-pad-md lg:col-span-2">
          {ranking ? (
            <>
              <div className="mb-row-md flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-fluid-base font-bold">{ranking.title}</h3>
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

        <Card className="glass-surface p-pad-md">
          <h3 className="mb-row-md text-fluid-base font-bold">Frische Spielerfahrungen</h3>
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
