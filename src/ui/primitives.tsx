/**
 * Mineral Primitives — server- und clienttaugliche Basiskomponenten.
 * Nur Token-Variablen, keine harten Farben (PT „Nicht tun").
 * Motion-Fluid Portfolio Update (D-015).
 */
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import clsx from "clsx";
import { ChevronDown } from "lucide-react";

export const cx = clsx;

/* ---------------- Button ---------------- */

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "quiet";
export type ButtonSize = "sm" | "md" | "lg";

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className?: string) {
  return cx(
    "fluid-press inline-flex items-center justify-center gap-row-sm rounded-md font-medium w-fit max-w-full whitespace-normal text-center break-words",
    "disabled:opacity-50 disabled:pointer-events-none",
    size === "sm" && "text-fluid-xs px-pad-sm py-row-sm",
    size === "md" && "text-fluid-sm px-pad-md py-row-md",
    size === "lg" && "text-fluid-base px-pad-lg py-row-lg",
    variant === "primary" && "bg-accent text-accent-ink shadow-sm hover:brightness-110 hover:shadow-md",
    variant === "secondary" && "border border-border-strong bg-surface text-ink hover:bg-surface-raised hover:border-border-glow",
    variant === "ghost" && "text-ink-secondary hover:bg-surface-raised hover:text-ink",
    variant === "quiet" && "text-fluid-xs text-ink-muted hover:text-accent",
    variant === "danger" && "border border-danger bg-danger-soft text-danger hover:brightness-105",
    className,
  );
}

export function Button({ variant, size, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button className={buttonClass(variant, size, className)} {...rest} />;
}

/* ---------------- Badge & Status ---------------- */

export type BadgeTone = "neutral" | "accent" | "info" | "success" | "warning" | "danger" | "trust" | "ore";

const badgeTone: Record<BadgeTone, string> = {
  neutral: "bg-surface-raised text-ink-secondary border-border",
  accent: "bg-accent-soft text-accent border-transparent",
  info: "bg-info-soft text-info border-transparent",
  success: "bg-success-soft text-success border-transparent",
  warning: "bg-warning-soft text-warning border-transparent",
  danger: "bg-danger-soft text-danger border-transparent",
  trust: "bg-trust-soft text-trust border-transparent",
  ore: "bg-oresoft text-ore border-transparent",
};

export function Badge({ tone = "neutral", className, children, title }: { tone?: BadgeTone; className?: string; children: ReactNode; title?: string }) {
  return (
    <span title={title} className={cx("inline-flex items-center gap-row-sm rounded-full border px-2.5 py-row-xs text-fluid-2xs font-semibold whitespace-nowrap", badgeTone[tone], className)}>
      {children}
    </span>
  );
}

export type CapState = "available" | "missing" | "pending" | "blocked" | "not_assessed";

const capTone: Record<CapState, BadgeTone> = {
  available: "success", missing: "neutral", pending: "warning", blocked: "danger", not_assessed: "neutral",
};

export function CapabilityBadge({ state, label }: { state: CapState; label: string }) {
  return <Badge tone={capTone[state]} title={label}>{label}</Badge>;
}

export function StatusDot({ state }: { state: "ok" | "warn" | "error" | "idle" }) {
  return (
    <span
      aria-hidden
      className={cx("inline-block size-2 rounded-full", state === "ok" && "bg-success", state === "warn" && "bg-warning", state === "error" && "bg-danger", state === "idle" && "bg-ink-muted")}
    />
  );
}

/* ---------------- Surfaces ---------------- */

export function Card({
  className,
  children,
  as: Tag = "div",
  interactive,
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "section" | "article" | "li";
  interactive?: boolean;
}) {
  return (
    <Tag
      className={cx(
        "rounded-lg border border-border bg-surface shadow-[var(--shadow-card)]",
        interactive && "fluid-card",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function SectionHeading({
  title,
  sub,
  action,
  eyebrow,
  as: Heading = "h2",
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
  eyebrow?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className="mb-gap-card flex flex-wrap items-end justify-between gap-row-md">
      <div className="min-w-0 break-words">
        {eyebrow && (
          <div className="mb-1.5 inline-flex items-center gap-2 text-fluid-2xs font-semibold uppercase tracking-[0.12em] text-accent">
            <span aria-hidden className="inline-block h-px w-5 bg-accent" />
            {eyebrow}
          </div>
        )}
        <Heading className="display-title text-fluid-2xl font-bold leading-[var(--lh-tight)]">{title}</Heading>
        {sub && <p className="mt-1.5 max-w-prose text-fluid-sm text-ink-secondary">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatBlock({
  label,
  value,
  hint,
  tone,
  variant = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: BadgeTone;
  variant?: "default" | "glass";
}) {
  const isGlass = variant === "glass";
  return (
    <div
      className={cx(
        "rounded-md border px-pad-sm py-row-md transition-colors",
        isGlass
          ? "glass-surface border-white/15 bg-white/10 text-hero-ink backdrop-blur-md hover:bg-white/[0.14]"
          : "border-border bg-surface text-ink shadow-[var(--shadow-card)]",
      )}
    >
      <div className={cx("text-fluid-2xs font-medium uppercase tracking-wider", isGlass ? "text-white/70" : "text-ink-muted")}>
        {label}
      </div>
      <div className="mt-1 flex flex-wrap items-baseline gap-row-sm">
        <span className="tabular-nums text-fluid-lg font-bold">{value}</span>
        {tone && <Badge tone={tone}>{hint}</Badge>}
      </div>
      {hint && !tone && (
        <div className={cx("text-fluid-2xs", isGlass ? "text-white/65" : "text-ink-muted")}>{hint}</div>
      )}
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="relative h-2 w-full overflow-hidden rounded-full border border-border bg-surface-raised"
    >
      <div
        className="relative h-full overflow-hidden rounded-full bg-accent transition-[width] duration-500 ease-out"
        style={{ width: `${clamped}%` }}
      >
        <span
          aria-hidden
          className="animate-sheen absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />
      </div>
    </div>
  );
}

export function EmptyState({ title, hint, action, headingLevel = "p" }: { title: string; hint?: string; action?: ReactNode; headingLevel?: "h1" | "h2" | "p" }) {
  const TitleTag = headingLevel;
  return (
    <div className="rounded-lg border border-dashed border-border-strong bg-surface-raised/80 px-pad-md py-pad-lg text-center">
      <TitleTag className={cx("font-medium text-ink-secondary", headingLevel === "h1" ? "display-title text-fluid-2xl font-bold text-ink" : "text-fluid-base")}>{title}</TitleTag>
      {hint && <p className="mx-auto mt-1 max-w-md text-fluid-sm text-ink-muted">{hint}</p>}
      {action && <div className="mt-row-lg">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("animate-pulse rounded-md bg-skeleton", className)} />;
}

/* ---------------- Formulare ---------------- */

export function Field({ label, hint, children, required, group }: { label: string; hint?: string; children: ReactNode; required?: boolean; /** group: für Button-Gruppen — kein <label>-Wrapper, sonst falsche accessible names */ group?: boolean }) {
  const head = (
    <span className="mb-1 flex items-baseline gap-row-sm text-fluid-sm font-medium">
      {label}
      {required ? <span className="text-fluid-2xs text-danger">{`(${label ? "Pflicht" : ""})`}</span> : hint ? <span className="text-fluid-2xs text-ink-muted">{hint}</span> : null}
    </span>
  );
  if (group) {
    return (
      <div>
        {head}
        {children}
      </div>
    );
  }
  return (
    <label className="block">
      {head}
      {children}
    </label>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        "w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-fluid-sm transition-colors",
        "placeholder:text-ink-muted hover:border-border-glow focus-visible:outline-none",
        className,
      )}
      {...rest}
    />
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx(
        "w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-fluid-sm transition-colors",
        "min-h-24 placeholder:text-ink-muted hover:border-border-glow focus-visible:outline-none",
        className,
      )}
      {...rest}
    />
  );
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx("w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-fluid-sm transition-colors hover:border-border-glow", className)} {...rest}>
      {children}
    </select>
  );
}

export function Checkbox({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-fluid-sm select-none">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--accent)] rounded-sm" />
      <span>{label}</span>
    </label>
  );
}

/* ---------------- Layout-Helfer ---------------- */

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Brotkrumen" className="text-fluid-xs text-ink-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden className="text-border-strong">/</span>}
            {it.href ? <a className="transition-colors hover:text-accent underline-offset-2 hover:underline" href={it.href}>{it.label}</a> : <span className="font-medium text-ink-secondary">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Pagination({ page, pages, makeHref }: { page: number; pages: number; makeHref: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Seitennavigation" className="mt-gap-card flex items-center justify-center gap-2 text-fluid-sm">
      {page > 1 && <a className={buttonClass("secondary", "sm")} href={makeHref(page - 1)}>‹</a>}
      <span className="rounded-full border border-border bg-surface px-3 py-1 tabular-nums text-fluid-xs text-ink-secondary">{page} / {pages}</span>
      {page < pages && <a className={buttonClass("secondary", "sm")} href={makeHref(page + 1)}>›</a>}
    </nav>
  );
}

/* ---------------- Disclosure ---------------- */

/** Natives <details> im Mineral-Look: wiederverwendbar fuer Accordion-Inhalte. */
export function Disclosure({ summary, children, defaultOpen, className }: {
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <details open={defaultOpen} className={cx("group rounded-md border border-border bg-surface-raised/40", className)}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-2.5 py-1.5 text-fluid-2xs font-semibold text-ink-secondary hover:text-ink">
        <span>{summary}</span>
        <ChevronDown className="size-3.5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="border-t border-border px-2.5 py-2">{children}</div>
    </details>
  );
}
