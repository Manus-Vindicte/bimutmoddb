"use client";
import { useI18n } from "@/i18n/I18nProvider";
import { useUi } from "@/ui/UiProvider";
import { PublicShell } from "@/ui/shell/shells";
import { SectionHeading, buttonClass } from "@/ui/primitives";
import { FluidReveal, SpotlightBox } from "@/ui/motion";
import { Contrast, Ruler, Languages } from "lucide-react";
import type { Density, ThemeChoice } from "@/contracts/common";
import type { StringKey } from "@/i18n/de";

export default function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme, density, setDensity } = useUi();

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
      <SectionHeading as="h1" title={t("settings.title")} sub={t("settings.savedLocal")} />

      <FluidReveal immediate>
        <div className="grid gap-gap-card lg:grid-cols-2">
          <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
            <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><Contrast className="size-5 text-accent" /> {t("settings.theme")}</h2>
            <div className="flex flex-wrap gap-row-md" role="group" aria-label={t("settings.theme")}>
              {themeRows.map((r) => (
                <button key={r.key} type="button" aria-pressed={theme === r.key} onClick={() => setTheme(r.key)}
                  className={buttonClass(theme === r.key ? "primary" : "secondary", "sm")}>
                  {t(r.label)}
                </button>
              ))}
            </div>
          </SpotlightBox>

          <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
            <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><Ruler className="size-5 text-accent" /> {t("settings.density")}</h2>
            <div className="flex flex-wrap gap-row-md" role="group" aria-label={t("settings.density")}>
              {densityRows.map((r) => (
                <button key={r.key} type="button" aria-pressed={density === r.key} onClick={() => setDensity(r.key)}
                  className={buttonClass(density === r.key ? "primary" : "secondary", "sm")}>
                  {t(r.label)}
                </button>
              ))}
            </div>
          </SpotlightBox>

          <SpotlightBox className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)] lg:col-span-2">
            <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><Languages className="size-5 text-accent" /> {t("settings.language")}</h2>
            <div className="flex flex-wrap gap-row-md" role="group" aria-label={t("settings.language")}>
              {(["de", "en"] as const).map((l) => (
                <button key={l} type="button" aria-pressed={locale === l} onClick={() => setLocale(l)}
                  className={buttonClass(locale === l ? "primary" : "secondary", "sm")}>
                  {l === "de" ? t("settings.language.de") : t("settings.language.en")}
                </button>
              ))}
            </div>
          </SpotlightBox>
        </div>
      </FluidReveal>
    </PublicShell>
  );
}
