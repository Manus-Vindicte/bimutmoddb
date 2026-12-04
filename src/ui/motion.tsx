"use client";
/**
 * Motion-Fluid Portfolio Primitives (D-015):
 * GPU-kompositierte Motion-Wrapper, Pointer-Spotlight, Scroll-Fortschritt und
 * Ambient-Aurora. Respektiert strikt prefers-reduced-motion.
 */
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import clsx from "clsx";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ---------------- Scroll-Fortschrittsbalken ---------------- */

export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = barRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scaleX(${ratio})`;
      el.style.opacity = ratio > 0.01 ? "1" : "0";
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden
      ref={barRef}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-accent via-ore to-trust opacity-0 transition-opacity duration-200"
      style={{ transform: "scaleX(0)" }}
    />
  );
}

/* ---------------- Viewport-Reveal ---------------- */

export function FluidReveal({
  children,
  delay = 0,
  className,
  immediate = false,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(immediate);

  useEffect(() => {
    if (immediate || prefersReducedMotion()) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 1.05) {
      setShown(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          obs.disconnect();
        }
      },
      { threshold: 0.04, rootMargin: "48px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [immediate]);

  return (
    <div
      ref={ref}
      className={clsx(shown ? "animate-reveal" : "opacity-0 translate-y-2", className)}
      style={shown && delay > 0 ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/* ---------------- Pointer Spotlight Surface ---------------- */

export function onSpotlightMove(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const rect = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
  const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
  e.currentTarget.style.setProperty("--mx", `${x.toFixed(1)}%`);
  e.currentTarget.style.setProperty("--my", `${y.toFixed(1)}%`);
}

export function SpotlightBox({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article" | "li";
}) {
  return (
    <Tag onPointerMove={onSpotlightMove} className={clsx("fluid-card", className)}>
      {children}
    </Tag>
  );
}

/* ---------------- Ambient Aurora Orbs ---------------- */

export function FluidAurora({ tone = "hero" }: { tone?: "hero" | "area" }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="aurora-orb absolute -left-24 -top-24 size-80 rounded-full blur-3xl"
        style={{
          background:
            tone === "hero"
              ? "radial-gradient(circle, rgba(82,204,169,0.28) 0%, transparent 70%)"
              : "radial-gradient(circle, var(--spotlight) 0%, transparent 72%)",
        }}
      />
      <div
        className="aurora-orb-alt absolute -bottom-28 right-8 size-96 rounded-full blur-3xl"
        style={{
          background:
            tone === "hero"
              ? "radial-gradient(circle, rgba(223,158,87,0.22) 0%, transparent 70%)"
              : "radial-gradient(circle, var(--mesh-b) 0%, transparent 72%)",
        }}
      />
      {tone === "hero" && (
        <div
          className="aurora-orb absolute left-1/2 top-1/3 size-64 -translate-x-1/2 rounded-full blur-3xl"
          style={{
            background: "radial-gradient(circle, rgba(176,151,224,0.16) 0%, transparent 70%)",
          }}
        />
      )}
    </div>
  );
}

/* ---------------- Animated Counter ---------------- */

export function AnimatedNumber({ value, locale = "de-DE" }: { value: number; locale?: string }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion() || value === 0) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 520;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(value * eased));
      if (p < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);

  return <span className="tabular-nums">{display.toLocaleString(locale)}</span>;
}
