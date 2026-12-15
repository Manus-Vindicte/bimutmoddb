import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Heart, Search } from "lucide-react";
import { HomeDiscoverySections } from "@/ui/domain/home-discovery";
import { PublicShell } from "@/ui/shell/shells";

export const metadata: Metadata = { title: "Player Choice · Mods entdecken" };

export default function HomePage() {
  return (
    <PublicShell wide landing>
      <section className="dusk flex flex-col justify-center rounded-xl p-pad-md sm:p-8 lg:p-12">
        <div className="flex items-center gap-2 text-fluid-xs font-semibold uppercase tracking-widest">
          <span aria-hidden className="h-px w-6 bg-current" /> Vintage Story · Bismut ModDB
        </div>
        <h1 className="display-title mt-2 text-fluid-4xl font-bold leading-tight">Player Choice</h1>
        <p className="text-fluid-base font-medium">Mods aus Spielersicht. Mit Stärken und Schwächen.</p>
        <div className="landing-actions mt-4 flex flex-wrap items-center gap-3">
          <Link href="/player-choice" className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-fluid-sm font-bold text-accent-ink hover:brightness-110">
            <Heart className="size-4" aria-hidden /> So funktioniert’s
          </Link>
          <form action="/mods" role="search" className="flex w-full max-w-xs items-center gap-2 rounded-full bg-surface p-1.5 pl-4 text-ink shadow-lg focus-within:ring-2 focus-within:ring-accent">
            <Search className="size-5 shrink-0 text-ink-muted" aria-hidden />
            <input name="q" type="search" minLength={2} maxLength={100} aria-label="Mods suchen" placeholder="Mods suchen …" className="min-w-0 flex-1 bg-transparent text-fluid-sm outline-none" />
            <button aria-label="Suche starten" className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink hover:brightness-110"><ArrowRight className="size-5" /></button>
          </form>
        </div>
      </section>
      <HomeDiscoverySections />
    </PublicShell>
  );
}
