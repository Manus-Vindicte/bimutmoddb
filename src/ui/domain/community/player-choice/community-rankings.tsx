"use client";
/**
 * Player Choice: Community-Rankings.
 * Die Reihenfolge kommt fertig aus dem Read-Model; die UI zeigt sie nur an
 * und bietet eine lokale "Merken"-Aktion. Bewusst getrennt von redaktionellen
 * Empfehlungen (siehe RecommendationSplit).
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import type { CommunityRanking } from "@/contracts/discovery";
import { addToLibrary, removeFromLibrary } from "@/services/workspace";
import { useDemoState } from "@/services/store";
import { ProjectCover } from "@/ui/media";
import { Badge, Button, SectionHeading, cx } from "@/ui/primitives";
import { BookmarkCheck, BookmarkPlus, Compass } from "lucide-react";
import { RANKING_META, RANKING_SIGNAL_HINT, projectHref, topExperienceAspect } from "./player-choice-data";
import type { PlayerAspect, PlayerExperience } from "@/contracts/discovery";

export function CommunityRankings({
  rankings,
  experiences,
  aspects,
}: {
  rankings: CommunityRanking[];
  experiences: PlayerExperience[];
  aspects: PlayerAspect[];
}) {
  const ordered = useMemo(() => [...rankings].sort((a, b) => a.order - b.order), [rankings]);
  const [activeId, setActiveId] = useState(ordered[0]?.id ?? "");
  const active = ordered.find((ranking) => ranking.id === activeId) ?? ordered[0];
  const library = useDemoState().library;

  if (!active) return null;

  const meta = RANKING_META[active.signal];
  const RankingIcon = meta.icon;

  return (
    <section id="player-choice-rankings" aria-label="Rankings aus geteilten Erfahrungen">
      <SectionHeading
        eyebrow="Community-Signale"
        title="Rankings aus geteilten Erfahrungen"
        sub="Diese Listen entstehen aus Bewertungen, Reichweite und Aufmerksamkeit der Community. Sie sind keine redaktionelle Auswahl und keine Kaufempfehlung."
        action={
          <Badge tone="accent">
            <Compass className="size-3" aria-hidden /> Unabhängig von der Redaktion
          </Badge>
        }
      />

      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-card)]">
        <div
          role="tablist"
          aria-label="Community-Rankings"
          className="flex flex-wrap gap-1.5 border-b border-border bg-surface-raised/60 p-pad-sm"
        >
          {ordered.map((ranking) => {
            const tabMeta = RANKING_META[ranking.signal];
            const TabIcon = tabMeta.icon;
            const isActive = ranking.id === active.id;
            return (
              <button
                key={ranking.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                aria-controls={`ranking-panel-${ranking.id}`}
                id={`ranking-tab-${ranking.id}`}
                onClick={() => setActiveId(ranking.id)}
                onKeyDown={(event) => {
                  const tabs = Array.from(
                    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [],
                  );
                  const currentIndex = tabs.indexOf(event.currentTarget);
                  const nextIndex = event.key === "ArrowRight"
                    ? (currentIndex + 1) % tabs.length
                    : event.key === "ArrowLeft"
                      ? (currentIndex - 1 + tabs.length) % tabs.length
                      : event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? tabs.length - 1
                          : -1;
                  if (nextIndex >= 0) {
                    event.preventDefault();
                    setActiveId(ordered[nextIndex].id);
                    tabs[nextIndex]?.focus();
                  }
                }}
                className={cx(
                  "fluid-press inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-fluid-sm transition-colors",
                  isActive
                    ? "bg-accent text-accent-ink font-semibold shadow-sm"
                    : "text-ink-secondary hover:bg-surface hover:text-ink",
                )}
              >
                <TabIcon className="size-3.5" aria-hidden />
                {tabMeta.label}
                <span className="tabular-nums text-fluid-2xs opacity-70">{ranking.items.length}</span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`ranking-panel-${active.id}`}
          aria-labelledby={`ranking-tab-${active.id}`}
          className="p-pad-md"
        >
          <div className="mb-row-lg flex flex-wrap items-start justify-between gap-row-md">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid size-10 place-items-center rounded-lg bg-accent-soft text-accent">
                  <RankingIcon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-fluid-lg font-bold leading-tight">{active.title}</h3>
                  <p className="mt-0.5 text-fluid-xs text-ink-secondary">{active.description}</p>
                </div>
              </div>
              <p className="mt-row-md max-w-prose text-fluid-2xs text-ink-muted">
                {RANKING_SIGNAL_HINT[active.signal]}
              </p>
            </div>
            <Badge tone="neutral">Community-Signal</Badge>
          </div>

          <ol className="grid gap-row-sm sm:grid-cols-2">
            {active.items.map((project, index) => {
              const inLibrary = library.some((entry) => entry.projectId === project.id);
              const pct = project.positiveRate === null ? null : Math.round(project.positiveRate * 100);
              const projectAspectKey = topExperienceAspect(project.id, experiences);
              const aspectLabel = projectAspectKey
                ? aspects.find((entry) => entry.key === projectAspectKey)?.label
                : null;

              return (
                <li
                  key={project.id}
                  className="flex items-center gap-row-sm rounded-lg border border-border bg-surface-raised/50 p-2 transition-colors hover:border-border-glow"
                >
                  <span
                    aria-hidden
                    className={cx(
                      "grid size-7 shrink-0 place-items-center rounded-full text-fluid-2xs font-bold tabular-nums",
                      index === 0
                        ? "bg-oresoft text-ore"
                        : index === 1
                          ? "bg-accent-soft text-accent"
                          : "bg-surface text-ink-muted border border-border",
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="sr-only">Platz {index + 1}:</span>

                  <Link href={projectHref(project)} className="group flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="w-11 shrink-0 overflow-hidden rounded-md">
                      <ProjectCover hue={project.coverHue} label={project.name} variant="compact" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-fluid-sm font-semibold transition-colors group-hover:text-accent">
                        {project.name}
                      </span>
                      <span className="block truncate text-fluid-2xs text-ink-muted">
                        <span className="tabular-nums">{project.reviewCount} Bewertungen</span>
                        {pct !== null && <span className="tabular-nums"> · {pct} % positiv</span>}
                        {aspectLabel && <span> · {aspectLabel}</span>}
                      </span>
                    </span>
                  </Link>

                  <Button
                    variant={inLibrary ? "ghost" : "secondary"}
                    size="sm"
                    onClick={() => (inLibrary ? removeFromLibrary(project.id) : addToLibrary(project.id))}
                    aria-pressed={inLibrary}
                    title={inLibrary ? "Aus der Demo-Bibliothek entfernen" : "In die Demo-Bibliothek legen"}
                  >
                    {inLibrary ? (
                      <BookmarkCheck className="size-3.5 text-accent" aria-hidden />
                    ) : (
                      <BookmarkPlus className="size-3.5" aria-hidden />
                    )}
                    <span className="hidden sm:inline">{inLibrary ? "Gemerkt" : "Merken"}</span>
                  </Button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <p className="mt-row-md text-fluid-2xs text-ink-muted">
        „Merken“ legt das Projekt in deine lokale Demo-Bibliothek. Rankings selbst bleiben
        unverändert und werden nicht von einzelnen Klicks beeinflusst.
      </p>
    </section>
  );
}
