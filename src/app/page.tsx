import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Heart, Search } from "lucide-react";
import { HomeDiscoverySections } from "@/ui/domain/home-discovery";
import { HeroPlayerChoiceActivity } from "@/ui/domain/hero-player-choice-activity";
import { PublicShell } from "@/ui/shell/shells";
import { getServerLocale, translate } from "@/i18n/translate";
import { heroPlayerChoiceActivity } from "@/services/home-discovery";

export const metadata: Metadata = { title: "Player Choice · Mods entdecken" };

export default async function HomePage() {
  const locale = await getServerLocale();
  const activity = await heroPlayerChoiceActivity(locale, 3).catch(() => []);
  return (
    <PublicShell wide landing>
      <section className="dusk grid grid-cols-1 items-center gap-row-lg rounded-xl p-pad-md sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(290px,420px)] lg:gap-8 lg:p-12">
        <div className="flex min-w-0 flex-col justify-center">
          <div className="flex items-center gap-2 text-fluid-xs font-semibold uppercase tracking-widest">
            <span aria-hidden className="h-px w-6 bg-current" /> Vintage Story · Bismut ModDB
          </div>
          <h1 className="display-title mt-2 text-fluid-4xl font-bold leading-tight">Player Choice</h1>
          <p className="text-fluid-base font-medium">{translate(locale, "home.subtitle")}</p>
          <div className="landing-actions mt-4 flex flex-wrap items-center gap-3">
            <Link href="/player-choice" className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-fluid-sm font-bold text-accent-ink hover:brightness-110">
              <Heart className="size-4" aria-hidden /> {translate(locale, "home.how")}
            </Link>
            <form action="/mods" role="search" className="flex w-full max-w-xs items-center gap-2 rounded-full bg-surface p-1.5 pl-4 text-ink shadow-lg focus-within:ring-2 focus-within:ring-accent">
              <Search className="size-5 shrink-0 text-ink-muted" aria-hidden />
              <input name="q" type="search" minLength={2} maxLength={100} aria-label={translate(locale, "home.searchLabel")} placeholder={translate(locale, "home.searchPlaceholder")} className="min-w-0 flex-1 bg-transparent text-fluid-sm outline-none" />
              <button aria-label={translate(locale, "home.searchSubmit")} title={translate(locale, "home.searchSubmit")} className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink hover:brightness-110"><ArrowRight className="size-5" /></button>
            </form>
          </div>
        </div>
        <HeroPlayerChoiceActivity items={activity} locale={locale} />
      </section>
      <HomeDiscoverySections />
    </PublicShell>
  );
}
