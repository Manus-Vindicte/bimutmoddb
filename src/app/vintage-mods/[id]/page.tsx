import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, MessageSquare, UsersRound } from "lucide-react";
import { Badge, Card, ProgressBar } from "@/ui/primitives";
import { Tabs } from "@/ui/interactive";
import { PublicShell } from "@/ui/shell/shells";
import { ModDescription } from "@/ui/domain/mod-description";
import { getVintageMod } from "@/services/vintage-moddb";
import { analyzeVintageMod, effectiveSide, type GitActivitySignal } from "@/services/mod-quality";
import { gitPreflight } from "@/services/git-preflight";
import type { VintageModDetail } from "@/contracts/vintage-moddb";

export const metadata: Metadata = { title: "Vintage ModDB Moddetails" };

const TABS = [
  { key: "description", label: "Beschreibung" },
  { key: "gallery", label: "Galerie" },
  { key: "releases", label: "Releases" },
  { key: "quality", label: "Qualitätsanalyse" },
] as const;

function SideCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="p-pad-md">
      <h2 className="mb-2 text-fluid-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</h2>
      {children}
    </Card>
  );
}

function sideLabel(side: string): string {
  const value = side.trim().toLowerCase();
  if (value === "server") return "Nur auf dem Server";
  if (value === "client") return "Nur auf dem Client";
  return "Client + Server";
}

/**
 * Erklaerbare Heuristik (D-027/D-028/D-042): Qualitaet des Veroeffentlichungs-
 * beitrags, Community-Qualitaet und eine rein informative Zuverlaessigkeit.
 * KI-Erstellung wird nicht automatisch bewertet (D-028).
 */
function QualityAnalysisPanel({ mod, git }: { mod: VintageModDetail; git: GitActivitySignal | null }) {
  const analysis = analyzeVintageMod({
    name: mod.name,
    summary: mod.summary,
    author: mod.author,
    side: mod.side,
    kind: mod.kind,
    logoUrl: mod.logoUrl,
    downloads: mod.downloads,
    follows: mod.follows,
    commentCount: mod.commentCount,
    tags: mod.tags,
    lastReleased: mod.lastReleased,
    descriptionText: mod.descriptionText,
    releaseCount: mod.releases.length,
    linkLabels: mod.links.map((link) => link.label),
    screenshotCount: mod.screenshotCount,
  }, { git });
  const { reliability, publicationQuality: publication, communityQuality: community } = analysis;

  return (
    <div className="space-y-gap-card">
      <Card className="p-pad-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-fluid-xs font-semibold uppercase tracking-wide text-ink-muted">Qualität des Veröffentlichungsbeitrags</h2>
          <span className="flex items-center gap-1.5">
            {publication.lowEffort && (
              <Badge tone="danger" title={publication.lowEffortReasons.join("; ")}>Low effort · kein Bild</Badge>
            )}
            <Badge tone="accent">{publication.score}/100</Badge>
          </span>
        </div>
        <div className="mt-2"><ProgressBar value={publication.score} label="Qualität des Veröffentlichungsbeitrags" /></div>
        <p className="mt-1.5 text-fluid-2xs text-ink-muted">25% Profilbild · 25% weitere Medien · 50% Inhalt (Beschreibung, Links, Metadaten)</p>
        {publication.lowEffort && (
          <p className="mt-1 text-fluid-2xs leading-relaxed text-[var(--danger)]">
            Ohne Bild ist der Beitrag auf 35/100 gedeckelt: {publication.lowEffortReasons.join(" · ")}.
          </p>
        )}
        <ul className="mt-1 space-y-0.5 text-fluid-2xs text-ink-muted" aria-label="Teilwerte der Veröffentlichungsqualität">
          {publication.parts.map((part) => (
            <li key={part.key}>· {part.label} ({part.weight}%): {part.score === null ? "keine Daten" : Math.round(part.score)}</li>
          ))}
        </ul>
      </Card>

      <Card className="p-pad-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-fluid-xs font-semibold uppercase tracking-wide text-ink-muted">Community-Qualität</h2>
          <Badge tone="info">{community.score}/100</Badge>
        </div>
        <ul className="mt-1 space-y-0.5 text-fluid-2xs text-ink-muted" aria-label="Teilwerte der Community-Qualität">
          {community.parts.map((part) => (
            <li key={part.key}>· {part.label} ({part.weight}%): {part.score === null ? "keine Bewertung in unserem System" : Math.round(part.score)}</li>
          ))}
        </ul>
        <p className="mt-1.5 text-fluid-2xs leading-relaxed text-ink-muted">
          {community.ratingAvailable
            ? "Bewertungen aus unserem System, negative zählen 1,5-fach; Reichweite-Signale sind an Live-Perzentilen (p50/p90) normalisiert."
            : "Keine Bewertungen in unserem System – der 55%-Anteil entfällt, die übrigen Signale werden renormalisiert. Reichweite-Signale sind an Live-Perzentilen (p50/p90) normalisiert."}
        </p>
      </Card>

      <Card className="p-pad-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-fluid-xs font-semibold uppercase tracking-wide text-ink-muted">Zuverlässigkeit (neutral)</h2>
          <Badge tone="neutral">Info</Badge>
        </div>
        {reliability.factors.length > 0 && (
          <ul className="mt-1.5 space-y-0.5 text-fluid-2xs text-ink-muted" aria-label="Begründung der Zuverlässigkeit">
            {reliability.factors.map((factor) => <li key={factor}>· {factor}</li>)}
          </ul>
        )}
        {reliability.git && (
          <p className="mt-1.5 text-fluid-2xs text-ink-muted">
            Repo: <code className="font-mono">{reliability.git.host}/{reliability.git.repo}</code>
            {reliability.git.stars !== null ? ` · ${reliability.git.stars} Sterne` : ""}
          </p>
        )}
        <p className="mt-1.5 text-fluid-2xs leading-relaxed text-ink-muted">
          Nur Information: Quellcode-Link und Aktivität des Git-Repos (read-only Preflight). Fließt nicht positiv oder negativ in die Qualität ein.
        </p>
      </Card>

      <Card className="p-pad-md">
        <h2 className="text-fluid-xs font-semibold uppercase tracking-wide text-ink-muted">Pflegehinweise ({analysis.flags.length})</h2>
        <p className="mt-1 text-fluid-2xs text-ink-muted">Pflege-Risiko {analysis.effortRisk}/100 – {analysis.effortBand === "low-effort-verdacht" ? "auffällig wenige Pflegeartefakte" : analysis.effortBand === "auffallend" ? "einige Pflegeartefakte fehlen" : analysis.effortBand === "unauffaellig" ? "kein auffälliges Muster" : "zu wenige Daten"}.</p>
        {analysis.flags.length > 0 && (
          <ul className="mt-1.5 space-y-0.5 text-fluid-2xs text-ink-muted" aria-label="Fehlende Pflegeartefakte im Einzelnen">
            {analysis.flags.map((flag) => (
              <li key={flag.code}>· {flag.label} <strong className="tabular-nums">+{flag.weight}</strong> – {flag.detail}</li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-fluid-2xs leading-relaxed text-ink-muted">
          Transparenz, keine Strafe: Einzelne Signale können falsch positiv sein. KI-Erstellung wird nicht automatisch bewertet (D-028).
        </p>
      </Card>
    </div>
  );
}

export default async function VintageModDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  if (!/^\d+$/.test(id)) notFound();
  const result = await getVintageMod(Number(id));
  if (!result.ok && result.error.code === "not_found") notFound();

  // Schneller, read-only Git-Preflight nur fuer den Quellcode-Link (D-038).
  const sourceUrl = result.ok ? result.data.links.find((link) => link.label.toLowerCase() === "quellcode")?.url ?? null : null;
  const gitResult = sourceUrl ? await gitPreflight(sourceUrl) : null;
  const git = gitResult?.ok ? gitResult.data : null;

  // Effektive Seite: deklariertes Feld, per Text korrigiert (D-032).
  const sideInfo = result.ok ? effectiveSide(result.data.side, result.data.summary, result.data.descriptionText) : null;
  const current = (TABS.find((entry) => entry.key === tab)?.key ?? "description");

  return (
    <PublicShell wide>
      <p className="mb-row-md text-fluid-xs"><Link href="/vintage-mods" className="text-accent hover:underline">← Zur Live-Suche</Link></p>
      {!result.ok ? (
        <Card className="p-pad-md">
          <h1 className="text-fluid-xl font-bold">Moddetails momentan nicht erreichbar</h1>
          <p className="mt-2 text-fluid-sm text-ink-secondary">{result.error.message}</p>
          <Link href={`/vintage-mods/${id}`} className="mt-row-lg inline-flex text-fluid-sm font-semibold text-accent hover:underline">Erneut versuchen</Link>
        </Card>
      ) : (
        <article className="space-y-gap-card">
          <header className="rounded-xl border border-border bg-surface p-pad-lg shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-start gap-pad-md">
              <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-surface-raised sm:size-20">
                {result.data.logoUrl ? (
                  <Image src={result.data.logoUrl} alt="" width={80} height={80} unoptimized className="size-full object-contain p-1" />
                ) : (
                  <span aria-hidden className="text-fluid-3xl font-bold text-accent/60">{result.data.name.slice(0, 1).toUpperCase()}</span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="eyebrow">Vintage Story ModDB · Live-Datensatz #{result.data.id}</p>
                <h1 className="display-title mt-0.5 text-fluid-3xl font-bold leading-[var(--lh-tight)]">{result.data.name}</h1>
                <p className="mt-1 text-fluid-sm text-ink-muted">von {result.data.authors.join(", ")}</p>
                <p className="mt-row-sm max-w-prose text-fluid-sm text-ink-secondary">{result.data.summary || "Keine Kurzbeschreibung hinterlegt."}</p>
                <div className="mt-row-md flex flex-wrap items-center gap-x-4 gap-y-1 text-fluid-xs tabular-nums text-ink-muted">
                  <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden />{result.data.downloads.toLocaleString("de-DE")} Downloads</span>
                  <span className="inline-flex items-center gap-1"><UsersRound className="size-3.5" aria-hidden />{result.data.follows.toLocaleString("de-DE")} Follows</span>
                  <span className="inline-flex items-center gap-1"><MessageSquare className="size-3.5" aria-hidden />{result.data.commentCount} Kommentare</span>
                </div>
                <div className="mt-row-sm flex flex-wrap gap-1.5">
                  {result.data.tags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
                </div>
              </div>
              {result.data.originalUrl && (
                <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="inline-flex rounded-lg bg-accent px-4 py-2 text-fluid-sm font-semibold text-accent-ink hover:brightness-105">
                  Original bei ModDB ↗
                </a>
              )}
            </div>
          </header>

          <Tabs tabs={TABS.map((entry) => ({ key: entry.key, label: entry.label }))} current={current} baseHref={`/vintage-mods/${id}`} />

          <div className="grid items-start gap-gap-card xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0">
              {current === "description" && (
                <Card className="p-pad-md">
                  <ModDescription blocks={result.data.descriptionBlocks} />
                  {result.data.originalDescriptionAvailable && (
                    <p className="mt-row-md border-t border-border pt-row-md text-fluid-2xs text-ink-muted">
                      Text, Links und Bilder stammen aus der Originalbeschreibung der ModDB; Bismut rendert sie read-only und hostet keine Dateien. Skripte und Inline-Styles werden entfernt. Die vollständige Beschreibung findest du
                      {result.data.originalUrl ? <> auf der <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">ModDB-Seite</a></> : " auf der ModDB (keine öffentliche Seite verlinkt)"}.
                    </p>
                  )}
                </Card>
              )}

              {current === "gallery" && (
                <Card className="p-pad-md">
                  {result.data.screenshots.some((shot) => shot.url) ? (
                    <ul className="grid gap-2.5 sm:grid-cols-2">
                      {result.data.screenshots.filter((shot) => shot.url).map((shot) => (
                        <li key={shot.id}>
                          <a
                            href={shot.url ?? undefined}
                            target="_blank"
                            rel="noreferrer noopener"
                            title={shot.fileName ?? "Medium in voller Größe öffnen"}
                            className="relative block aspect-[16/9] overflow-hidden rounded-lg border border-border bg-surface-raised transition-colors hover:border-accent"
                          >
                            <Image
                              src={shot.thumbnailUrl ?? shot.url ?? ""}
                              alt={shot.fileName ?? `Medium ${shot.id}`}
                              fill
                              sizes="(min-width: 640px) 50vw, 100vw"
                              unoptimized
                              className="object-contain"
                            />
                          </a>
                          <p className="mt-1 truncate text-fluid-2xs text-ink-muted">{shot.fileName ?? `Medium ${shot.id}`}{shot.createdAt ? ` · ${shot.createdAt.slice(0, 10)}` : ""}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-fluid-sm text-ink-muted">Keine weiteren Medien in der ModDB-API enthalten.</p>
                  )}
                  <p className="mt-row-md border-t border-border pt-row-md text-fluid-2xs text-ink-muted">Medien liegen auf dem offiziellen ModDB-CDN; ein Klick öffnet das Originalbild in einem neuen Tab. Bismut hostet keine Dateien.</p>
                </Card>
              )}

              {current === "releases" && (
                <Card className="p-pad-md">
                  {result.data.releases.length ? (
                    <ul className="grid gap-2.5 sm:grid-cols-2">
                      {result.data.releases.map((release) => (
                        <li key={release.id} className="rounded-lg border border-border bg-surface-raised/40 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <strong>{release.version}</strong>
                            <span className="text-fluid-2xs text-ink-muted">{release.createdAt ?? "Datum unbekannt"}</span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5">{release.compatibleVersions.map((tag) => <Badge key={tag} tone="accent">{tag}</Badge>)}</div>
                          <div className="mt-3 border-t border-border pt-3">
                            {release.fileUrl ? (
                              <a href={release.fileUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-fluid-xs font-semibold text-accent hover:underline">
                                Direkt herunterladen ↘ <span className="font-normal text-ink-muted">({release.fileName ?? "offizielle CDN-Datei"})</span>
                              </a>
                            ) : result.data.originalUrl ? (
                              <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-xs font-semibold text-accent hover:underline">Download auf der ModDB-Seite ↗</a>
                            ) : (
                              <span className="text-fluid-xs text-ink-muted">Kein Download-Link hinterlegt</span>
                            )}
                            <p className="mt-1 text-fluid-2xs text-ink-muted">Direkter Tief-Link zur offiziellen ModDB-Quelle; Bismut hostet und verändert keine Dateien.</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-fluid-sm text-ink-muted">Keine Releases in der API-Antwort enthalten.</p>
                  )}
                </Card>
              )}

              {current === "quality" && <QualityAnalysisPanel mod={result.data} git={git} />}
            </div>

            <aside className="space-y-gap-card" aria-label="Details und Metadaten">
              <SideCard title="Kompatibilität">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="accent">{sideLabel(sideInfo?.effective ?? result.data.side)}</Badge>
                  <Badge tone="neutral">{result.data.kind}</Badge>
                  {result.data.releases[0]?.compatibleVersions.slice(0, 6).map((version) => <Badge key={version} tone="neutral">{version}</Badge>)}
                </div>
                <p className="mt-2 text-fluid-2xs leading-relaxed text-ink-muted">
                  Deklariert: <code className="font-mono">{sideInfo?.declared ?? result.data.side}</code> · effektiv: <code className="font-mono">{sideInfo?.effective ?? result.data.side}</code>
                  {sideInfo?.adjusted ? " (aus dem Text abgeleitet)" : ""}.
                  {sideInfo?.effective === "server"
                    ? " Auf dem Server installieren; Clients brauchen die Mod nicht zwingend."
                    : sideInfo?.effective === "client" ? " Nur auf dem Client nötig." : " Auf Client und Server nutzbar."}
                </p>
              </SideCard>

              <SideCard title="Links">
                <ul className="space-y-1 text-fluid-xs">
                  {result.data.originalUrl && (
                    <li><a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="font-semibold text-accent hover:underline">ModDB-Seite ↗</a></li>
                  )}
                  {result.data.links.map((link) => (
                    <li key={link.label}><a href={link.url} target="_blank" rel="noreferrer noopener" className="font-semibold text-accent hover:underline">{link.label} ↗</a></li>
                  ))}
                  {result.data.links.length === 0 && !result.data.originalUrl && <li className="text-ink-muted">Keine Links gemeldet.</li>}
                </ul>
              </SideCard>

              <SideCard title="Tags">
                {result.data.tags.length ? (
                  <div className="flex flex-wrap gap-1.5">{result.data.tags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}</div>
                ) : <p className="text-fluid-xs text-ink-muted">Keine Tags hinterlegt.</p>}
              </SideCard>

              <SideCard title="Autoren">
                <ul className="space-y-1.5">
                  {result.data.authors.map((author) => (
                    <li key={author} className="flex items-center gap-2 text-fluid-xs text-ink-secondary">
                      <span aria-hidden className="grid size-6 place-items-center rounded-full bg-accent-soft text-fluid-2xs font-semibold text-accent">{author.slice(0, 1).toUpperCase()}</span>
                      {author}
                    </li>
                  ))}
                </ul>
              </SideCard>

              <SideCard title="Details">
                <ul className="space-y-1 text-fluid-xs text-ink-secondary">
                  <li>Releases: <strong className="tabular-nums">{result.data.releases.length}</strong></li>
                  <li>Weitere Medien: <strong className="tabular-nums">{result.data.screenshotCount}</strong></li>
                  <li>Zuletzt veröffentlicht: <strong>{result.data.lastReleased?.slice(0, 10) ?? "unbekannt"}</strong></li>
                  <li>Identifiers: <code className="font-mono text-fluid-2xs">{result.data.identifiers.join(", ") || "–"}</code></li>
                </ul>
              </SideCard>
            </aside>
          </div>
        </article>
      )}
    </PublicShell>
  );
}
