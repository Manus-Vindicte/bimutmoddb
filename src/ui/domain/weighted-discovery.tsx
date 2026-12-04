"use client";

import { useEffect, useMemo, useState } from "react";
import type { ProjectSummary } from "@/contracts/project";
import { DISCOVERY_PRESETS, rankForDiscovery, type DiscoveryPreset, type DiscoveryWeights } from "@/services/weighted-discovery";
import { ProjectCard } from "@/ui/domain/project-card";
import { Button, cx } from "@/ui/primitives";
import { Activity, SlidersHorizontal, UsersRound } from "lucide-react";

const STORAGE_KEY = "bismut-discovery-weights-v1";
const PRESETS: { id: DiscoveryPreset; label: string; hint: string }[] = [
  { id: "community-first", label: "Community First", hint: "80 % Community" },
  { id: "balanced", label: "Balanced", hint: "50 / 50" },
  { id: "popular-first", label: "Popular First", hint: "80 % Reichweite" },
];

export function WeightedDiscovery({ projects, compact = false }: { projects: ProjectSummary[]; compact?: boolean }) {
  const [weights, setWeights] = useState<DiscoveryWeights>(DISCOVERY_PRESETS.balanced);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as DiscoveryWeights;
      if (Number.isFinite(parsed.community) && parsed.community >= 0 && parsed.community <= 100) {
        setWeights({ community: parsed.community, reach: 100 - parsed.community });
      }
    } catch { /* Local demo preference is optional. */ }
  }, []);

  const ranked = useMemo(() => rankForDiscovery(projects, weights), [projects, weights]);
  const activePreset = PRESETS.find(({ id }) => {
    const preset = DISCOVERY_PRESETS[id];
    return preset.community === weights.community && preset.reach === weights.reach;
  })?.id;

  function updateWeights(community: number) {
    const next = { community, reach: 100 - community };
    setWeights(next);
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* The control remains usable without storage. */ }
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]" aria-labelledby={compact ? "home-discovery-title" : "discovery-title"}>
      <header className="mb-row-lg flex flex-wrap items-start justify-between gap-row-md">
        <div>
          <div className="mb-1 flex items-center gap-2 text-fluid-2xs font-semibold uppercase tracking-wide text-accent"><SlidersHorizontal className="size-3.5" aria-hidden /> Deine Entdeckung</div>
          <h2 id={compact ? "home-discovery-title" : "discovery-title"} className="display-title text-fluid-xl font-bold">Gewichte Community und Reichweite</h2>
          {!compact && <p className="mt-1 max-w-prose text-fluid-sm text-ink-secondary">Das öffentliche Ranking bleibt ausgeglichen. Hier kannst du die Reihenfolge nur für deine Entdeckung anpassen.</p>}
        </div>
        <span className="rounded-full border border-border bg-surface-raised px-3 py-1 text-fluid-xs font-semibold tabular-nums">{weights.community} % Community · {weights.reach} % Reichweite</span>
      </header>

      <div className="grid gap-row-lg lg:grid-cols-[minmax(0,1.1fr)_minmax(15rem,.9fr)]">
        <div>
          <div className="mb-row-md grid grid-cols-3 gap-2">
            {PRESETS.map(({ id, label, hint }) => (
              <Button key={id} type="button" variant={activePreset === id ? "primary" : "secondary"} size="sm" className="h-auto min-h-11 flex-col gap-0.5 px-2 py-2" aria-pressed={activePreset === id} onClick={() => updateWeights(DISCOVERY_PRESETS[id].community)}>
                <span>{label}</span><span className={cx("text-fluid-2xs font-normal", activePreset === id ? "text-accent-ink/75" : "text-ink-muted")}>{hint}</span>
              </Button>
            ))}
          </div>
          <label htmlFor={compact ? "home-community-weight" : "community-weight"} className="mb-1 flex items-center justify-between gap-3 text-fluid-xs font-medium">
            <span className="inline-flex items-center gap-1.5"><UsersRound className="size-3.5 text-accent" aria-hidden /> Community-Stimmen</span>
            <span>{weights.community} %</span>
          </label>
          <input id={compact ? "home-community-weight" : "community-weight"} type="range" min="0" max="100" step="5" value={weights.community} onChange={(event) => updateWeights(Number(event.target.value))} className="w-full accent-[var(--accent)]" aria-valuetext={`${weights.community} Prozent Community, ${weights.reach} Prozent Reichweite`} />
          <div className="mt-1 flex justify-between text-fluid-2xs text-ink-muted"><span>Mehr Reichweite</span><span>Mehr Community</span></div>
          <div className="mt-row-md flex items-start gap-2 rounded-lg bg-surface-raised p-3 text-fluid-2xs leading-relaxed text-ink-secondary">
            <Activity className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
            <p>Öffentliches Standardranking: 50 / 50. Projekte ohne Bewertungen erhalten einen neutralen Community-Wert; fehlende Stimmen ziehen sie nicht nach unten.</p>
          </div>
        </div>

        <ol className={cx("grid gap-row-md", compact ? "sm:grid-cols-2" : "")} aria-label="Projekte nach deiner Gewichtung">
          {ranked.slice(0, compact ? 2 : 5).map((project, index) => (
            <li key={project.id} className="relative min-w-0">
              <span className="absolute left-2 top-2 z-10 grid size-6 place-items-center rounded-full border border-border bg-surface/95 text-fluid-2xs font-bold tabular-nums shadow-sm">{index + 1}</span>
              <ProjectCard p={project} variant="compact" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
