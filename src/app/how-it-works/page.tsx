import type { Metadata } from "next";
import { homeReadModels } from "@/services/catalog";
import { PublicShell } from "@/ui/shell/shells";
import { WeightedDiscovery } from "@/ui/domain/weighted-discovery";
import { Card } from "@/ui/primitives";
import { Download, Heart, Info, Scale, Star } from "lucide-react";

export const metadata: Metadata = { title: "How it works" };

export default function HowItWorksPage() {
  const { allProjects } = homeReadModels();

  return (
    <PublicShell wide>
      <header className="mb-gap-page max-w-3xl">
        <p className="mb-1.5 inline-flex items-center gap-2 text-fluid-2xs font-semibold uppercase tracking-[0.12em] text-accent">
          <span aria-hidden className="inline-block h-px w-5 bg-accent" />
          Bismut ModDB · How it works
        </p>
        <h1 className="display-title text-fluid-4xl font-bold leading-[var(--lh-tight)]">Entdecken mit nachvollziehbarem Ranking</h1>
        <p className="mt-3 max-w-prose text-fluid-base text-ink-secondary">
          Der Katalog verbindet allgemeine Nachfrage mit Community-Erfahrungen. Hier siehst du, wie das öffentliche Ranking entsteht und kannst deine persönliche Gewichtung einstellen.
        </p>
      </header>

      <div className="grid items-start gap-gap-page xl:grid-cols-[minmax(0,1.35fr)_minmax(18rem,.65fr)]">
        <div className="grid gap-gap-card">
          <section className="flex items-start gap-3 rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]" aria-label="Öffentliches Standard-Ranking">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"><Scale className="size-5" aria-hidden /></span>
            <div>
              <p className="text-fluid-xs font-semibold">Öffentliches Standard-Ranking</p>
              <p className="mt-0.5 text-fluid-lg font-bold">50/50 Downloads + Bewertungen</p>
              <p className="mt-1 text-fluid-sm text-ink-secondary">Reichweite und Community-Stimmen zählen gleich stark. Fehlende Bewertungen bleiben neutral und zählen nicht als negativ.</p>
            </div>
          </section>

          <section aria-label="Deine persönliche Gewichtung">
            <WeightedDiscovery projects={allProjects} />
          </section>
        </div>

        <section className="grid gap-2 rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]" aria-label="Grundlagen des Rankings">
          <h2 className="mb-1 text-fluid-base font-bold">Woraus sich Discovery zusammensetzt</h2>
          <div className="rounded-lg border border-border bg-surface-raised p-3">
            <Download className="mb-1 size-4 text-accent" aria-hidden />
            <strong className="block text-fluid-xs">Beliebtheit</strong>
            <span className="text-fluid-2xs text-ink-muted">Downloads zeigen die allgemeine Nachfrage.</span>
          </div>
          <div className="rounded-lg border border-border bg-surface-raised p-3">
            <Heart className="mb-1 size-4 text-trust" aria-hidden />
            <strong className="block text-fluid-xs">Empfehlungen</strong>
            <span className="text-fluid-2xs text-ink-muted">Player Choice macht hilfreiche Erfahrungen und Trade-offs sichtbar.</span>
          </div>
          <div className="rounded-lg border border-border bg-surface-raised p-3">
            <Star className="mb-1 size-4 text-ore" aria-hidden />
            <strong className="block text-fluid-xs">Bewertungen</strong>
            <span className="text-fluid-2xs text-ink-muted">Strukturierte Rückmeldungen nennen Gründe statt nur Sterne.</span>
          </div>
          <div className="rounded-lg border border-accent bg-accent-soft p-3">
            <Scale className="mb-1 size-4 text-accent" aria-hidden />
            <strong className="block text-fluid-xs">Gewichtetes Ranking</strong>
            <span className="text-fluid-2xs text-ink-secondary">Der öffentliche Standard bleibt 50/50. Dein Regler ändert nur deine persönliche Entdeckung.</span>
          </div>
        </section>
      </div>

      <Card className="mt-gap-page flex items-start gap-3 p-pad-md text-fluid-sm text-ink-secondary">
        <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
        <p><strong className="text-ink">Konzept-Demo:</strong> Alle Projekte, Bewertungen und Empfehlungen sind fiktive Beispiele. Es gibt keine echten Downloads, Konten oder produktiven Ranking-Operationen.</p>
      </Card>
    </PublicShell>
  );
}
