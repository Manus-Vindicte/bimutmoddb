"use client";
/** Interaktive Primitives: Modal, Tabs, Demo-Banner, Theme-Steuerung. */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/i18n/I18nProvider";
import { useUi } from "@/ui/UiProvider";
import { Button, cx } from "@/ui/primitives";
import { resetDemoState } from "@/services/store";
import { DEMO_LABEL } from "@/fixtures/registry";
import { AlertTriangle, RotateCcw, X, Sun, Moon, Monitor, Rows3, Rows4, Rows2, Languages } from "lucide-react";
import type { StringKey } from "@/i18n/de";
import type { Density, ThemeChoice } from "@/contracts/common";

/* ---------------- Modal ---------------- */

export function Modal({ open, onClose, title, children, wide, side }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; /** side: rechtes Seitenpanel statt zentriertem Dialog */ side?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // onClose per Ref, damit ein Effect-Lauf die Fokus-Rückgabe nicht bei jedem Render wiederholt.
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusables = () => Array.from(
      ref.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? [],
    ).filter((el) => el.offsetWidth > 0 || el.offsetHeight > 0);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { onCloseRef.current(); return; }
      if (event.key !== "Tab") return;
      const elements = focusables();
      if (elements.length === 0) { event.preventDefault(); ref.current?.focus(); return; }
      const first = elements[0];
      const last = elements[elements.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === ref.current)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault(); first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = bodyOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open) return null;
  if (typeof document === "undefined") return null;

  // Portal an <body>: verhindert Clipping durch overflow-hidden der Karten-Listen.
  return createPortal(
    <div className={cx("fixed inset-0 z-50 flex p-4", side ? "justify-end p-0" : "items-center justify-center")} role="presentation">
      <div className="absolute inset-0 bg-overlay backdrop-blur-sm transition-opacity" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          "animate-modal-pop relative z-10 w-full overflow-auto bg-surface shadow-[var(--shadow-elevated)]",
          side
            ? "h-full max-w-md border-l border-border-strong p-pad-md"
            : cx("max-h-[85vh] rounded-xl border border-border-strong p-pad-md", wide ? "max-w-2xl" : "max-w-lg"),
        )}
      >
        <div className="mb-row-lg flex items-center justify-between gap-4 border-b border-border pb-row-md">
          <h2 className="display-title text-fluid-lg font-bold">{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Schließen"><X className="size-4" /></Button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/* ---------------- Tabs (URL-syncfähig via query) ---------------- */

export function Tabs({ tabs, current, baseHref, compact }: { tabs: { key: string; label: string }[]; current: string; baseHref: string; compact?: boolean }) {
  return (
    <div role="tablist" aria-label="Abschnitte" className={cx("flex flex-wrap border-b border-border", compact ? "gap-3 pb-1" : "gap-4 pb-3")}>
      {tabs.map((t) => {
        const active = t.key === current;
        return (
          <Link
            key={t.key}
            role="tab"
            aria-selected={active}
            href={`${baseHref}${baseHref.includes("?") ? "&" : "?"}tab=${t.key}`}
            className={cx(
              "fluid-press relative rounded-full whitespace-nowrap transition-all",
              compact ? "px-3 py-1.5 text-fluid-xs" : "px-4 py-2 text-fluid-sm",
              active
                ? "bg-accent-soft font-semibold text-accent"
                : "text-ink-secondary hover:bg-surface-raised hover:text-ink",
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

export function DemoBanner({ wide }: { wide?: boolean }) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="border-b border-border bg-warning-soft text-warning">
      <div className={cx("page-gutter mx-auto flex flex-wrap items-center justify-between gap-row-sm py-1.5 text-fluid-2xs", wide ? "max-w-[var(--shell-max)]" : "max-w-[var(--shell-max-narrow)]")}>
        <span className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
          {DEMO_LABEL}
        </span>
        <span className="flex items-center gap-3">
          <Link href="/demo" className="underline underline-offset-2 hover:no-underline">{t("nav.demo")}</Link>
          {confirming ? (
            <>
              <button type="button" className="font-semibold underline underline-offset-2" onClick={() => { resetDemoState(); setConfirming(false); }}>{t("common.confirm")}</button>
              <button type="button" className="underline underline-offset-2" onClick={() => setConfirming(false)}>{t("common.cancel")}</button>
            </>
          ) : (
            <button type="button" className="inline-flex items-center gap-1 underline underline-offset-2 hover:no-underline" onClick={() => setConfirming(true)}>
              <RotateCcw className="size-3" aria-hidden /> {t("demo.reset")}
            </button>
          )}
        </span>
      </div>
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
    <div className={cx("flex items-center gap-space-15", dense ? "flex-nowrap text-fluid-xs" : "flex-wrap text-fluid-sm")}>
      <div role="group" aria-label={t("settings.theme")} className="flex items-center gap-row-xs rounded-full border border-border bg-surface-raised/80 p-row-xs">
        {themeOpts.map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTheme(key)}
            aria-pressed={theme === key}
            title={t(label)}
            className={cx("fluid-press rounded-full p-space-15", theme === key ? "bg-accent-soft text-accent shadow-sm" : "text-ink-muted hover:text-ink")}
          >
            <Icon className="size-3.5" aria-hidden />
          </button>
        ))}
        <span className="sr-only">Aktiv: {resolvedTheme}</span>
      </div>
      <div role="group" aria-label={t("settings.density")} className="flex items-center gap-row-xs rounded-full border border-border bg-surface-raised/80 p-row-xs">
        {densityOpts.map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setDensity(key)}
            aria-pressed={density === key}
            title={t(label)}
            className={cx("fluid-press rounded-full p-space-15", density === key ? "bg-accent-soft text-accent shadow-sm" : "text-ink-muted hover:text-ink")}
          >
            <Icon className="size-3.5" aria-hidden />
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setLocale(locale === "de" ? "en" : "de")}
        title={t("settings.language")}
        className="fluid-press inline-flex items-center gap-1 rounded-full border border-border bg-surface-raised/80 px-2.5 py-1 text-fluid-xs font-medium text-ink-secondary hover:text-ink whitespace-nowrap"
        aria-label={`${t("settings.language")}: ${locale === "de" ? "Deutsch" : "English"}`}
      >
        <Languages className="size-3.5" aria-hidden />
        <span className="uppercase">{locale}</span>
      </button>
    </div>
  );
}

export function ToggleChip({ label, active, onClick, title }: { label: string; active: boolean; onClick: () => void; title?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className={cx(
        "fluid-press inline-flex items-center gap-1 rounded-full border px-3 py-1 text-fluid-xs whitespace-nowrap",
        active ? "border-transparent bg-accent text-accent-ink shadow-sm" : "border-border-strong bg-surface text-ink-secondary hover:bg-surface-raised hover:border-border-glow",
      )}
    >
      {label}
    </button>
  );
}
