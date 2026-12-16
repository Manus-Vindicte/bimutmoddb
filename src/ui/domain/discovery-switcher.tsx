"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { Locale } from "@/contracts/common";
import { translate } from "@/i18n/dictionary";
import { cx } from "@/ui/primitives";

const icons = {
  rising: TrendingUp,
  "new-releases": Sparkles,
  updates: RefreshCw,
  ranks: ChartNoAxesColumn,
};

export interface DiscoveryPanelItem {
  key: keyof typeof icons;
  title: string;
  href: string;
  content: ReactNode;
}

export function DiscoverySwitcher({
  panels,
  mixedSlides = [],
  locale = "de",
}: {
  panels: DiscoveryPanelItem[];
  mixedSlides?: ReactNode[];
  locale?: Locale;
}) {
  const hasMixed = mixedSlides.length > 0;
  const [selected, setSelected] = useState<number | null>(hasMixed ? null : 0);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (selected !== null || !hasMixed || mixedSlides.length <= 1 || paused || hovered || reducedMotion) {
      return;
    }
    const timer = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % mixedSlides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [selected, hasMixed, mixedSlides.length, paused, hovered, reducedMotion]);

  const current = selected === null ? null : (panels[selected] ?? panels[0]);
  const regionLabel = current ? current.title : translate(locale, "discovery.mixedLabel");
  const activeHref = current ? current.href : "/mods";
  const safeSlide = mixedSlides.length > 0 ? slide % mixedSlides.length : 0;

  return (
    <section aria-label={translate(locale, "discovery.sectionLabel")} className="min-w-0">
      <div className="landing-controls-bar flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label={translate(locale, "discovery.areasLabel")}
          className="landing-controls flex flex-wrap gap-1"
        >
          {panels.map(({ key, title }, index) => {
            const Icon = icons[key];
            const isPressed = current?.key === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isPressed}
                aria-controls="discovery-results"
                onClick={() => setSelected(isPressed && hasMixed ? null : index)}
                className={cx(
                  "inline-flex items-center gap-2 rounded-full px-3 py-2 text-fluid-sm font-semibold transition-colors",
                  isPressed ? "bg-accent-soft text-accent" : "text-ink-secondary hover:bg-surface-raised",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {title}
              </button>
            );
          })}
        </div>

        <div className="landing-carousel-bar flex flex-wrap items-center gap-row-md">
          {hasMixed && (
            <button
              type="button"
              aria-pressed={selected === null}
              aria-controls="discovery-results"
              onClick={() => setSelected(null)}
              className={cx(
                "inline-flex items-center gap-row-sm rounded-full px-3 py-1.5 text-fluid-xs font-semibold transition-colors",
                selected === null
                  ? "bg-accent-soft text-accent"
                  : "border border-border text-ink-secondary hover:bg-surface-raised",
              )}
            >
              <Layers className="size-3.5" aria-hidden />
              {translate(locale, "discovery.mixed")}
            </button>
          )}

          {selected === null && mixedSlides.length > 1 && (
            <div className="flex items-center gap-row-xs rounded-full border border-border bg-surface px-row-sm py-row-xs">
              <button
                type="button"
                aria-label={translate(locale, "discovery.carouselPrev")}
                title={translate(locale, "discovery.carouselPrev")}
                onClick={() => setSlide((prev) => (prev - 1 + mixedSlides.length) % mixedSlides.length)}
                className="grid size-7 place-items-center rounded-full text-ink-secondary hover:bg-surface-raised hover:text-ink"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </button>
              <div className="flex items-center gap-row-xs px-row-sm" aria-label={translate(locale, "discovery.carouselSlide", { current: safeSlide + 1, total: mixedSlides.length })}>
                {mixedSlides.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={translate(locale, "discovery.carouselSlide", { current: index + 1, total: mixedSlides.length })}
                    aria-current={index === safeSlide ? "true" : undefined}
                    onClick={() => setSlide(index)}
                    className={cx(
                      "h-1.5 rounded-full transition-all",
                      index === safeSlide ? "w-5 bg-accent" : "w-1.5 bg-ink-muted/40 hover:bg-ink-secondary",
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label={translate(locale, "discovery.carouselNext")}
                title={translate(locale, "discovery.carouselNext")}
                onClick={() => setSlide((prev) => (prev + 1) % mixedSlides.length)}
                className="grid size-7 place-items-center rounded-full text-ink-secondary hover:bg-surface-raised hover:text-ink"
              >
                <ChevronRight className="size-4" aria-hidden />
              </button>
              {!reducedMotion && (
                <button
                  type="button"
                  aria-label={paused ? translate(locale, "discovery.carouselPlay") : translate(locale, "discovery.carouselPause")}
                  title={paused ? translate(locale, "discovery.carouselPlay") : translate(locale, "discovery.carouselPause")}
                  onClick={() => setPaused((prev) => !prev)}
                  className="grid size-7 place-items-center rounded-full text-ink-secondary hover:bg-surface-raised hover:text-ink"
                >
                  {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
                </button>
              )}
            </div>
          )}

          <Link
            href={activeHref}
            className="inline-flex items-center gap-1 text-fluid-sm font-semibold text-accent hover:underline"
          >
            {translate(locale, "discovery.allMods")} <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>

      <div
        id="discovery-results"
        role="region"
        aria-label={regionLabel}
        key={current ? current.key : "mixed"}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <h2 className="sr-only">{regionLabel}</h2>
        {current ? (
          current.content
        ) : (
          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(-${safeSlide * 100}%)` }}
            >
              {mixedSlides.map((slideContent, index) => (
                <div
                  key={index}
                  className="w-full shrink-0"
                  aria-hidden={index !== safeSlide}
                  inert={index !== safeSlide || undefined}
                >
                  {slideContent}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
