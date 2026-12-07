/**
 * Player-Choice-Vorschau (PT-BMD-004-A1, D-032): grosser Einstieg in die
 * Community-Entdeckung auf der Startseite. Wiederverwendet die bestehenden
 * Read-Models und Projektkarten; die volle Funktionalitaet bleibt auf
 * /player-choice. Die CTA fuehrt zum Community-Ranking.
 */
import Link from "next/link";
import type { ProjectSummary } from "@/contracts/project";
import { Badge, Card, buttonClass, cx } from "@/ui/primitives";
import { ProjectCard } from "@/ui/domain/project-card";
import { ArrowRight, Quote } from "lucide-react";
import { ASPECT_ICONS, SENTIMENT_META, type PlayerChoiceData } from "./player-choice-data";

/**
 * `panel` (D-048): kompakte Seitenleiste neben den Discovery-Rails auf der
 * Startseite; `band` ist die breite Variante ueber die volle Breite.
 */
export function PlayerChoicePreview({ data, projects, variant = "band" }: { data: PlayerChoiceData; projects: ProjectSummary[]; variant?: "band" | "panel" }) {
  const panel = variant === "panel";
  const ranking = data.rankings[0];
  const topProjects = ranking?.items.slice(0, 4) ?? [];
  const nameById = new Map(projects.map((project) => [project.id, project.name]));
  const experiences = data.experiences.slice(0, 3);

  return (
    <section aria-labelledby="home-player-choice-title" className={panel ? "space-y-gap-card" : "mb-gap-page space-y-gap-card"}>
      <div className={panel ? "flex items-start justify-between gap-2" : "flex flex-wrap items-end justify-between gap-row-md"}>
        <div>
          <p className="text-fluid-2xs font-semibold uppercase tracking-[0.12em] text-accent">Community-Entdeckung</p>
          <h2 id="home-player-choice-title" className={panel ? "display-title mt-1 text-fluid-xl font-bold leading-[var(--lh-tight)]" : "display-title mt-1 text-fluid-3xl font-bold leading-[var(--lh-tight)] sm:text-fluid-4xl"}>
            Player Choice
          </h2>
          {!panel && (
            <p className="mt-2 max-w-2xl text-fluid-base text-ink-secondary">
              Empfehlungen aus dem, was Spieler:innen tatsächlich erleben — Community-Rankings und kuratierte Auswahl klar getrennt.
            </p>
          )}
        </div>
        <Link href="/player-choice" className={buttonClass("secondary", panel ? "sm" : "md")}>
          {panel ? "Player Choice" : "Zur Player Choice"} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div className={panel ? "grid gap-gap-card" : "grid items-start gap-gap-card lg:grid-cols-3"}>
        <Card className={cx("glass-surface flex flex-col p-pad-md", !panel && "lg:col-span-2 lg:p-pad-lg")}>
          {ranking ? (
            <>
              <div className="mb-row-md flex flex-wrap items-center justify-between gap-2">
                <h3 className="display-title text-fluid-xl font-bold">{ranking.title}</h3>
                <Badge tone="accent">Community</Badge>
              </div>
              <ol className="grid list-none gap-row-md" aria-label={`${ranking.title}: Top-Projekte`}>
                {topProjects.map((project, index) => (
                  <ProjectCard key={project.id} p={project} variant="compact" rank={index + 1} />
                ))}
              </ol>
              <p className="mt-row-md text-fluid-2xs text-ink-muted">{ranking.description}</p>
              <div className="mt-row-lg flex flex-wrap items-center justify-between gap-row-md border-t border-border pt-row-md">
                <p className="text-fluid-2xs text-ink-muted">Community-Ranking · fiktive Demo-Daten · Reihenfolge ohne Autorität</p>
                <Link href="/player-choice#rankings" className={buttonClass("primary", "md")}>
                  Gib deine Stimme ab <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </>
          ) : (
            <p className="text-fluid-sm text-ink-muted">Keine Community-Rankings vorhanden.</p>
          )}
        </Card>

        <Card className="glass-surface flex flex-col p-pad-md">
          <div className="mb-row-md flex items-center justify-between gap-2">
            <h3 className="display-title text-fluid-xl font-bold">Frische Spielerfahrungen</h3>
            <Badge tone="neutral">Reviews</Badge>
          </div>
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
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-row-md">
            <p className="text-fluid-2xs text-ink-muted">Positive und kritische Aspekte gleichwertig</p>
            <Link href="/player-choice#erfahrungen" className="text-fluid-xs font-semibold text-accent hover:underline">
              Erfahrungen ansehen →
            </Link>
          </div>
        </Card>
      </div>
    </section>
  );
}
