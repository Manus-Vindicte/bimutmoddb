import Link from "next/link";
import type { Metadata } from "next";
import { homeReadModels, playerChoiceReadModels } from "@/services/catalog";
import { FIXTURE_CATEGORIES, FIXTURE_LOADERS } from "@/fixtures/registry";
import { PublicShell } from "@/ui/shell/shells";
import { ProjectCard } from "@/ui/domain/project-card";
import { WeightedDiscovery } from "@/ui/domain/weighted-discovery";
import { Badge, buttonClass, SectionHeading, StatBlock } from "@/ui/primitives";
import { AnimatedNumber, FluidAurora, FluidReveal, SpotlightBox } from "@/ui/motion";
import { ArrowRight, Boxes, Compass, Download, Flame, Layers, ShieldCheck, Sparkles, Star } from "lucide-react";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  const { projectCount, allProjects, featured, fresh, popular, communityFavorites, hiddenGems, risingStars } = homeReadModels();
  const discovery = playerChoiceReadModels();
  const groups = discovery.recommendations;
  const activeCategoryCount = FIXTURE_CATEGORIES.filter((c) => c.state === "active").length;

  return (
    <PublicShell>
      {/* Hero Showcase (Motion-Fluid Portfolio) */}
      <section
        className="hero-scope animate-reveal relative mb-gap-page overflow-hidden rounded-xl border border-white/15 shadow-[var(--shadow-elevated)]"
        style={{ background: "var(--hero-grad)", color: "#f4f1ea" }}
      >
        <FluidAurora tone="hero" />
        <div aria-hidden className="mineral-grid-bg pointer-events-none absolute inset-0 opacity-75" />

        <div className="relative grid gap-pad-lg p-pad-lg lg:grid-cols-[1.45fr_1fr] lg:items-center">
          <div>
            <div className="glass-surface inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-fluid-2xs font-semibold tracking-wide text-[#f6d9b3] backdrop-blur-md">
              <Sparkles className="size-3.5" aria-hidden />
              <span>Vintage Story Modding · Konzept-Demo</span>
            </div>

            <h1 className="display-title mt-4 text-fluid-4xl font-bold leading-[var(--lh-tight)] text-white">
              Finde die Mods, die zu deiner Welt passen —{" "}
              <span className="bg-gradient-to-r from-[#8ae6ca] via-[#f4d6a8] to-[#cbb5f7] bg-clip-text text-transparent">
                entdeckt von Spieler:innen.
              </span>
            </h1>

            <p className="mt-4 max-w-prose text-fluid-lg leading-relaxed text-white/85">
              Echte Spielerfahrungen treffen auf transparente Rankings. Entdecke Community-Favoriten,
              verborgene Perlen oder stelle selbst ein, was dir bei Empfehlungen wichtig ist.
            </p>

            <div className="mt-pad-md flex flex-wrap gap-2.5">
              <Link
                href="/mods"
                className={buttonClass("primary", "lg", "!bg-white !text-[#182923] shadow-md hover:!bg-[#eef7f3]")}
              >
                Katalog ansehen <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/player-choice"
                className={buttonClass("secondary", "lg", "glass-surface !border-white/30 !bg-white/10 !text-white backdrop-blur-md hover:!bg-white/20")}
              >
                Player Choice
              </Link>
              <Link
                href="#weighted-discovery"
                className={buttonClass("ghost", "lg", "!text-white/90 hover:!bg-white/10 hover:!text-white")}
              >
                Ranking anpassen
              </Link>
              <Link
                href="/login"
                className={buttonClass("ghost", "lg", "!text-white/90 hover:!bg-white/10 hover:!text-white")}
              >
                Demo-Anmeldung
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-fluid-2xs text-white/70">
              <span>Alles hier ist fiktiv: keine echten Downloads, keine echten Accounts.</span>
              <span aria-hidden>·</span>
              <Link href="/studio" className="underline underline-offset-2 hover:text-white">Creator Hub</Link>
              <Link href="/workspace" className="underline underline-offset-2 hover:text-white">Mein Bereich</Link>
            </div>
          </div>

          {/* 2x2 Glassmorphic Bento Metrics (variant="glass" fixes light-mode contrast!) */}
          <div className="grid grid-cols-2 gap-3 self-center">
            <StatBlock variant="glass" label="Projekte (Demo)" value={<AnimatedNumber value={projectCount} />} hint="Kuratiert & prüfbar" />
            <StatBlock variant="glass" label="Loader-Unterstützung" value={<AnimatedNumber value={FIXTURE_LOADERS.length} />} hint="Kompatibel" />
            <StatBlock variant="glass" label="Kategorien" value={<AnimatedNumber value={activeCategoryCount} />} hint="Aktive Taxonomie" />
            <StatBlock variant="glass" label="Creator-Transparenz" value="Offen" hint="Hinweise & Nachweise" />
          </div>
        </div>
      </section>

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

      {/* Kategorien Ribbon */}
      <FluidReveal delay={80}>
        <section className="mb-gap-page" aria-labelledby="cats">
          <SectionHeading
            eyebrow="Entdecke nach Thema"
            title="Kategorien"
            sub="Finde Erweiterungen nach Spielstil und Thema."
          />
          <ul className="flex flex-wrap gap-2">
            {FIXTURE_CATEGORIES.filter((c) => c.state === "active").map((c) => (
              <li key={c.id}>
                <Link
                  href={`/mods?category=${c.slug}`}
                  className={buttonClass("secondary", "sm", "rounded-full px-3.5 py-1.5")}
                >
                  <Boxes className="size-3.5 text-accent" aria-hidden /> {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </FluidReveal>

      {/* Frisch & Beliebt Split Showcase */}
      <FluidReveal delay={100}>
        <div className="mb-gap-page grid gap-gap-page lg:grid-cols-2">
          <SpotlightBox as="section" className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
            <SectionHeading
              eyebrow="Neuheiten"
              title="Frisch eingetroffen"
              action={<Link href="/mods?sort=recent" className={buttonClass("quiet")}>mehr →</Link>}
            />
            <ul className="space-y-1.5">
              {fresh.slice(0, 4).map((p) => <ProjectCard key={p.id} p={p} variant="compact" />)}
            </ul>
          </SpotlightBox>

          <SpotlightBox as="section" className="rounded-xl border border-border bg-surface p-pad-md shadow-[var(--shadow-card)]">
            <SectionHeading
              eyebrow="Öffentliches Ranking"
              title="Community & Reichweite"
              action={<Link href="/mods?sort=popularity" className={buttonClass("quiet")}>mehr →</Link>}
            />
            <ul className="space-y-1.5">
              {popular.slice(0, 4).map((p) => <ProjectCard key={p.id} p={p} variant="compact" />)}
            </ul>
            <p className="mt-row-md flex items-center gap-1.5 border-t border-border pt-row-md text-fluid-2xs text-ink-muted">
              <Flame className="size-3.5 shrink-0 text-ore" aria-hidden />
              <span>Je 50 % Community-Bewertungen und Reichweite. Keine Bewertung heißt nicht negativ.</span>
            </p>
          </SpotlightBox>
        </div>
      </FluidReveal>

      <FluidReveal delay={115}>
        <section className="mb-gap-page" aria-label="Community-Entdeckungen">
          <div className="grid gap-gap-page lg:grid-cols-3">
            {[
              { title: "Community Favorites", eyebrow: "Am meisten bewertet", items: communityFavorites, hint: "Viele Spieler:innen haben ihre Erfahrung geteilt." },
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

      <FluidReveal delay={125}>
        <div id="weighted-discovery" className="mb-gap-page scroll-mt-24"><WeightedDiscovery projects={allProjects} compact /></div>
      </FluidReveal>

      {/* Player Choice Editorial Band */}
      <FluidReveal delay={120}>
        <section
          className="relative mb-gap-page overflow-hidden rounded-xl border border-border bg-surface p-pad-lg shadow-[var(--shadow-card)]"
          aria-labelledby="pc"
        >
          <FluidAurora tone="area" />
          <div className="relative">
            <SectionHeading
              eyebrow="Empfehlungen aus Spielerfahrungen"
              title="Player Choice"
              sub="Entdecke, was Spieler:innen schätzen und welche Kompromisse sie erlebt haben. Redaktionelle Tipps sind klar gekennzeichnet."
              action={<Link href="/player-choice" className={buttonClass("primary", "sm")}>Zur Player Choice <Compass className="size-3.5" /></Link>}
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
