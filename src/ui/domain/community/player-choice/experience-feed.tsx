"use client";
/**
 * Player Choice: geteilte Spielerfahrungen.
 * Positive Erfahrungen und ehrliche Trade-offs stehen gleichwertig nebeneinander.
 * Sortierung/Inhalte kommen aus dem Read-Model; hier nur Filter und Demo-Interaktion.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ProjectSummary } from "@/contracts/project";
import type { PlayerAspect, PlayerExperience } from "@/contracts/discovery";
import { Button, EmptyState, SectionHeading, cx } from "@/ui/primitives";
import { ToggleChip } from "@/ui/interactive";
import { ThumbsUp } from "lucide-react";
import {
  ASPECT_ICONS,
  SENTIMENT_META,
  experienceSentimentCounts,
  filterExperiences,
  projectHref,
  type ExperienceSentimentFilter,
} from "./player-choice-data";

const HELPFUL_KEY = "bismut-moddb-demo/player-choice-helpful-v1";

const SENTIMENT_FILTERS: { key: ExperienceSentimentFilter; label: string }[] = [
  { key: "all", label: "Alle" },
  { key: "positive", label: "Positiv" },
  { key: "tradeoff", label: "Trade-offs" },
];

export function ExperienceFeed({
  experiences,
  aspects,
  projects,
  aspect,
  onResetAspect,
}: {
  experiences: PlayerExperience[];
  aspects: PlayerAspect[];
  projects: ProjectSummary[];
  aspect: PlayerAspect["key"] | null;
  onResetAspect: () => void;
}) {
  const [sentiment, setSentiment] = useState<ExperienceSentimentFilter>("all");
  const [helpful, setHelpful] = useState<Record<string, boolean>>({});
  const [lastAspect, setLastAspect] = useState(aspect);

  // Aspektwechsel: Sentiment-Filter im selben Render zurücksetzen, damit nie
  // kurzzeitig eine leere Liste aufblitzt.
  if (lastAspect !== aspect) {
    setLastAspect(aspect);
    setSentiment("all");
  }

  // Demo-Interaktion: "hilfreich"-Markierungen lokal persistieren.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(HELPFUL_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Record<string, unknown>;
      const next: Record<string, boolean> = {};
      for (const [key, value] of Object.entries(parsed)) if (value === true) next[key] = true;
      setHelpful(next);
    } catch {
      /* Demo läuft ohne Persistenz weiter */
    }
  }, []);

  function toggleHelpful(id: string) {
    setHelpful((current) => {
      const next = { ...current };
      if (next[id]) delete next[id];
      else next[id] = true;
      try {
        window.localStorage.setItem(HELPFUL_KEY, JSON.stringify(next));
      } catch {
        /* Demo läuft ohne Persistenz weiter */
      }
      return next;
    });
  }

  const counts = experienceSentimentCounts(experiences, aspect);
  const visible = filterExperiences(experiences, aspect, sentiment);

  const projectById = useMemo(() => {
    const map = new Map<string, ProjectSummary>();
    for (const project of projects) map.set(project.id, project);
    return map;
  }, [projects]);

  const aspectLabel = aspect ? aspects.find((entry) => entry.key === aspect)?.label ?? aspect : null;

  return (
    <section id="player-choice-erfahrungen" aria-label="Was Spieler:innen tatsächlich berichten">
      <SectionHeading
        eyebrow="Aus der Community"
        title="Was Spieler:innen tatsächlich berichten"
        sub="Jede Erfahrung nennt einen Aspekt und ein konkretes Projekt. Trade-offs sind keine Warnungen, sondern ehrliche Hinweise für die eigene Entscheidung."
        action={
          aspect ? (
            <ToggleChip
              label={`Aspekt: ${aspectLabel} ✕`}
              active
              onClick={onResetAspect}
              title="Aspektfilter entfernen"
            />
          ) : undefined
        }
      />

      <div className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-row-sm border-b border-border pb-row-md">
          <div role="group" aria-label="Erfahrungen filtern" className="flex flex-wrap items-center gap-1.5">
            {SENTIMENT_FILTERS.map((filter) => (
              <ToggleChip
                key={filter.key}
                label={`${filter.label} (${counts[filter.key]})`}
                active={sentiment === filter.key}
                onClick={() => setSentiment(filter.key)}
              />
            ))}
          </div>
          <p className="text-fluid-2xs text-ink-muted" aria-live="polite">
            {aspect ? `Gefiltert nach „${aspectLabel}“` : "Alle Aspekte"} · {visible.length} von{" "}
            {counts.all} Erfahrungen
          </p>
        </div>

        {visible.length === 0 ? (
          <div className="pt-row-lg">
            <EmptyState
              title="Keine Erfahrungen zu dieser Kombination"
              hint="Zu diesem Aspekt gibt es in der Demo keine passende Rückmeldung. Setz den Filter zurück, um alle geteilten Erfahrungen zu sehen."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    onResetAspect();
                    setSentiment("all");
                  }}
                >
                  Alle Erfahrungen zeigen
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="mt-row-lg grid gap-gap-card lg:grid-cols-2">
            {visible.map((experience) => {
              const sentimentMeta = SENTIMENT_META[experience.sentiment];
              const SentimentIcon = sentimentMeta.icon;
              const aspectEntry = aspects.find((entry) => entry.key === experience.aspect);
              const AspectIcon = ASPECT_ICONS[experience.aspect];
              const project = projectById.get(experience.projectId);
              const isHelpful = helpful[experience.id] === true;
              const helpfulCount = experience.count + (isHelpful ? 1 : 0);

              return (
                <li
                  key={experience.id}
                  className={cx(
                    "flex flex-col rounded-lg border border-border border-l-4 bg-surface-raised/50 p-pad-sm",
                    experience.sentiment === "positive" ? "border-l-success" : "border-l-warning",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cx(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-fluid-2xs font-semibold",
                        experience.sentiment === "positive"
                          ? "bg-[var(--success-soft)] text-[var(--success)]"
                          : "bg-[var(--warning-soft)] text-[var(--warning)]",
                      )}
                    >
                      <SentimentIcon className="size-3" aria-hidden />
                      {sentimentMeta.label}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-fluid-2xs text-ink-secondary">
                      <AspectIcon className="size-3 text-accent" aria-hidden />
                      {aspectEntry?.label ?? experience.aspect}
                    </span>
                    {project && (
                      <Link
                        href={projectHref(project)}
                        className="ml-auto text-fluid-2xs font-medium text-ink-secondary underline-offset-2 transition-colors hover:text-accent hover:underline"
                      >
                        {project.name}
                      </Link>
                    )}
                  </div>

                  <blockquote className="mt-row-md flex-1 text-fluid-base leading-relaxed text-ink">
                    <span aria-hidden className="mr-0.5 text-accent">„</span>
                    {experience.summary}
                    <span aria-hidden className="text-accent">“</span>
                  </blockquote>

                  <div className="mt-row-md flex flex-wrap items-center justify-between gap-row-sm border-t border-border pt-row-sm">
                    <span className="tabular-nums text-fluid-2xs text-ink-muted">
                      {experience.count.toLocaleString("de-DE")} Spieler:innen teilen diese Erfahrung
                    </span>
                    <Button
                      variant={isHelpful ? "secondary" : "quiet"}
                      size="sm"
                      onClick={() => toggleHelpful(experience.id)}
                      aria-pressed={isHelpful}
                      title={isHelpful ? "Markierung entfernen" : "Als hilfreich markieren (Demo)"}
                    >
                      <ThumbsUp
                        className={cx("size-3.5", isHelpful ? "text-accent" : undefined)}
                        aria-hidden
                      />
                      {isHelpful ? `Hilfreich (${helpfulCount})` : "Hilfreich"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-row-md border-t border-border pt-row-md text-fluid-2xs text-ink-muted">
          „Hilfreich“ ist eine lokale Demo-Markierung. Sie verändert kein Ranking und wird nur in
          diesem Browser gespeichert.
        </p>
      </div>
    </section>
  );
}
