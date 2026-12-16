import { cookies } from "next/headers";
import type { Locale } from "@/contracts/common";
import { localeFromUnknown } from "./dictionary";

export const LOCALE_COOKIE = "bismut-locale";

export { translate, localeFromUnknown, DEFAULT_LOCALE } from "./dictionary";

/** Locale aus dem Cookie (gesetzt vom I18nProvider beim Umschalten). */
export async function getServerLocale(): Promise<Locale> {
  const store = await cookies();
  return localeFromUnknown(store.get(LOCALE_COOKIE)?.value);
}
