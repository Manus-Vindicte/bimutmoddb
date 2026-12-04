"use client";
/**
 * Player Choice: Empfehlungsaspekte.
 * Rein präsentational - Positive/Total-Werte kommen aus dem Read-Model,
 * hier wird nur gefiltert und visualisiert.
 */
import type { PlayerAspect } from "@/contracts/discovery";
import { AnimatedNumber } from "@/ui/motion";
import { ProgressBar, SectionHeading, cx } from "@/ui/primitives";
import { ToggleChip } from "@/ui/interactive";
import { MousePointerClick } from "lucide-react";
import { ASPECT_HINTS, ASPECT_ICONS, percent } from "./player-choice-data";

export function AspectOverview({
  aspects,
  active,
  onSelect,
}: {
  aspects: PlayerAspect[];
  active: PlayerAspect["key"] | null;
  onSelect: (key: PlayerAspect["key"] | null) => void;
}) {
  return (
    <section id="player-choice-aspekte" aria-label="Woran Spieler:innen ihre Empfehlung festmachen">
      <SectionHeading
        eyebrow="Strukturierte Empfehlungen"
        title="Woran Spieler:innen ihre Empfehlung festmachen"
        sub="Vier nachvollziehbare Aspekte statt einer einzelnen Sterne-Zahl. Wähle einen Aspekt, um die geteilten Erfahrungen darunter zu filtern."
        action={
          <ToggleChip
            label="Alle Aspekte"
            active={active === null}
            onClick={() => onSelect(null)}
            title="Filter aufheben"
          />
        }
      />

      <ul className="grid gap-gap-card sm:grid-cols-2 xl:grid-cols-4">
        {aspects.map((aspect) => {
          const Icon = ASPECT_ICONS[aspect.key];
          const share = percent(aspect.positive, aspect.total);
          const isActive = active === aspect.key;
          return (
            <li key={aspect.key}>
              <button
                type="button"
                onClick={() => onSelect(isActive ? null : aspect.key)}
                aria-pressed={isActive}
                className={cx(
                  "fluid-press group flex h-full w-full flex-col rounded-xl border p-pad-sm text-left shadow-[var(--shadow-card)] transition-colors",
                  isActive
                    ? "border-accent bg-accent-soft/60"
                    : "border-border bg-surface hover:border-border-glow hover:bg-surface-raised",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span
                    className={cx(
                      "grid size-9 place-items-center rounded-lg transition-colors",
                      isActive ? "bg-accent text-accent-ink" : "bg-accent-soft text-accent",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="tabular-nums text-fluid-2xl font-bold leading-none">
                    <AnimatedNumber value={share} />
                    <span className="text-fluid-sm font-semibold text-ink-muted"> %</span>
                  </span>
                </span>

                <span className="mt-row-md block text-fluid-base font-semibold text-ink">
                  {aspect.label}
                </span>
                <span className="mt-0.5 block text-fluid-2xs leading-relaxed text-ink-muted">
                  {ASPECT_HINTS[aspect.key]}
                </span>

                <span className="mt-row-md block">
                  <ProgressBar value={share} label={`${aspect.label}: ${share} Prozent positiv`} />
                </span>
                <span className="mt-row-sm flex items-center justify-between gap-2 text-fluid-2xs text-ink-muted">
                  <span className="tabular-nums">
                    {aspect.positive} von {aspect.total} positiv
                  </span>
                  <span
                    className={cx(
                      "font-medium",
                      isActive ? "text-accent" : "text-ink-muted opacity-0 transition-opacity group-hover:opacity-100",
                    )}
                  >
                    {isActive ? "Filter aktiv" : "Filtern"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-row-md flex items-center gap-1.5 text-fluid-2xs text-ink-muted">
        <MousePointerClick className="size-3.5 shrink-0" aria-hidden />
        Ein Klick auf einen Aspekt filtert die Erfahrungen im nächsten Abschnitt.
      </p>
    </section>
  );
}
