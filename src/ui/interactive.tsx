"use client";
/** Interaktive Primitives: Modal, Tabs, Demo-Banner, Suche, Theme-Steuerung. */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { useUi } from "@/ui/UiProvider";
import { Badge, Button, buttonClass, Input, cx, type ButtonVariant } from "@/ui/primitives";
import { resetDemoState } from "@/services/store";
import { globalSearch } from "@/services/search";
import { DEMO_LABEL } from "@/fixtures/registry";
import { AlertTriangle, RotateCcw, Search, X, Sun, Moon, Monitor, Rows3, Rows4, Rows2, Languages } from "lucide-react";
import type { StringKey } from "@/i18n/de";
import type { Density, ThemeChoice } from "@/contracts/common";

/* ---------------- Modal ---------------- */

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="presentation">
      <div className="absolute inset-0 bg-overlay" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx("relative z-10 max-h-[85vh] w-full overflow-auto rounded-lg border border-border bg-surface p-pad-md shadow-2xl", wide ? "max-w-2xl" : "max-w-lg")}
      >
        <div className="mb-row-lg flex items-center justify-between gap-4">
          <h2 className="text-fluid-lg font-semibold">{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Schließen"><X className="size-4" /></Button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------------- Tabs (URL-syncfähig via query) ---------------- */

export function Tabs({ tabs, current, baseHref }: { tabs: { key: string; label: string }[]; current: string; baseHref: string }) {
  return (
    <div role="tablist" aria-label="Abschnitte" className="flex flex-wrap gap-1 border-b border-border">
      {tabs.map((t) => {
        const active = t.key === current;
        return (
          <Link
            key={t.key}
            role="tab"
            aria-selected={active}
            href={`${baseHref}${baseHref.includes("?") ? "&" : "?"}tab=${t.key}`}
            className={cx(
              "-mb-px border-b-2 px-3 py-2 text-fluid-sm transition-colors",
              active ? "border-accent font-semibold text-ink" : "border-transparent text-ink-muted hover:text-ink",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}

/* ---------------- Demo-Banner ---------------- */

export function DemoBanner() {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="border-b border-border bg-[var(--warning-soft)] text-[var(--warning)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-row-sm px-pad-md py-1.5 text-fluid-2xs">
        <span className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="size-3.5" aria-hidden />
          {DEMO_LABEL}
        </span>
        <span className="flex items-center gap-2">
          <Link href="/demo" className="underline underline-offset-2 hover:no-underline">{t("nav.demo")}</Link>
          {confirming ? (
            <>
              <button className="underline underline-offset-2" onClick={() => { resetDemoState(); setConfirming(false); }}>{t("common.confirm")}</button>
              <button className="underline underline-offset-2" onClick={() => setConfirming(false)}>{t("common.cancel")}</button>
            </>
          ) : (
            <button className="inline-flex items-center gap-1 underline underline-offset-2 hover:no-underline" onClick={() => setConfirming(true)}>
              <RotateCcw className="size-3" aria-hidden /> {t("demo.reset")}
            </button>
          )}
        </span>
      </div>
    </div>
  );
}

/* ---------------- Globale Suche (Header) ---------------- */

export function SearchBox({ compact }: { compact?: boolean }) {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const res = globalSearch(q);
  const hasHits = res.projects.length || res.people.length || res.teams.length;

  return (
    <div ref={box} className={cx("relative", compact ? "w-full" : "w-72")}>
      <form action="/search" role="search" onSubmit={() => setOpen(false)}>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
        <Input
          name="q" value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(e.target.value.length > 1); }}
          onFocus={() => setOpen(q.length > 1)}
          placeholder={t("search.placeholder")}
          className="pl-9"
          aria-label={t("search.title")}
        />
      </form>
      {open && hasHits && (
        <div className="absolute z-40 mt-1 w-[min(28rem,90vw)] rounded-lg border border-border bg-surface p-2 shadow-xl">
          {res.projects.length > 0 && (
            <Group label={t("search.results.projects")}>
              {res.projects.slice(0, 5).map((p) => (
                <Link key={p.id} href={`/${p.kind === "mod" ? "mods" : p.kind === "modpack" ? "modpacks" : "collections"}/${p.slug}`} className="block rounded-md px-2 py-1.5 text-fluid-sm hover:bg-surface-raised" onClick={() => setOpen(false)}>
                  {p.name} <span className="text-fluid-2xs text-ink-muted">· {p.kind}</span>
                </Link>
              ))}
            </Group>
          )}
          {res.people.length > 0 && (
            <Group label={t("search.results.people")}>
              {res.people.map((u) => (
                <Link key={u.handle} href={`/u/${u.handle}`} className="block rounded-md px-2 py-1.5 text-fluid-sm hover:bg-surface-raised" onClick={() => setOpen(false)}>
                  {u.displayName} <span className="text-fluid-2xs text-ink-muted">· {u.kind}</span>
                </Link>
              ))}
            </Group>
          )}
          {res.teams.length > 0 && (
            <Group label={t("search.results.teams")}>
              {res.teams.map((tm) => (
                <Link key={tm.slug} href={`/teams/${tm.slug}`} className="block rounded-md px-2 py-1.5 text-fluid-sm hover:bg-surface-raised" onClick={() => setOpen(false)}>
                  {tm.name}
                </Link>
              ))}
            </Group>
          )}
        </div>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-1">
      <div className="px-2 py-1 text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">{label}</div>
      {children}
    </div>
  );
}

/* ---------------- Theme / Density / Sprache ---------------- */

export function ThemeControls({ dense }: { dense?: boolean }) {
  const { theme, setTheme, density, setDensity, resolvedTheme } = useUi();
  const { locale, setLocale, t } = useI18n();

  const themeOpts: { key: ThemeChoice; icon: typeof Sun; label: StringKey }[] = [
    { key: "light", icon: Sun, label: "settings.theme.light" },
    { key: "dark", icon: Moon, label: "settings.theme.dark" },
    { key: "system", icon: Monitor, label: "settings.theme.system" },
  ];
  const densityOpts: { key: Density; icon: typeof Rows3; label: StringKey }[] = [
    { key: "compact", icon: Rows2, label: "settings.density.compact" },
    { key: "balanced", icon: Rows3, label: "settings.density.balanced" },
    { key: "comfortable", icon: Rows4, label: "settings.density.comfortable" },
  ];

  return (
    <div className={cx("flex flex-wrap items-center gap-row-md", dense ? "text-fluid-xs" : "text-fluid-sm")}>
      <div role="group" aria-label={t("settings.theme")} className="flex items-center gap-1">
        {themeOpts.map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            onClick={() => setTheme(key)}
            aria-pressed={theme === key}
            title={t(label)}
            className={cx("rounded-md p-1.5", theme === key ? "bg-accent-soft text-accent" : "text-ink-muted hover:text-ink")}
          >
            <Icon className="size-4" />
          </button>
        ))}
        <span className="sr-only">Aktiv: {resolvedTheme}</span>
      </div>
      <div role="group" aria-label={t("settings.density")} className="flex items-center gap-1">
        {densityOpts.map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            onClick={() => setDensity(key)}
            aria-pressed={density === key}
            title={t(label)}
            className={cx("rounded-md p-1.5", density === key ? "bg-accent-soft text-accent" : "text-ink-muted hover:text-ink")}
          >
            <Icon className="size-4" />
          </button>
        ))}
      </div>
      <button
        onClick={() => setLocale(locale === "de" ? "en" : "de")}
        title={t("settings.language")}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-ink-muted hover:text-ink"
        aria-label={`${t("settings.language")}: ${locale === "de" ? "Deutsch" : "English"}`}
      >
        <Languages className="size-4" aria-hidden />
        <span className="uppercase">{locale}</span>
      </button>
    </div>
  );
}

export function ToggleChip({ label, active, onClick, title }: { label: string; active: boolean; onClick: () => void; title?: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className={cx(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-fluid-xs transition-colors",
        active ? "border-transparent bg-accent text-accent-ink" : "border-border-strong text-ink-secondary hover:bg-surface-raised",
      )}
    >
      {label}
    </button>
  );
}

export function ActionButton({ label, onClick, variant = "secondary", size = "sm", disabled, title }: { label: string; onClick: () => void; variant?: ButtonVariant; size?: "sm" | "md"; disabled?: boolean; title?: string }) {
  return <Button variant={variant} size={size} onClick={onClick} disabled={disabled} title={title}>{label}</Button>;
}

export function EmptyHint({ text }: { text: string }) {
  return <Badge tone="neutral">{text}</Badge>;
}

export { buttonClass };
