"use client";
/**
 * Gewichtungspopover (PT-BMD-004-A1): kompakte interaktive Kontrolle für die
 * persönliche Entdeckung. Ersetzt permanente Weighted-Discovery-Erklärsektionen;
 * das öffentliche Ranking bleibt unverändert 50/50.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { ProjectSummary } from "@/contracts/project";
import { DISCOVERY_PRESETS, rankForDiscovery, type DiscoveryPreset } from "@/services/weighted-discovery";
import { ProjectCard } from "@/ui/domain/project-card";
import { useDiscoveryWeights } from "@/ui/domain/use-discovery-weights";
import { Button, cx } from "@/ui/primitives";
import { SlidersHorizontal, UsersRound } from "lucide-react";

const PRESETS: { id: DiscoveryPreset; label: string; hint: string }[] = [
  { id: "community-first", label: "Community First", hint: "80 % Community" },
  { id: "balanced", label: "Balanced", hint: "50 / 50" },
  { id: "popular-first", label: "Popular First", hint: "80 % Reichweite" },
];

export function WeightingPopover({ projects, className }: { projects: ProjectSummary[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { weights, updateWeights, hasCustomWeights } = useDiscoveryWeights();

  const ranked = useMemo(() => rankForDiscovery(projects, weights), [projects, weights]);
  const activePreset = PRESETS.find(({ id }) => {
    const preset = DISCOVERY_PRESETS[id];
    return preset.community === weights.community && preset.reach === weights.reach;
  })?.id;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    const onClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  // Persönliche Gewichtung nur anzeigen, wenn tatsächlich eine abgegeben wurde.
  if (!hasCustomWeights) return null;

  return (
    <div ref={containerRef} className={cx("relative", className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
        className={cx(
          "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-fluid-xs font-semibold transition-colors",
          open ? "border-transparent bg-accent text-accent-ink shadow-sm" : "border-border-strong text-ink-secondary hover:bg-surface-raised hover:text-ink",
        )}
      >
        <SlidersHorizontal className="size-3.5" aria-hidden />
        Gewichtung
        <span className="tabular-nums font-normal text-ink-muted">{weights.community}/{weights.reach}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Persönliche Gewichtung anpassen"
          className="animate-modal-pop absolute right-0 top-full z-30 mt-2 w-[21rem] max-w-[calc(100vw-2rem)] rounded-xl border border-border-strong bg-surface p-pad-md shadow-[var(--shadow-elevated)]"
        >
          <div className="mb-row-md grid grid-cols-3 gap-2">
            {PRESETS.map(({ id, label, hint }) => (
              <Button
                key={id}
                type="button"
                variant={activePreset === id ? "primary" : "secondary"}
                size="sm"
                className="flex h-auto min-h-11 flex-col gap-0.5 px-2 py-2"
                aria-pressed={activePreset === id}
                onClick={() => updateWeights(DISCOVERY_PRESETS[id].community)}
              >
                <span>{label}</span>
                <span className={cx("text-fluid-2xs font-normal", activePreset === id ? "text-accent-ink/75" : "text-ink-muted")}>{hint}</span>
              </Button>
            ))}
          </div>

          <label htmlFor="weighting-popover-community" className="mb-1 flex items-center justify-between gap-3 text-fluid-xs font-medium">
            <span className="inline-flex items-center gap-1.5"><UsersRound className="size-3.5 text-accent" aria-hidden /> Community-Stimmen</span>
            <span className="tabular-nums">{weights.community} %</span>
          </label>
          <input
            id="weighting-popover-community"
            type="range"
            min="0"
            max="100"
            step="5"
            value={weights.community}
            onChange={(event) => updateWeights(Number(event.target.value))}
            className="w-full accent-[var(--accent)]"
            aria-valuetext={`${weights.community} Prozent Community, ${weights.reach} Prozent Reichweite`}
          />
          <div className="mt-1 flex justify-between text-fluid-2xs text-ink-muted"><span>Mehr Reichweite</span><span>Mehr Community</span></div>

          <div className="mt-row-md rounded-lg bg-surface-raised p-2.5 text-fluid-2xs leading-relaxed text-ink-secondary">
            Deine Auswahl ändert nur die persönliche Entdeckung. Das öffentliche Standardranking bleibt 50 / 50.
          </div>

          {ranked.length > 0 && (
            <div className="mt-row-md">
              <p className="mb-row-sm text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">Nach deiner Gewichtung</p>
              <ol className="grid list-none gap-row-sm" aria-label="Projekte nach deiner Gewichtung">
                {ranked.slice(0, 3).map((project, index) => (
                  <ProjectCard key={project.id} p={project} variant="compact" rank={index + 1} />
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
