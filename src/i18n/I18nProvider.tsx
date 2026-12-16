"use client";
/** DE/EN-Provider (D-004): leichtgewichtig, ohne Abhängigkeiten. DE ist Standard. */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Locale } from "@/contracts/common";
import { de, type Dictionary, type StringKey } from "./de";
import { en } from "./en";

const LOCALE_KEY = "bismut-moddb-demo/locale";

interface I18nCtx {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
}

const Ctx = createContext<I18nCtx | null>(null);

const DICTS: Record<Locale, Dictionary> = { de, en };

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("de");

  useEffect(() => {
    const stored = window.localStorage.getItem(LOCALE_KEY);
    if (stored === "de" || stored === "en") {
      setLocaleState(stored);
      // Cookie mit dem lokalen Stand abgleichen, damit Server-Komponenten
      // dieselbe Sprache rendern (D-096).
      document.cookie = `bismut-locale=${stored}; path=/; max-age=31536000; samesite=lax`;
    }
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    window.localStorage.setItem(LOCALE_KEY, l);
    document.cookie = `bismut-locale=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
  }, []);

  const t = useCallback((key: StringKey, vars?: Record<string, string | number>) => {
    let s: string = DICTS[locale][key] ?? de[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
    return s;
  }, [locale]);

  return <Ctx.Provider value={{ locale, setLocale, t }}>{children}</Ctx.Provider>;
}

export function useI18n(): I18nCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useI18n outside provider");
  return c;
}
