import type { Config } from "tailwindcss";

/**
 * Bismut "Mineral" Design System.
 * Colors, radii, spacing and type scale are semantic CSS variables defined in
 * src/ui/tokens.css (light/dark/area) and consumed here.
 */
const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    // Breakpoints (D-075): explizit dokumentierte Stufen statt Tailwind-
    // Defaults. Entspricht dem bisherigen Verhalten; Custom-Media-Queries
    // in globals.css referenzieren dieselben Werte (640 = sm, 1280 = xl).
    screens: {
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1536px",
    },
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        "surface-raised": "var(--surface-raised)",
        "surface-glass": "var(--surface-glass)",
        overlay: "var(--overlay)",
        border: "var(--border)",
        "border-strong": "var(--border-strong)",
        "border-glow": "var(--border-glow)",
        ink: "var(--ink)",
        "ink-secondary": "var(--ink-secondary)",
        "ink-muted": "var(--ink-muted)",
        accent: {
          DEFAULT: "var(--accent)",
          soft: "var(--accent-soft)",
          ink: "var(--accent-ink)",
        },
        info: "var(--info)",
        "info-soft": "var(--info-soft)",
        success: "var(--success)",
        "success-soft": "var(--success-soft)",
        warning: "var(--warning)",
        "warning-soft": "var(--warning-soft)",
        danger: "var(--danger)",
        "danger-soft": "var(--danger-soft)",
        trust: "var(--trust)",
        "trust-soft": "var(--trust-soft)",
        ore: "var(--ore)",
        oresoft: "var(--ore-soft)",
        "hero-ink": "var(--hero-ink)",
        skeleton: "var(--skeleton)",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
      },
      spacing: {
        "space-05": "var(--space-05)",
        "space-15": "var(--space-15)",
        "row-xs": "var(--row-xs)",
        "row-sm": "var(--row-sm)",
        "row-md": "var(--row-md)",
        "row-lg": "var(--row-lg)",
        "pad-sm": "var(--pad-sm)",
        "pad-md": "var(--pad-md)",
        "pad-lg": "var(--pad-lg)",
        "gap-card": "var(--gap-card)",
        "gap-page": "var(--gap-page)",
        // Semantische Layout-Skala (PT-BMD-005): dichteunabhängig.
        inline: "var(--gap-inline)",
        component: "var(--gap-component)",
        layout: "var(--gap-layout)",
        section: "var(--gap-section)",
        major: "var(--gap-major)",
        panel: "var(--pad-panel)",
        stack: "var(--stack-panel)",
      },
      fontSize: {
        "fluid-3xs": "var(--text-3xs)",
        "fluid-2xs": "var(--text-2xs)",
        "fluid-xs": "var(--text-xs)",
        "fluid-sm": "var(--text-sm)",
        "fluid-base": "var(--text-base)",
        "fluid-lg": "var(--text-lg)",
        "fluid-xl": "var(--text-xl)",
        "fluid-2xl": "var(--text-2xl)",
        "fluid-3xl": "var(--text-3xl)",
        "fluid-4xl": "var(--text-4xl)",
      },
    },
  },
  plugins: [],
};

export default config;
