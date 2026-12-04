/**
 * Projekt-Detail (PT Wave 2.2): Header, Overview, Versions, Gallery, Reviews,
 * Dependencies, Intelligence, Sources — fehlende Module/Capabilities korrekt
 * dargestellt; Deep-Links via ?tab=. Motion-Fluid Portfolio Layout (D-015).
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectDetail, relatedProjects, listProjectsByIds } from "@/services/catalog";
import { categoryLabel, FIXTURE_EVIDENCE, FIXTURE_MEMBERSHIP, FIXTURE_PROJECTS, FIXTURE_TEAMS, FIXTURE_USERS } from "@/fixtures/registry";
import { PublicShell } from "@/ui/shell/shells";
import { Tabs } from "@/ui/interactive";
import { Badge, Breadcrumbs, Card, EmptyState, StatBlock } from "@/ui/primitives";
import { FluidAurora, FluidReveal } from "@/ui/motion";
import { Avatar, GalleryFrame, ProjectCover } from "@/ui/media";
import { ProjectActions } from "@/ui/domain/project-actions";
import { ReviewThread, NotesSection } from "@/ui/domain/community";
import { ProjectCard } from "@/ui/domain/project-card";
import { ShieldAlert, Link2, FileWarning } from "lucide-react";
import type { ProjectKind } from "@/contracts/project";

const kindBase = (k: ProjectKind) => (k === "mod" ? "mods" : k === "modpack" ? "modpacks" : "collections");
const kindLabel = (k: ProjectKind) => (k === "mod" ? "Mod" : k === "modpack" ? "Modpack" : "Kollektion");

const TABS = [
  { key: "overview", label: "Übersicht" },
  { key: "versions", label: "Versionen" },
  { key: "gallery", label: "Galerie" },
  { key: "reviews", label: "Reviews" },
  { key: "deps", label: "Abhängigkeiten" },
  { key: "intelligence", label: "Intelligence" },
  { key: "sources", label: "Quellen" },
];

const capLabels: Record<string, string> = {
  server_side: "Serverseitig", client_side: "Clientseitig", multiplayer: "Mehrspieler",
  manifest: "Manifest", analysis: "Analyse",
};

const capTone: Record<string, "success" | "neutral" | "warning" | "danger"> = {
  available: "success", missing: "neutral", pending: "warning", blocked: "danger", not_assessed: "neutral",
};

export async function ProjectDetailView({ slug, kind, tab }: { slug: string; kind?: ProjectKind; tab?: string }) {
  const res = getProjectDetail(slug, kind);
  if (!res.ok) notFound();
  const p = res.data;
  const owner = FIXTURE_USERS.find((u) => u.id === p.ownerId);
  const team = p.teamId ? FIXTURE_TEAMS.find((t) => t.id === p.teamId) : undefined;
  const members = listProjectsByIds(FIXTURE_MEMBERSHIP[p.id] ?? []);
  const related = relatedProjects(p.id);
  const pct = p.positiveRate === null ? null : Math.round(p.positiveRate * 100);
  const projectEvidence = FIXTURE_EVIDENCE.filter((e) => e.projectId === p.id);
  const activeTab = TABS.some((t) => t.key === tab) ? tab! : "overview";
  const basePath = `/${kindBase(p.kind)}/${p.slug}`;
  const galleryMissing = p.reviewCount < 3;

  return (
    <PublicShell wide>
      <Breadcrumbs items={[
        { href: `/${kindBase(p.kind)}`, label: kindLabel(p.kind) + "s" },
        { label: p.name },
      ]} />

      {/* Case-Study Portfolio Header */}
      <header className="animate-reveal relative mt-row-lg overflow-hidden rounded-xl border border-border bg-surface p-pad-lg shadow-[var(--shadow-card)]">
        <FluidAurora tone="area" />
        <div className="relative grid gap-gap-card lg:grid-cols-[300px_1fr]">
          <div>
            <div className="overflow-hidden rounded-xl border border-border shadow-md">
              <ProjectCover hue={p.coverHue} label={p.name} variant="featured" />
            </div>
            <div className="mt-row-md flex flex-wrap gap-1.5">
              <Badge tone={p.status === "published" ? "success" : "warning"}>{p.status}</Badge>
              {p.categories.map((c) => <Badge key={c} tone="neutral">{categoryLabel(c)}</Badge>)}
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-row-md">
              <h1 className="display-title text-fluid-3xl font-bold leading-[var(--lh-tight)]">{p.name}</h1>
              <Badge tone={p.kind === "mod" ? "accent" : p.kind === "modpack" ? "ore" : "trust"}>{kindLabel(p.kind)}</Badge>
            </div>
            <p className="mt-2 max-w-prose text-fluid-base leading-relaxed text-ink-secondary">{p.summary}</p>
            <div className="mt-row-md flex flex-wrap items-center gap-2 text-fluid-sm text-ink-secondary">
              {owner && (
                <span className="inline-flex items-center gap-1.5">
                  <Avatar hue={owner.avatarHue} name={owner.displayName} size={24} />
                  <Link href={`/u/${owner.handle}`} className="font-medium hover:text-accent transition-colors">{owner.displayName}</Link>
                </span>
              )}
              {team && (
                <span>· Team: <Link href={`/teams/${team.slug}`} className="font-medium hover:text-accent transition-colors">{team.name}</Link></span>
              )}
              <span>· Lizenz: {p.license}</span>
            </div>
            <div className="mt-row-lg grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <StatBlock label="Downloads" value={p.downloads.toLocaleString("de-DE")} />
              <StatBlock label="Reviews" value={p.reviewCount} hint={pct === null ? "Noch nicht bewertet" : `${pct} % positiv`} tone={pct === null ? "warning" : "success"} />
              <StatBlock label="Beliebtheit" value={p.popularity} hint="50 % Zustimmung · 50 % Reichweite" />
              <StatBlock label="Aktualisiert" value={p.updatedAt} />
            </div>
            <div className="mt-row-lg">
              <ProjectActions projectId={p.id} name={p.name} />
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="mt-gap-page">
        <Tabs tabs={TABS} current={activeTab} baseHref={basePath} />

        <FluidReveal immediate className="pt-gap-card">
          {activeTab === "overview" && (
            <div className="grid gap-gap-page lg:grid-cols-[1fr_320px]">
              <div className="space-y-gap-card">
                <Card className="p-pad-md">
                  <h2 className="mb-row-md text-fluid-lg font-semibold">Beschreibung</h2>
                  {p.readmeState === "missing" && (
                    <p className="mb-row-md flex items-center gap-2 rounded-md border border-warning bg-[var(--warning-soft)] p-2.5 text-fluid-sm text-[var(--warning)]">
                      <FileWarning className="size-4 shrink-0" /> Handbuch fehlt — wird als Zustand dargestellt, nicht erfunden.
                    </p>
                  )}
                  <div className="space-y-row-md">
                    {p.description.map((par, i) => <p key={i} className="max-w-prose text-fluid-sm leading-relaxed text-ink-secondary">{par}</p>)}
                  </div>
                </Card>

                {members.length > 0 && (
                  <Card className="p-pad-md">
                    <h2 className="mb-row-md text-fluid-lg font-semibold">Enthält ({members.length})</h2>
                    <ul className="grid gap-1.5 sm:grid-cols-2">
                      {members.map((m) => <ProjectCard key={m.id} p={m} variant="compact" />)}
                    </ul>
                  </Card>
                )}

                <NotesSection project={p} />
              </div>

              <div className="space-y-gap-card">
                <Card className="p-pad-md">
                  <h2 className="mb-row-md text-fluid-xs font-semibold uppercase tracking-wider text-ink-muted">Fähigkeiten</h2>
                  <ul className="space-y-2">
                    {p.capabilities.map((c) => (
                      <li key={c.key} className="flex items-center justify-between gap-2 text-fluid-sm">
                        <span>{capLabels[c.key] ?? c.key}{c.note ? <span className="ml-2 text-fluid-2xs text-ink-muted">({c.note})</span> : null}</span>
                        <Badge tone={capTone[c.state]}>
                          {c.state === "available" ? "verfügbar" : c.state === "missing" ? "nicht vorhanden" : c.state === "pending" ? "in Arbeit" : c.state === "blocked" ? "blockiert" : "nicht bewertet"}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card className="p-pad-md">
                  <h2 className="mb-row-md text-fluid-xs font-semibold uppercase tracking-wider text-ink-muted">Externe Links</h2>
                  <ul className="space-y-2 text-fluid-sm">
                    {p.externalLinks.length === 0 && <li className="text-ink-muted">keine angegeben</li>}
                    {p.externalLinks.map((l) => (
                      <li key={l.label} className="flex items-center justify-between gap-2">
                        <span>{l.label}</span>
                        {l.state === "available"
                          ? <Badge tone="success">verfügbar</Badge>
                          : l.state === "missing"
                            ? <Badge tone="neutral">nicht vorhanden</Badge>
                            : <Badge tone="warning">Simulation</Badge>}
                      </li>
                    ))}
                  </ul>
                </Card>

                {related.length > 0 && (
                  <Card className="p-pad-md">
                    <h2 className="mb-row-md text-fluid-xs font-semibold uppercase tracking-wider text-ink-muted">Passende Projekte</h2>
                    <ul className="space-y-1">
                      {related.map((r) => <ProjectCard key={r.id} p={r} variant="compact" />)}
                    </ul>
                  </Card>
                )}
              </div>
            </div>
          )}

          {activeTab === "versions" && (
            <Card className="overflow-x-auto p-pad-md">
              <h2 className="mb-row-md text-fluid-lg font-semibold">Versionen ({p.versions.length})</h2>
              <table className="dense-table text-left text-fluid-sm">
                <thead>
                  <tr className="border-b border-border text-fluid-2xs uppercase tracking-wider text-ink-muted">
                    <th className="py-2 pr-3">Version</th><th className="pr-3">Kanal</th><th className="pr-3">Changelog</th><th className="pr-3">Spielversionen</th><th className="pr-3">Größe</th><th>Datum</th>
                  </tr>
                </thead>
                <tbody>
                  {p.versions.map((v) => (
                    <tr key={v.id} className="border-b border-border last:border-0 align-top transition-colors hover:bg-surface-raised/60">
                      <td className="py-2.5 pr-3 font-mono text-fluid-xs font-semibold">{v.version}</td>
                      <td className="pr-3"><Badge tone={v.channel === "stable" ? "success" : v.channel === "beta" ? "warning" : "danger"}>{v.channel}</Badge></td>
                      <td className="pr-3 text-ink-secondary">{v.changelog}</td>
                      <td className="pr-3 text-fluid-xs text-ink-muted">{v.gameVersions.join(", ")}</td>
                      <td className="pr-3 tabular-nums text-fluid-xs text-ink-muted">{v.downloadSize}</td>
                      <td className="tabular-nums text-fluid-xs text-ink-muted">{v.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {activeTab === "gallery" && (
            <div>
              <h2 className="mb-row-md text-fluid-lg font-semibold">Galerie</h2>
              <div className="grid gap-gap-card sm:grid-cols-2 lg:grid-cols-3">
                {p.gallery.map((g, i) => (
                  <GalleryFrame key={g.id} hue={p.coverHue} caption={g.caption} missing={g.missing || (i === 1 && galleryMissing)} seed={i} />
                ))}
              </div>
              <p className="mt-row-md text-fluid-2xs text-ink-muted">Demo-Medien sind deterministisch generierte SVG-Grafiken.</p>
            </div>
          )}

          {activeTab === "reviews" && (
            <div>
              <div className="mb-gap-card grid gap-2.5 sm:grid-cols-3">
                <StatBlock label="Ø Zustimmung" value={pct === null ? "—" : `${pct} %`} hint={pct === null ? "Noch nicht bewertet" : `${p.reviewCount} Bewertungen`} tone={pct === null ? "warning" : "success"} />
                <StatBlock label="Bewertungsumfang" value={p.reviewCount >= 8 ? "hoch" : p.reviewCount >= 3 ? "mittel" : "niedrig"} />
                <StatBlock label="Sortierung" value="neueste" hint="Neueste Stimmen zuerst" />
              </div>
              <ReviewThread project={p} />
            </div>
          )}

          {activeTab === "deps" && (
            <Card className="p-pad-md">
              <h2 className="mb-row-md text-fluid-lg font-semibold">Abhängigkeiten</h2>
              {p.dependencies.length === 0 ? (
                <EmptyState title="Keine Abhängigkeiten deklariert" hint="Für dieses Projekt sind keine Abhängigkeiten angegeben." />
              ) : (
                <ul className="space-y-row-md">
                  {p.dependencies.map((d) => (
                    <li key={d.name} className="flex flex-wrap items-center gap-row-md rounded-lg border border-border bg-surface-raised/60 p-3">
                      <Badge tone={d.kind === "required" ? "danger" : d.kind === "optional" ? "info" : d.kind === "embedded" ? "neutral" : "warning"}>
                        {d.kind === "required" ? "erforderlich" : d.kind === "optional" ? "optional" : d.kind === "embedded" ? "eingebettet" : "konfliktbehaftet"}
                      </Badge>
                      {d.projectId ? (
                        <Link href={`/${kindBase("mod")}/${getSlug(d.projectId)}`} className="font-medium hover:text-accent">{d.name}</Link>
                      ) : (
                        <span className="font-medium">{d.name}</span>
                      )}
                      {d.versionRange && <span className="text-fluid-xs font-mono text-ink-muted">{d.versionRange}</span>}
                      {d.note && <span className="text-fluid-xs text-ink-muted">· {d.note}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {activeTab === "intelligence" && (
            <div className="grid gap-gap-card lg:grid-cols-2">
              <Card className="p-pad-md">
                <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><ShieldAlert className="size-5 text-trust" /> Intelligence (illustrativ)</h2>
                <dl className="space-y-row-md text-fluid-sm">
                  <div className="flex justify-between"><dt className="text-ink-muted">Analysenstufe</dt><dd><Badge tone={p.intelligence.level === 0 ? "neutral" : "trust"}>L{p.intelligence.level}</Badge></dd></div>
                  <div className="flex justify-between"><dt className="text-ink-muted">Zustand</dt><dd>{p.intelligence.state}</dd></div>
                  {p.intelligence.assessedAt && <div className="flex justify-between"><dt className="text-ink-muted">Bewertet am</dt><dd>{p.intelligence.assessedAt}</dd></div>}
                </dl>
                <ul className="mt-row-md space-y-1 text-fluid-sm text-ink-secondary">
                  {p.intelligence.notes.map((n, i) => <li key={i}>· {n}</li>)}
                </ul>
                <p className="mt-row-md text-fluid-2xs text-ink-muted">Beispielwerte zur geplanten Anzeige; dies ist keine geprüfte Sicherheitsbewertung.</p>
              </Card>
              <Card className="p-pad-md">
                <h2 className="mb-row-md text-fluid-lg font-semibold">Öffentliche Evidence</h2>
                {projectEvidence.length === 0 ? (
                  <EmptyState title="Keine öffentliche Evidence" hint="Für dieses Projekt liegt kein illustrativer Nachweis vor." />
                ) : (
                  <ul className="space-y-2">
                    {projectEvidence.map((e) => (
                      <li key={e.id}>
                        <Link href={`/evidence/${e.id}`} className="block rounded-lg border border-border p-3 transition-colors hover:border-border-glow hover:bg-surface-raised">
                          <span className="text-fluid-sm font-medium">{e.title}</span>
                          <span className="mt-0.5 block text-fluid-2xs text-ink-muted">{e.kind} · {e.createdAt} · illustrativ</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

          {activeTab === "sources" && (
            <Card className="p-pad-md">
              <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><Link2 className="size-5" /> Quellen</h2>
              <ul className="space-y-row-md">
                {p.sources.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-raised/60 p-3">
                    <div>
                      <span className="text-fluid-sm font-medium">{s.label}</span>
                      <span className="ml-2 text-fluid-2xs text-ink-muted">{s.kind}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={s.verified ? "success" : "warning"}>{s.verified ? "verifiziert" : "unverifiziert"}</Badge>
                      <span className="font-mono text-fluid-2xs text-ink-muted">{s.url}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-row-md text-fluid-2xs text-ink-muted">Demo-URLs (example.invalid) — kein echter Abruf.</p>
            </Card>
          )}
        </FluidReveal>
      </div>
    </PublicShell>
  );
}

function getSlug(projectId: string): string {
  return FIXTURE_PROJECTS.find((p) => p.id === projectId)?.slug ?? projectId;
}
