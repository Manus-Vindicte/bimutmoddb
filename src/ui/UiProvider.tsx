"use client";
/** Theme (light/dark/system) + Density Provider (D-004). Persistenz lokal. */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Density, ThemeChoice } from "@/contracts/common";

const THEME_KEY = "bismut-moddb-demo/theme";
const DENSITY_KEY = "bismut-moddb-demo/density";

interface UiCtx {
  theme: ThemeChoice;
  resolvedTheme: "light" | "dark";
  setTheme: (t: ThemeChoice) => void;
  density: Density;
  setDensity: (d: Density) => void;
}

const Ctx = createContext<UiCtx | null>(null);

function systemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyDom(theme: ThemeChoice, density: Density) {
  const resolved = theme === "system" ? systemTheme() : theme;
  const html = document.documentElement;
  html.dataset.theme = resolved;
  html.dataset.density = density;
  return resolved;
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeChoice>("system");
  const [density, setDensityState] = useState<Density>("balanced");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const t = (window.localStorage.getItem(THEME_KEY) as ThemeChoice | null) ?? "system";
    const d = (window.localStorage.getItem(DENSITY_KEY) as Density | null) ?? "balanced";
    setThemeState(t);
    setDensityState(d);
    setResolvedTheme(applyDom(t, d));
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => {
      const cur = (window.localStorage.getItem(THEME_KEY) as ThemeChoice | null) ?? "system";
      setResolvedTheme(applyDom(cur, (window.localStorage.getItem(DENSITY_KEY) as Density | null) ?? "balanced"));
    };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const setTheme = useCallback((t: ThemeChoice) => {
    setThemeState(t);
    window.localStorage.setItem(THEME_KEY, t);
    setResolvedTheme(applyDom(t, (window.localStorage.getItem(DENSITY_KEY) as Density | null) ?? "balanced"));
  }, []);

  const setDensity = useCallback((d: Density) => {
    setDensityState(d);
    window.localStorage.setItem(DENSITY_KEY, d);
    applyDom(theme, d);
  }, [theme]);

  return <Ctx.Provider value={{ theme, resolvedTheme, setTheme, density, setDensity }}>{children}</Ctx.Provider>;
}

export function useUi(): UiCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useUi outside provider");
  return c;
}
