import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Heart, Search } from "lucide-react";
import { HomeDiscoverySections } from "@/ui/domain/home-discovery";
import { HomeTops } from "@/ui/domain/home-tops";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = { title: "Mods entdecken" };

export default function HomePage() {
  return (
    <PublicShell wide>
      <section className="dusk mb-section flex flex-col justify-center rounded-xl p-pad-md sm:p-8 lg:p-12">
        <div className="flex items-center gap-2 text-fluid-xs font-semibold uppercase tracking-widest">
          <span aria-hidden className="h-px w-6 bg-current" /> Vintage Story
        </div>
        <h1 className="display-title my-3 text-fluid-4xl font-bold leading-tight">Mods entdecken</h1>
        <form action="/mods" role="search" className="flex w-full max-w-md items-center gap-2 rounded-full bg-surface p-1.5 pl-4 text-ink shadow-lg focus-within:ring-2 focus-within:ring-accent">
          <Search className="size-5 shrink-0 text-ink-muted" aria-hidden />
          <input name="q" type="search" minLength={2} maxLength={100} aria-label="Mods suchen" placeholder="Mods suchen …" className="min-w-0 flex-1 bg-transparent text-fluid-sm outline-none" />
          <button aria-label="Suche starten" className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink hover:brightness-110"><ArrowRight className="size-5" /></button>
        </form>
      </section>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-gap-page 2xl:grid-cols-[minmax(0,1fr)_var(--sidebar-width)]">
        <HomeDiscoverySections />
        <aside aria-label="Ranglisten" className="space-y-gap-page">
          <Link href="/player-choice" className="flex items-center gap-3 rounded-lg bg-accent-soft p-4 font-semibold text-accent hover:underline">
            <Heart className="size-5" aria-hidden /> Player Choice <ArrowRight className="ml-auto size-4" aria-hidden />
          </Link>
          <HomeTops variant="panel" />
        </aside>
      </div>
    </PublicShell>
  );
}
