import Link from "next/link";
import type { Metadata } from "next";
import { homeReadModels, playerChoiceReadModels } from "@/services/catalog";
import { FIXTURE_CATEGORIES } from "@/fixtures/registry";
import { PublicShell } from "@/ui/shell/shells";
import { ProjectCard } from "@/ui/domain/project-card";
import { WeightedDiscovery } from "@/ui/domain/weighted-discovery";
import { Badge, buttonClass, SectionHeading } from "@/ui/primitives";
import { FluidAurora, FluidReveal, SpotlightBox } from "@/ui/motion";
import { ArrowRight, Boxes, Download, Heart, Layers, Scale, ShieldCheck, Sparkles, Star, UsersRound } from "lucide-react";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  const { allProjects, featured, communityFavorites, hiddenGems, risingStars } = homeReadModels();
  const discovery = playerChoiceReadModels();
  const groups = discovery.recommendations;

  return (
    <PublicShell>
      {/* Hero: Player Choice + sichtbare Gewichtung */}
      <section
        className="hero-scope animate-reveal relative mb-gap-page overflow-hidden rounded-xl border border-white/15 shadow-[var(--shadow-elevated)]"
        style={{ background: "var(--hero-grad)", color: "#f4f1ea" }}
      >
        <FluidAurora tone="hero" />
        <div aria-hidden className="mineral-grid-bg pointer-events-none absolute inset-0 opacity-75" />

        <div className="relative grid gap-pad-lg p-pad-lg lg:grid-cols-[1.15fr_.85fr] lg:items-center">
          <div>
            <div className="glass-surface inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-fluid-2xs font-semibold tracking-wide text-accent backdrop-blur-md">
              <UsersRound className="size-3.5" aria-hidden />
              <span>Community · Empfehlungen · gewichtetes Ranking</span>
            </div>

            <h1 className="display-title mt-4 text-fluid-4xl font-bold leading-[var(--lh-tight)] text-white">
              Entdecke, was Spieler:innen{" "}
              <span className="text-accent">wirklich empfehlen.</span>
            </h1>

            <p className="mt-4 max-w-prose text-fluid-lg leading-relaxed text-white/85">
              Bismut ModDB verbindet einen umfassenden Katalog, echtes Community-Feedback und eine
              transparente Gewichtung. Finde Mods, Modpacks und Kollektionen — nicht nur die meistgeladenen.
            </p>

            <div className="mt-pad-md flex flex-wrap gap-2.5">
              <Link
                href="/player-choice"
                className={buttonClass("primary", "lg", "shadow-md")}
              >
                <Scale className="size-4" /> Player Choice entdecken <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/mods"
                className={buttonClass("secondary", "lg", "glass-surface !border-white/30 !bg-white/10 !text-white backdrop-blur-md hover:!bg-white/20")}
              >
                Mods durchsuchen
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-fluid-2xs text-white/75">
              <span className="inline-flex items-center gap-1.5"><UsersRound className="size-3.5 text-accent" aria-hidden /> Community-Empfehlungen</span>
              <span className="inline-flex items-center gap-1.5"><Scale className="size-3.5 text-accent" aria-hidden /> Transparente Gewichtung</span>
              <span className="inline-flex items-center gap-1.5"><Layers className="size-3.5 text-accent" aria-hidden /> Mods, Modpacks & Kollektionen</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-fluid-2xs text-white/55">
              <span>Alles hier ist fiktiv: keine echten Downloads, keine echten Accounts.</span>
              <span aria-hidden>·</span>
              <Link href="/studio" className="underline underline-offset-2 hover:text-white">Creator Hub</Link>
              <Link href="/workspace" className="underline underline-offset-2 hover:text-white">Mein Bereich</Link>
            </div>
          </div>

          <div className="grid content-center gap-3 self-center">
            <section className="glass-surface flex items-start gap-3 rounded-xl border border-white/15 bg-white/10 p-pad-md text-white shadow-[var(--shadow-card)] backdrop-blur-md" aria-label="Öffentliches Standard-Ranking">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent"><Scale className="size-5" aria-hidden /></span>
              <div>
                <p className="text-fluid-xs font-semibold">Öffentliches Standard-Ranking</p>
                <p className="mt-0.5 text-fluid-lg font-bold">50/50 Downloads + Bewertungen</p>
                <p className="mt-1 text-fluid-2xs leading-relaxed text-white/70">Community-Stimmen und Reichweite zählen gleich stark. Fehlende Bewertungen bleiben neutral.</p>
              </div>
            </section>
            <WeightedDiscovery projects={allProjects} compact />
          </div>
        </div>
      </section>

      {/* Player Choice is the first discovery path after the hero. */}
      <FluidReveal immediate delay={40}>
        <section
          className="relative mb-gap-page overflow-hidden rounded-xl border border-border bg-surface p-pad-lg shadow-[var(--shadow-card)]"
          aria-label="Player Choice: aktuelle Community-Empfehlungen"
        >
          <FluidAurora tone="area" />
          <div className="relative">
            <SectionHeading
              eyebrow="Player Choice · Community-Empfehlungen"
              title="Was Spieler:innen aktuell empfehlen"
              sub="Entdecke Projekte nach echten Erfahrungen. Positive Seiten und Trade-offs bleiben sichtbar; redaktionelle Tipps sind gekennzeichnet."
              action={<Link href="/player-choice" className={buttonClass("primary", "sm")}>Alle Empfehlungen <ArrowRight className="size-3.5" /></Link>}
            />
            <ul className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-3">
              {groups.slice(0, 3).map((group) => (
                <SpotlightBox as="li" key={group.id} className="glass-surface rounded-xl border border-border bg-surface-raised/85 p-pad-sm backdrop-blur-sm">
                  <p className="mb-row-md flex items-center gap-1.5 text-fluid-2xs font-semibold uppercase tracking-wider text-accent">
                    <Layers className="size-3.5 shrink-0" aria-hidden />
                    <span>{group.title}</span>
                    <Badge tone={group.perspective === "editorial" ? "ore" : "accent"}>{group.perspective === "editorial" ? "Redaktion" : "Community"}</Badge>
                  </p>
                  <p className="mb-row-sm text-fluid-xs leading-relaxed text-ink-secondary">{group.rationale}</p>
                  <ul className="space-y-1">
                    {group.items.map((p) => <ProjectCard key={p.id} p={p} variant="compact" />)}
                  </ul>
                </SpotlightBox>
              ))}
            </ul>
          </div>
        </section>
      </FluidReveal>

      {/* Compact explanation complements the interactive personal weighting above. */}
      <FluidReveal delay={60}>
        <section className="mb-gap-page grid gap-row-md rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)] md:grid-cols-[minmax(12rem,.85fr)_2fr] md:items-center" aria-labelledby="ranking-method-title">
          <div>
            <p className="mb-1 text-fluid-2xs font-semibold uppercase tracking-wide text-accent">So funktioniert es</p>
            <h2 id="ranking-method-title" className="display-title text-fluid-xl font-bold">Weighted Discovery</h2>
            <p className="mt-1 text-fluid-xs text-ink-secondary">Ein nachvollziehbares Ranking, das Reichweite und Erfahrungen zusammenführt.</p>
          </div>
          <div className="grid items-stretch gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1.2fr]">
            <div className="rounded-lg border border-border bg-surface-raised p-3"><Download className="mb-1 size-4 text-accent" aria-hidden /><strong className="block text-fluid-xs">Beliebtheit</strong><span className="text-fluid-2xs text-ink-muted">Downloads zeigen allgemeine Nachfrage.</span></div>
            <span className="hidden self-center text-ink-muted sm:block" aria-hidden>+</span>
            <div className="rounded-lg border border-border bg-surface-raised p-3"><Heart className="mb-1 size-4 text-trust" aria-hidden /><strong className="block text-fluid-xs">Empfehlungen</strong><span className="text-fluid-2xs text-ink-muted">Hinweise aus der Community.</span></div>
            <span className="hidden self-center text-ink-muted sm:block" aria-hidden>+</span>
            <div className="rounded-lg border border-border bg-surface-raised p-3"><Star className="mb-1 size-4 text-ore" aria-hidden /><strong className="block text-fluid-xs">Bewertungen</strong><span className="text-fluid-2xs text-ink-muted">Qualitative Rückmeldungen mit Gründen.</span></div>
            <span className="hidden self-center text-ink-muted sm:block" aria-hidden>=</span>
            <div className="rounded-lg border border-accent bg-accent-soft p-3"><Scale className="mb-1 size-4 text-accent" aria-hidden /><strong className="block text-fluid-xs">Gewichtetes Ranking</strong><span className="text-fluid-2xs text-ink-secondary">Öffentlicher Standard: 50/50.</span></div>
          </div>
        </section>
      </FluidReveal>

      {/* Featured Portfolio Bento */}
      <FluidReveal immediate delay={60}>
        <section className="mb-gap-page" aria-labelledby="featured">
          <SectionHeading
            eyebrow="Auswahl"
            title="Redaktionelle Auswahl"
            sub="Redaktionell gepflegte Auswahl — ohne Ranking-Automatik."
            action={<Link href="/mods" className={buttonClass("secondary", "sm")}>Alle Mods <ArrowRight className="size-3.5" /></Link>}
          />
          <ul className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => <ProjectCard key={p.id} p={p} variant="featured" />)}
          </ul>
        </section>
      </FluidReveal>

      <FluidReveal delay={115}>
        <section className="mb-gap-page" aria-label="Community-Entdeckungen">
          <div className="grid gap-gap-page lg:grid-cols-3">
            {[
              { title: "Community Favorites", eyebrow: "Höchste Zustimmung", items: communityFavorites, hint: "Viele Spieler:innen haben ihre Erfahrung geteilt." },
              { title: "Hidden Gems", eyebrow: "Klein, aber beliebt", items: hiddenGems, hint: "Weniger Reichweite, starke Rückmeldungen." },
              { title: "Rising Stars", eyebrow: "Gerade im Kommen", items: risingStars, hint: "Neue Projekte, die Aufmerksamkeit verdienen." },
            ].map((group) => (
              <SpotlightBox key={group.title} as="section" className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
                <SectionHeading eyebrow={group.eyebrow} title={group.title} />
                <p className="mb-row-sm text-fluid-xs text-ink-secondary">{group.hint}</p>
                <ul className="space-y-1">{group.items.map((p) => <ProjectCard key={p.id} p={p} variant="compact" />)}</ul>
              </SpotlightBox>
            ))}
          </div>
        </section>
      </FluidReveal>

      {/* Kategorien als Themen-Einstieg nach den drei Community-Signalen */}
      <FluidReveal delay={125}>
        <section className="mb-gap-page" aria-labelledby="cats">
          <SectionHeading eyebrow="Schnell zu deinem Thema" title="Kategorien & Tags" sub="Entdecke Projekte nach Thema, Spielstil oder Fokus." />
          <ul className="flex flex-wrap gap-2">
            {FIXTURE_CATEGORIES.filter((c) => c.state === "active").map((c) => (
              <li key={c.id}>
                <Link href={`/mods?category=${c.slug}`} className={buttonClass("secondary", "sm", "rounded-full px-3.5 py-1.5")}>
                  <Boxes className="size-3.5 text-accent" aria-hidden /> {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </FluidReveal>

      {/* Trust-Bänder */}
      <FluidReveal delay={140}>
        <section className="grid gap-gap-card sm:grid-cols-3" aria-label="Plattform-Prinzipien">
          {[
            { icon: <ShieldCheck className="size-5" />, title: "Trust & Evidence", text: "Öffentliche Nachweise pro Creator — illustrativ in der Demo." },
            { icon: <Star className="size-5" />, title: "Reviews mit Pflicht-Gründen", text: "Klickbare Gründe statt freier Sterne-Wüste." },
            { icon: <Download className="size-5" />, title: "Manifest & Lockfile", text: "Modpacks nachvollziehbar: gepinnt oder gleitend." },
          ].map((x) => (
            <SpotlightBox key={x.title} className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
              <div className="mb-row-md grid size-11 place-items-center rounded-lg bg-accent-soft text-accent shadow-sm">{x.icon}</div>
              <h3 className="text-fluid-base font-bold">{x.title}</h3>
              <p className="mt-1.5 text-fluid-sm text-ink-secondary">{x.text}</p>
            </SpotlightBox>
          ))}
        </section>
      </FluidReveal>

      <p className="mt-gap-page flex items-center gap-2 text-fluid-2xs text-ink-muted">
        <Sparkles className="size-3.5 text-accent" aria-hidden /> Konzeptversion V0.1 — Grundlage für die gemeinsame Backend-Planung.
      </p>
    </PublicShell>
  );
}
