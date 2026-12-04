"use client";
import { useI18n } from "@/i18n/I18nProvider";
import { useUi } from "@/ui/UiProvider";
import { PublicShell } from "@/ui/shell/shells";
import { Card, SectionHeading, cx } from "@/ui/primitives";
import { ThemeControls } from "@/ui/interactive";
import { FluidReveal, SpotlightBox } from "@/ui/motion";
import { Contrast, Ruler, Languages } from "lucide-react";
import type { Density, ThemeChoice } from "@/contracts/common";
import type { StringKey } from "@/i18n/de";

export default function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme, density, setDensity, resolvedTheme } = useUi();

  const themeRows: { key: ThemeChoice; label: StringKey }[] = [
    { key: "light", label: "settings.theme.light" },
    { key: "dark", label: "settings.theme.dark" },
    { key: "system", label: "settings.theme.system" },
  ];
  const densityRows: { key: Density; label: StringKey }[] = [
    { key: "compact", label: "settings.density.compact" },
    { key: "balanced", label: "settings.density.balanced" },
    { key: "comfortable", label: "settings.density.comfortable" },
  ];

  return (
    <PublicShell>
      <SectionHeading eyebrow="Darstellung" title={t("settings.title")} sub={t("settings.savedLocal")} />

      <FluidReveal immediate>
        <div className="grid gap-gap-card lg:grid-cols-2">
          <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
            <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><Contrast className="size-5 text-accent" /> {t("settings.theme")}</h2>
            <div className="space-y-1.5" role="radiogroup" aria-label={t("settings.theme")}>
              {themeRows.map((r) => (
                <button key={r.key} role="radio" aria-checked={theme === r.key} onClick={() => setTheme(r.key)}
                  className={cx("fluid-press flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-fluid-sm", theme === r.key ? "border-accent bg-accent-soft text-accent font-semibold shadow-sm" : "border-border hover:bg-surface-raised text-ink-secondary")}>
                  {t(r.label)}
                  {theme === r.key && <span className="text-fluid-2xs uppercase tracking-wider">aktiv</span>}
                </button>
              ))}
            </div>
            <p className="mt-row-md text-fluid-2xs text-ink-muted">Aufgelöst: {resolvedTheme === "dark" ? t("settings.theme.dark") : t("settings.theme.light")}</p>
          </SpotlightBox>

          <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
            <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><Ruler className="size-5 text-accent" /> {t("settings.density")}</h2>
            <div className="space-y-1.5" role="radiogroup" aria-label={t("settings.density")}>
              {densityRows.map((r) => (
                <button key={r.key} role="radio" aria-checked={density === r.key} onClick={() => setDensity(r.key)}
                  className={cx("fluid-press flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-fluid-sm", density === r.key ? "border-accent bg-accent-soft text-accent font-semibold shadow-sm" : "border-border hover:bg-surface-raised text-ink-secondary")}>
                  {t(r.label)}
                  {density === r.key && <span className="text-fluid-2xs uppercase tracking-wider">aktiv</span>}
                </button>
              ))}
            </div>
          </SpotlightBox>

          <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)] lg:col-span-2">
            <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><Languages className="size-5 text-accent" /> {t("settings.language")}</h2>
            <div className="flex gap-2.5" role="radiogroup" aria-label={t("settings.language")}>
              {(["de", "en"] as const).map((l) => (
                <button key={l} role="radio" aria-checked={locale === l} onClick={() => setLocale(l)}
                  className={cx("fluid-press rounded-lg border px-4 py-2 text-fluid-sm", locale === l ? "border-accent bg-accent-soft font-semibold text-accent shadow-sm" : "border-border text-ink-secondary hover:bg-surface-raised")}>
                  {l === "de" ? t("settings.language.de") : t("settings.language.en")}
                </button>
              ))}
            </div>
          </SpotlightBox>

          <Card className="p-pad-md lg:col-span-2">
            <h2 className="mb-row-md text-fluid-lg font-semibold">Schnellzugriff</h2>
            <p className="text-fluid-sm text-ink-secondary">Dieselben Steuerungen gibt es im Kopfbereich jeder Seite:</p>
            <div className="mt-row-md"><ThemeControls /></div>
          </Card>
        </div>
      </FluidReveal>
    </PublicShell>
  );
}
