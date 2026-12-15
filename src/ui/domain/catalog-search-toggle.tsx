"use client";

import { Search } from "lucide-react";
import { useRef, type ReactNode } from "react";

export function CatalogSearchToggle({ children, label, active, compact }: {
  children: ReactNode;
  label: string;
  active: boolean;
  compact: boolean;
}) {
  const trigger = useRef<HTMLElement>(null);

  if (!compact) return children;

  return (
    <details className="relative w-fit open:z-20"
      onToggle={event => {
        if (event.currentTarget.open) event.currentTarget.querySelector("input")?.focus();
      }}
      onKeyDown={event => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        event.preventDefault();
        event.currentTarget.open = false;
        trigger.current?.focus();
      }}
    >
      <summary ref={trigger} title={label} aria-label={label}
        className={`grid size-10 cursor-pointer list-none place-items-center rounded-lg border focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden ${active ? "border-accent bg-accent-soft text-accent" : "border-border-strong text-ink-secondary hover:bg-surface-raised"}`}>
        <Search className="size-4" aria-hidden />
      </summary>
      <div className="absolute left-0 top-full mt-row-sm w-[min(22rem,calc(100vw-5rem))] rounded-lg border border-border-strong bg-surface p-pad-sm shadow-[var(--shadow-card)]">
        {children}
      </div>
    </details>
  );
}
