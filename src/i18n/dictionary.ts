import type { Locale } from "@/contracts/common";
import { de, type StringKey } from "./de";
import { en } from "./en";

export const DEFAULT_LOCALE: Locale = "de";

export function localeFromUnknown(value: string | null | undefined): Locale {
  return value === "en" ? "en" : "de";
}

/**
 * Reine Übersetzung über die Dictionaries (D-096): ohne Next-/Client-
 * Abhängigkeiten, damit Server- und Client-Code dieselbe Funktion nutzen.
 * Platzhalter im Format {name} werden aus `vars` ersetzt.
 */
export function translate(locale: Locale, key: StringKey, vars?: Record<string, string | number>): string {
  let text: string = (locale === "en" ? en : de)[key] ?? de[key] ?? key;
  if (vars) for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
  return text;
}
