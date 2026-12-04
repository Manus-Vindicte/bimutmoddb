import Link from "next/link";
import type { Metadata } from "next";
import { homeReadModels } from "@/services/catalog";
import { categoryLabel, FIXTURE_CATEGORIES, FIXTURE_LOADERS } from "@/fixtures/registry";
import { PublicShell } from "@/ui/shell/shells";
import { ProjectCard } from "@/ui/domain/project-card";
import { Badge, Button, buttonClass, Card, SectionHeading, StatBlock } from "@/ui/primitives";
import { ArrowRight, Boxes, Download, Flame, ShieldCheck, Sparkles, Star } from "lucide-react";
import { getDemoState } from "@/services/store";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  const { featured, fresh, popular, playerChoice } = homeReadModels();
  const id = getDemoState().identity;

  return (
    <PublicShell>
      {/* Hero */}
      <section className="mb-gap-page overflow-hidden rounded-lg text-[var(--ink)]" style={{ background: "var(--hero-grad)", color: "#f0ede6" }}>
        <div className="grid gap-pad-lg p-pad-lg lg:grid-cols-[1.4fr_1fr]">
          <div>
            <Badge tone="ore">Vintage Story Modding · Konzept-Demo</Badge>
            <h1 className="mt-3 text-fluid-4xl font-bold leading-[var(--lh-tight)]">
              Mods, Modpacks und Kollektionen — kuratiert, prüfbar, gemeinsam.
            </h1>
            <p className="mt-3 max-w-prose text-fluid-lg opacity-90">
              Bismut ModDB verbindet Katalog, Community und Creator-Werkzeuge.
              Beliebtheit ist ein transparenter Read-Model-Wert — nie eine Autorität.
            </p>
            <div className="mt-pad-md flex flex-wrap gap-2">
              <Link href="/mods" className={buttonClass("primary", "lg", "!bg-white !text-[#22312b]")}>Katalog ansehen <ArrowRight className="size-4" /></Link>
              <Link href="/player-choice" className={buttonClass("secondary", "lg", "!border-white/40 !bg-white/10 !text-white")}>Player Choice</Link>
              {!id.signedIn && <Link href="/login" className={buttonClass("ghost", "lg", "!text-white/90")}>Demo-Anmeldung</Link>}
            </div>
            <p className="mt-3 text-fluid-2xs opacity-70">Alles hier ist fiktiv: keine echten Downloads, keine echten Accounts.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 self-center">
            <StatBlock label="Projekte (Demo)" value={popular.length + fresh.length} />
            <StatBlock label="Loader-Unterstützung" value={FIXTURE_LOADERS.length} />
            <StatBlock label="Kategorien" value={FIXTURE_CATEGORIES.filter((c) => c.state === "active").length} />
            <StatBlock label="Trust-Modell" value="illustrativ" tone="trust" />
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="mb-gap-page" aria-labelledby="featured">
        <SectionHeading
          title="Featured"
          sub="Redaktionell gepflegte Auswahl — ohne Ranking-Automatik."
          action={<Link href="/mods" className={buttonClass("quiet")}>Alle Mods →</Link>}
        />
        <ul className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => <ProjectCard key={p.id} p={p} variant="featured" />)}
          {popular.slice(0, 1).map((p) => <ProjectCard key={p.id} p={p} />)}
        </ul>
      </section>

      {/* Kategorien */}
      <section className="mb-gap-page" aria-labelledby="cats">
        <SectionHeading title="Kategorien" sub="Taxonomie-Demo: aktive Einträge, Altbestand gekennzeichnet." />
        <ul className="flex flex-wrap gap-2">
          {FIXTURE_CATEGORIES.filter((c) => c.state === "active").map((c) => (
            <li key={c.id}>
              <Link href={`/mods?category=${c.slug}`} className={buttonClass("secondary", "sm")}>
                <Boxes className="size-3.5" aria-hidden /> {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-gap-page lg:grid-cols-2">
        {/* Frisch */}
        <section aria-labelledby="fresh">
          <SectionHeading title="Frisch eingetroffen" action={<Link href="/mods?sort=recent" className={buttonClass("quiet")}>mehr →</Link>} />
          <ul className="space-y-row-md">
            {fresh.slice(0, 4).map((p) => <ProjectCard key={p.id} p={p} variant="compact" />)}
          </ul>
        </section>

        {/* Beliebt */}
        <section aria-labelledby="pop">
          <SectionHeading title="Beliebt (50/50 Read-Model)" action={<Link href="/mods?sort=popularity" className={buttonClass("quiet")}>mehr →</Link>} />
          <ul className="space-y-row-md">
            {popular.slice(0, 4).map((p) => <ProjectCard key={p.id} p={p} variant="compact" />)}
          </ul>
          <p className="mt-row-md text-fluid-2xs text-ink-muted">
            <Flame className="mr-1 inline size-3" aria-hidden />
            50 % Downloads + 50 % Bewertungen, Confidence-sichtbar auf jeder Kachel.
          </p>
        </section>
      </div>

      {/* Player Choice Teaser */}
      <section className="mb-gap-page mt-gap-page rounded-lg border border-border bg-surface p-pad-md" aria-labelledby="pc">
        <SectionHeading
          title="Player Choice"
          sub="Unabhängige Empfehlungen mit begründeter Auswahl — Popularität ist keine Autorität."
          action={<Link href="/player-choice" className={buttonClass("primary", "sm")}>Zur Player Choice</Link>}
        />
        <ul className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-3">
          {playerChoice.slice(0, 3).map((group) => (
            <Card as="li" key={group.rationale} className="p-pad-sm">
              <p className="mb-row-md text-fluid-xs font-semibold uppercase tracking-wide text-ink-muted">{group.rationale}</p>
              <ul className="space-y-1">
                {group.items.map((p) => <ProjectCard key={p.id} p={p} variant="compact" />)}
              </ul>
            </Card>
          ))}
        </ul>
      </section>

      {/* Trust-Bänder */}
      <section className="grid gap-gap-card sm:grid-cols-3" aria-label="Plattform-Prinzipien">
        {[
          { icon: <ShieldCheck className="size-5" />, title: "Trust & Evidence", text: "Öffentliche Nachweise pro Creator — illustrativ in der Demo." },
          { icon: <Star className="size-5" />, title: "Reviews mit Pflicht-Gründen", text: "Klickbare Gründe statt freier Sterne-Wüste." },
          { icon: <Download className="size-5" />, title: "Manifest & Lockfile", text: "Modpacks nachvollziehbar: gepinnt oder gleitend." },
        ].map((x) => (
          <Card key={x.title} className="p-pad-md">
            <div className="mb-row-md grid size-10 place-items-center rounded-md bg-accent-soft text-accent">{x.icon}</div>
            <h3 className="font-semibold">{x.title}</h3>
            <p className="mt-1 text-fluid-sm text-ink-secondary">{x.text}</p>
          </Card>
        ))}
      </section>

      <p className="mt-gap-page flex items-center gap-2 text-fluid-2xs text-ink-muted">
        <Sparkles className="size-3.5" aria-hidden /> Konzeptversion V0.1 — Grundlage für die gemeinsame Backend-Planung.
      </p>
    </PublicShell>
  );
}
