"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, ChartNoAxesColumn, RefreshCw, Sparkles, TrendingUp } from "lucide-react";
import { cx } from "@/ui/primitives";

const icons = { rising: TrendingUp, "new-releases": Sparkles, updates: RefreshCw, ranks: ChartNoAxesColumn };

export function DiscoverySwitcher({ panels }: {
  panels: { key: keyof typeof icons; title: string; href: string; content: ReactNode }[];
}) {
  const [selected, setSelected] = useState(0);
  const current = panels[selected] ?? panels[0];
  return (
    <section aria-label="Mods entdecken" className="min-w-0">
      <div className="landing-controls flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Entdecken" className="flex flex-wrap gap-1">
          {panels.map(({ key, title }, index) => {
            const Icon = icons[key];
            return (
              <button key={key} type="button" aria-pressed={current.key === key} aria-controls="discovery-results"
                onClick={() => setSelected(index)}
                className={cx("inline-flex items-center gap-2 rounded-full px-3 py-2 text-fluid-sm font-semibold transition-colors",
                  current.key === key ? "bg-accent-soft text-accent" : "text-ink-secondary hover:bg-surface-raised")}>
                <Icon className="size-4" aria-hidden />{title}
              </button>
            );
          })}
        </div>
        <Link href={current.href} className="inline-flex items-center gap-1 text-fluid-sm font-semibold text-accent hover:underline">
          Alle Mods <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </div>
      <div id="discovery-results" role="region" aria-label={current.title} key={current.key}>{current.content}</div>
    </section>
  );
}
