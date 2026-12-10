import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Boxes, Cog, Hammer, MessageSquare, Star, Tag, Train, UsersRound, Wrench } from "lucide-react";
import { Badge, Breadcrumbs, Card, ProgressBar, StatusDot, buttonClass } from "@/ui/primitives";
import { Tabs } from "@/ui/interactive";
import { PublicShell } from "@/ui/shell/shells";
import { ModDescription } from "@/ui/domain/mod-description";
import { ExperienceShareButton } from "@/ui/domain/experience-share-panel";
import { ModShowPanel } from "@/ui/domain/mod-show-panel";
import { ModGalleryPreview } from "@/ui/domain/mod-gallery-preview";
import { MediaGallery } from "@/ui/domain/media-gallery";
import { sideLabel } from "@/ui/domain/mod-side-label";
import { buildMediaProxyPath } from "@/services/media-url";
import { getVintageMod } from "@/services/vintage-moddb";
import { analyzeVintageMod, effectiveSide, type ModQualityAnalysis } from "@/services/mod-quality";
import { gitPreflight } from "@/services/git-preflight";
import type { VintageModScreenshot } from "@/contracts/vintage-moddb";

export const metadata: Metadata = { title: "Vintage ModDB Mod-Detail" };

/** Tab-Reihenfolge nach der Owner-Referenz (D-069). */
const TABS = [
  { key: "overview", label: "Übersicht" },
  { key: "versions", label: "Versionen" },
  { key: "gallery", label: "Galerie" },
  { key: "community", label: "Community" },
  { key: "intelligence", label: "Intelligence" },
  { key: "dependencies", label: "Abhängigkeiten" },
] as const;

/** Alte Links bleiben gueltig (vor D-069: description / player-choice / releases / quality). */
const TAB_ALIASES: Record<string, (typeof TABS)[number]["key"]> = {
  description: "overview",
  releases: "versions",
  "player-choice": "community",
  quality: "intelligence",
};

/**
 * Sidebar-Panel (D-058/D-059): 24 px Padding, 8 px zwischen Titel und Inhalt.
 * Der Inhalt selbst bringt seinen eigenen Rhythmus mit.
 */
function SideCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="p-4">
      <section className="flex flex-col gap-2">
        <h2 className="text-fluid-sm font-semibold text-ink">{title}</h2>
        {children}
      </section>
    </Card>
  );
}

/** Galerie-Eintraege aus dem lokalen Bild-Cache; das Originalbild ist die Vorschau (D-054). */
function galleryImages(shots: VintageModScreenshot[]) {
  return shots.flatMap((shot) => {
    const source = shot.url ?? shot.thumbnailUrl;
    if (!source) return [];
    return [{
      src: buildMediaProxyPath(source) || source,
      alt: shot.fileName ?? `Medium ${shot.id}`,
      caption: `${shot.fileName ?? `Medium ${shot.id}`}${shot.createdAt ? ` · ${shot.createdAt.slice(0, 10)}` : ""}`,
    }];
  });
}

/** Kompakte Spielversions-Anzeige fuer die Kompatibilitaets-Karte. */
function versionLabel(versions: string[]): string {
  if (versions.length === 0) return "unbekannt";
  const visible = versions.slice(0, 2).join(", ");
  return versions.length > 2 ? `${visible} +${versions.length - 2}` : visible;
}

/**
 * Erklaerbare Heuristik (D-027/D-028/D-042): Qualitaet des Veroeffentlichungs-
 * beitrags, Community-Qualitaet und eine rein informative Zuverlaessigkeit.
 * KI-Erstellung wird nicht automatisch bewertet (D-028).
 */
function QualityAnalysisPanel({ analysis }: { analysis: ModQualityAnalysis }) {
  const { reliability, publicationQuality: publication, communityQuality: community } = analysis;

  return (
    <div className="flex flex-col gap-4">
      <Card className="panel-pad">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">Qualität des Veröffentlichungsbeitrags</h2>
            <span className="flex items-center gap-1.5">
              {publication.lowEffort && (
                <Badge tone="danger" title={publication.lowEffortReasons.join("; ")}>Low effort · kein Bild</Badge>
              )}
              <Badge tone="accent">{publication.score}/100</Badge>
            </span>
          </div>
          <ProgressBar value={publication.score} label="Qualität des Veröffentlichungsbeitrags" />
          <p className="text-fluid-2xs text-ink-muted">25% Profilbild · 25% weitere Medien · 50% Inhalt (Beschreibung, Links, Metadaten)</p>
          {publication.lowEffort && (
            <p className="text-fluid-2xs leading-relaxed text-[var(--danger)]">
              Ohne Bild ist der Beitrag auf 35/100 gedeckelt: {publication.lowEffortReasons.join(" · ")}.
            </p>
          )}
          <ul className="flex flex-col gap-0.5 text-fluid-2xs text-ink-muted" aria-label="Teilwerte der Veröffentlichungsqualität">
            {publication.parts.map((part) => (
              <li key={part.key}>· {part.label} ({part.weight}%): {part.score === null ? "keine Daten" : Math.round(part.score)}</li>
            ))}
          </ul>
        </div>
      </Card>

      <Card className="panel-pad">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">Community-Qualität</h2>
            <Badge tone="info">{community.score}/100</Badge>
          </div>
          <ul className="flex flex-col gap-0.5 text-fluid-2xs text-ink-muted" aria-label="Teilwerte der Community-Qualität">
            {community.parts.map((part) => (
              <li key={part.key}>· {part.label} ({part.weight}%): {part.score === null ? "keine Bewertung in unserem System" : Math.round(part.score)}</li>
            ))}
          </ul>
          <p className="text-fluid-2xs leading-relaxed text-ink-muted">
            {community.ratingAvailable
              ? "Bewertungen aus unserem System, negative zählen 1,5-fach; Reichweite-Signale sind an Live-Perzentilen (p50/p90) normalisiert."
              : "Keine Bewertungen in unserem System – der 55%-Anteil entfällt, die übrigen Signale werden renormalisiert. Reichweite-Signale sind an Live-Perzentilen (p50/p90) normalisiert."}
          </p>
        </div>
      </Card>

      <Card className="panel-pad">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">Zuverlässigkeit (neutral)</h2>
            <Badge tone="neutral">Info</Badge>
          </div>
          {reliability.factors.length > 0 && (
            <ul className="flex flex-col gap-0.5 text-fluid-2xs text-ink-muted" aria-label="Begründung der Zuverlässigkeit">
              {reliability.factors.map((factor) => <li key={factor}>· {factor}</li>)}
            </ul>
          )}
          {reliability.git && (
            <p className="text-fluid-2xs text-ink-muted">
              Repo: <code className="font-mono">{reliability.git.host}/{reliability.git.repo}</code>
              {reliability.git.stars !== null ? ` · ${reliability.git.stars} Sterne` : ""}
            </p>
          )}
          <p className="text-fluid-2xs leading-relaxed text-ink-muted">
            Nur Information: Quellcode-Link und Aktivität des Git-Repos (read-only Preflight). Fließt nicht positiv oder negativ in die Qualität ein.
          </p>
        </div>
      </Card>

      <Card className="panel-pad">
        <div className="flex flex-col gap-3">
          <h2 className="text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">Pflegehinweise ({analysis.flags.length})</h2>
          <p className="text-fluid-2xs text-ink-muted">Pflege-Risiko {analysis.effortRisk}/100 – {analysis.effortBand === "low-effort-verdacht" ? "auffällig wenige Pflegeartefakte" : analysis.effortBand === "auffallend" ? "einige Pflegeartefakte fehlen" : analysis.effortBand === "unauffaellig" ? "kein auffälliges Muster" : "zu wenige Daten"}.</p>
          {analysis.flags.length > 0 && (
            <ul className="flex flex-col gap-0.5 text-fluid-2xs text-ink-muted" aria-label="Fehlende Pflegeartefakte im Einzelnen">
              {analysis.flags.map((flag) => (
                <li key={flag.code}>· {flag.label} <strong className="tabular-nums">+{flag.weight}</strong> – {flag.detail}</li>
              ))}
            </ul>
          )}
          <p className="text-fluid-2xs leading-relaxed text-ink-muted">
            Transparenz, keine Strafe: Einzelne Signale können falsch positiv sein. KI-Erstellung wird nicht automatisch bewertet (D-028).
          </p>
        </div>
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
  const current = TABS.find((entry) => entry.key === tab)?.key ?? TAB_ALIASES[tab ?? ""] ?? "overview";
  // Eine Berechnung fuer Intelligenz-Tab und die kompakte Seitenleiste (D-057).
  const analysis = result.ok
    ? analyzeVintageMod({
        name: result.data.name,
        summary: result.data.summary,
        author: result.data.author,
        side: result.data.side,
        kind: result.data.kind,
        logoUrl: result.data.logoUrl,
        downloads: result.data.downloads,
        follows: result.data.follows,
        commentCount: result.data.commentCount,
        tags: result.data.tags,
        lastReleased: result.data.lastReleased,
        descriptionText: result.data.descriptionText,
        releaseCount: result.data.releases.length,
        linkLabels: result.data.links.map((link) => link.label),
        screenshotCount: result.data.screenshotCount,
      }, { git })
    : null;
  const compatibleVersions = result.ok ? result.data.releases[0]?.compatibleVersions ?? [] : [];
  const gallery = result.ok ? galleryImages(result.data.screenshots) : [];

  return (
    <PublicShell wide>
      {!result.ok ? (
        <div className="layout-stack">
          <p className="text-fluid-xs"><Link href="/vintage-mods" className="text-accent hover:underline">← Zurück zum Live-Katalog</Link></p>
          <Card className="panel-pad">
            <h1 className="text-fluid-xl font-bold">Moddetails momentan nicht erreichbar</h1>
            <p className="mt-2 text-fluid-sm text-ink-secondary">{result.error.message}</p>
            <Link href={`/vintage-mods/${id}`} className="mt-4 inline-flex text-fluid-sm font-semibold text-accent hover:underline">Erneut versuchen</Link>
          </Card>
        </div>
      ) : (
        <div className="layout-stack layout-stack-detail mx-auto w-full max-w-[var(--shell-max-detail)]">
          <Breadcrumbs items={[{ href: "/vintage-mods", label: "Live-Katalog" }, { label: result.data.name }]} />

          <div className="layout-stack-tight">
            <ModShowPanel mod={result.data} />
          </div>

          <Tabs tabs={TABS.map((entry) => ({ key: entry.key, label: entry.label }))} current={current} baseHref={`/vintage-mods/${id}`} />

          {current === "community" && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-transparent bg-accent-soft px-3 py-1 text-fluid-xs font-semibold text-accent">
                <Star className="size-3.5" aria-hidden /> Bewertungen (0)
              </span>
              <a
                href={result.data.originalUrl ?? "#"}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface px-3 py-1 text-fluid-xs text-ink-secondary hover:border-border-glow hover:bg-surface-raised"
              >
                <MessageSquare className="size-3.5" aria-hidden /> Diskussion ({result.data.commentCount})
              </a>
            </div>
          )}

          <div className="layout-body mod-detail-layout">
            <div className="stack-content min-w-0">
              {current === "overview" && (
                <>
                  <CommunityFeedback
                    modId={result.data.id}
                    modName={result.data.name}
                    commentCount={result.data.commentCount}
                  />

                  {gallery.length > 0 && (
                    <Card className="panel-pad">
                      <ModGalleryPreview items={gallery} />
                    </Card>
                  )}

                  {result.data.tags.length > 0 && <ModGlance tags={result.data.tags} />}

                  <Card className="panel-pad">
                    <div className="reading-measure flex flex-col gap-3">
                      <h2 className="text-fluid-base font-semibold">Über diesen Mod</h2>
                      <ModDescription html={result.data.descriptionHtml} />
                      {result.data.originalDescriptionAvailable && (
                        <p className="border-t border-border pt-3 text-fluid-2xs text-ink-muted">
                          Inhalt und Struktur stammen aus der Originalbeschreibung der ModDB. Bismut entfernt Skripte, Inline-Styles und fremde Klassen und rendert alles im eigenen Layout; Bilder liegen im lokalen Cache. Die vollständige Beschreibung findest du
                          {result.data.originalUrl ? <> auf der <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">ModDB-Seite</a></> : " auf der ModDB (keine öffentliche Seite verlinkt)"}.
                        </p>
                      )}
                    </div>
                  </Card>
                </>
              )}

              {current === "gallery" && (
                <Card className="panel-pad">
                  <div className="flex flex-col gap-4">
                    <MediaGallery items={galleryImages(result.data.screenshots)} />
                    <p className="border-t border-border pt-4 text-fluid-2xs text-ink-muted">Vorschauen und Vollbild kommen aus dem lokalen Bild-Cache; ein Klick öffnet die Ansicht in dieser Seite. Kein neuer Tab, keine Fremd-CDN im Browser.</p>
                  </div>
                </Card>
              )}

              {current === "versions" && (
                <Card className="panel-pad">
                  <div className="flex flex-col gap-4">
                    <h2 className="text-fluid-base font-semibold">Versionen ({result.data.releases.length})</h2>
                    {result.data.releases.length ? (
                      <ul className="grid gap-4 sm:grid-cols-2">
                        {result.data.releases.map((release) => (
                          <li key={release.id} className="flex flex-col gap-3 rounded-md border border-border bg-surface-raised/40 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <strong>{release.version}</strong>
                              <span className="text-fluid-2xs text-ink-muted">{release.createdAt ?? "Datum unbekannt"}</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">{release.compatibleVersions.map((tag) => <Badge key={tag} tone="accent">{tag}</Badge>)}</div>
                            <div className="flex flex-col gap-2 border-t border-border pt-3">
                              {release.fileUrl ? (
                                <a href={release.fileUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-fluid-xs font-semibold text-accent hover:underline">
                                  Direkt herunterladen ↘ <span className="font-normal text-ink-muted">({release.fileName ?? "offizielle CDN-Datei"})</span>
                                </a>
                              ) : result.data.originalUrl ? (
                                <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-xs font-semibold text-accent hover:underline">Download auf der ModDB-Seite ↗</a>
                              ) : (
                                <span className="text-fluid-xs text-ink-muted">Kein Download-Link hinterlegt</span>
                              )}
                              <p className="text-fluid-2xs text-ink-muted">Direkter Tief-Link zur offiziellen ModDB-Quelle; Bismut hostet und verändert keine Dateien.</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-fluid-sm text-ink-muted">Keine Releases in der API-Antwort enthalten.</p>
                    )}
                  </div>
                </Card>
              )}

              {current === "community" && (
                <Card className="panel-pad">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <h2 className="text-fluid-base font-semibold">Player Choice</h2>
                      <Badge tone="warning">Konzept-Demo</Badge>
                    </div>
                    <p className="text-fluid-sm text-ink-secondary">
                      Für diesen Live-Mod gibt es noch keine strukturierten Spielerfahrungen in Bismut. Hier
                      erscheinen später begründete Empfehlungen und Trade-offs aus der Community – getrennt
                      von Downloads und Popularität, ohne erfundene Stimmen.
                    </p>
                    <ul className="flex flex-col gap-2 text-fluid-xs text-ink-muted" aria-label="Geplante Player-Choice-Inhalte">
                      <li>· Erfahrungen mit Begründung („funktioniert im Mehrspieler“, „braucht viel Speicher“)</li>
                      <li>· Trade-offs statt Daumen-Zahlen: was der Mod gut kann, was er kostet</li>
                      <li>· Getrennte redaktionelle Einordnung, sichtbar als solche markiert</li>
                    </ul>
                    <Link href="/player-choice" className="inline-flex text-fluid-sm font-semibold text-accent hover:underline">
                      Player Choice im Community-Bereich ansehen →
                    </Link>
                  </div>
                </Card>
              )}

              {current === "intelligence" && analysis && <QualityAnalysisPanel analysis={analysis} />}

              {current === "dependencies" && (
                <Card className="panel-pad">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <h2 className="text-fluid-base font-semibold">Abhängigkeiten</h2>
                      <Badge tone="neutral">keine Daten in der ModDB-API</Badge>
                    </div>
                    <p className="text-fluid-sm text-ink-secondary">
                      Die offizielle ModDB liefert zu diesem Eintrag keine maschinenlesbare Abhängigkeitsliste.
                      Was in der Beschreibung steht (z. B. „Requires CommonLib“), ist redaktioneller Text und
                      keine geprüfte Anforderung – Bismut rät hier deshalb nichts hinzu.
                    </p>
                    <p className="text-fluid-2xs leading-relaxed text-ink-muted">
                      Sobald ein Mod mit Bismut-Manifest vorliegt, zeigt dieser Tab echte Anforderungen,
                      Versionsbereiche und Konflikte statt Vermutungen.
                    </p>
                  </div>
                </Card>
              )}
            </div>

            <aside className="stack-panels" aria-label="Details und Metadaten">
              <SideCard title="Kompatibilität">
                <dl className="flex flex-col gap-2 text-fluid-xs">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink-muted">Spielversion</dt>
                    <dd className="text-right font-semibold tabular-nums text-ink-secondary" title={compatibleVersions.join(", ") || "keine Angabe"}>
                      {versionLabel(compatibleVersions)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink-muted">Umgebung</dt>
                    <dd className="font-semibold text-accent">{sideLabel(result.data.side)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink-muted">Abhängigkeiten</dt>
                    <dd className="text-right font-semibold text-ink-secondary">Keine Angaben</dd>
                  </div>
                </dl>
                <p className="text-fluid-2xs leading-relaxed text-ink-muted">
                  Deklariert <code className="font-mono">{sideInfo?.declared ?? result.data.side}</code>
                  {sideInfo?.adjusted ? <> · aus dem Text abgeleitet <code className="font-mono">{sideInfo.effective}</code></> : null}.
                  {sideInfo?.effective === "server"
                    ? " Auf dem Server installieren; Clients brauchen die Mod nicht zwingend."
                    : sideInfo?.effective === "client" ? " Nur auf dem Client nötig." : " Auf Client und Server nutzbar."}
                </p>
              </SideCard>

              <SideCard title="Player Choice">
                <div className="flex items-baseline gap-2">
                  <span className="text-fluid-2xl font-bold leading-none text-ink">–</span>
                  <span className="text-fluid-2xs text-ink-muted">/ 5</span>
                </div>
                <div className="flex items-center gap-0.5 text-ink-muted" aria-label="Keine Sterne-Bewertung vorhanden">
                  {Array.from({ length: 5 }).map((_, index) => <Star key={index} className="size-4" aria-hidden />)}
                </div>
                <p className="text-fluid-2xs text-ink-muted">0 Bewertungen</p>
                <ExperienceShareButton
                  modId={result.data.id}
                  modName={result.data.name}
                  commentCount={result.data.commentCount}
                  variant="secondary"
                  className="w-full"
                  label="Bewertung schreiben"
                  icon="pencil"
                />
              </SideCard>

              {analysis && (
                <SideCard title="Mod Intelligence">
                  <ul className="flex flex-col gap-2 text-fluid-2xs">
                    <li className="flex items-center gap-2">
                      <StatusDot state={analysis.publicationQuality.score >= 70 ? "ok" : analysis.publicationQuality.score >= 40 ? "warn" : "error"} />
                      <span className="text-ink-muted">Veröffentlichungsqualität:</span>
                      <span className="font-semibold tabular-nums text-ink-secondary">{analysis.publicationQuality.score}/100</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <StatusDot state={analysis.effortRisk <= 30 ? "ok" : analysis.effortRisk <= 60 ? "warn" : "error"} />
                      <span className="text-ink-muted">Pflege-Risiko:</span>
                      <span className="font-semibold tabular-nums text-ink-secondary">{analysis.effortRisk}/100</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <StatusDot state="idle" />
                      <span className="text-ink-muted">Performance:</span>
                      <span className="font-semibold text-ink-secondary">Keine Daten</span>
                    </li>
                  </ul>
                </SideCard>
              )}

              <SideCard title="Autoren">
                <ul className="flex flex-col gap-2">
                  {result.data.authors.map((author) => (
                    <li key={author} className="flex items-center gap-2.5 text-fluid-sm text-ink-secondary">
                      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-fluid-2xs font-semibold text-accent">{author.slice(0, 1).toUpperCase()}</span>
                      <span className="truncate">{author}</span>
                    </li>
                  ))}
                  {result.data.authors.length === 0 && <li className="text-fluid-xs text-ink-muted">Keine Autor:innen gemeldet.</li>}
                </ul>
              </SideCard>

              <SideCard title="Details">
                <dl className="flex flex-col gap-1.5 text-fluid-xs">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink-muted">Release</dt>
                    <dd className="font-semibold tabular-nums text-ink-secondary">{result.data.releases.length}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink-muted">Weitere Medien</dt>
                    <dd className="font-semibold tabular-nums text-ink-secondary">{result.data.screenshotCount}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink-muted">Zuletzt aktualisiert</dt>
                    <dd className="font-semibold tabular-nums text-ink-secondary">{result.data.lastReleased?.slice(0, 10) ?? "unbekannt"}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink-muted">Lizenz</dt>
                    <dd className="font-semibold text-ink-secondary">–</dd>
                  </div>
                  {result.data.originalUrl && (
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-ink-muted">Quelle</dt>
                      <dd><a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="font-semibold text-accent hover:underline">ModDB-Seite ↗</a></dd>
                    </div>
                  )}
                  {result.data.links.map((link) => (
                    <div key={link.label} className="flex items-baseline justify-between gap-4">
                      <dt className="text-ink-muted">{link.label}</dt>
                      <dd><a href={link.url} target="_blank" rel="noreferrer noopener" className="font-semibold text-accent hover:underline">Öffnen ↗</a></dd>
                    </div>
                  ))}
                </dl>
              </SideCard>
            </aside>
          </div>
        </div>
      )}
    </PublicShell>
  );
}

/** Icon fuer die "Auf einen Blick"-Leiste: nur aus dem ModDB-Tag abgeleitet. */
function glanceIcon(tag: string) {
  const key = tag.toLowerCase();
  if (/vehicle|transport|train|ship|air/.test(key)) return Train;
  if (/tool/.test(key)) return Wrench;
  if (/craft/.test(key)) return Hammer;
  if (/build|construction|block|decor/.test(key)) return Boxes;
  if (/tech|machine|industrial/.test(key)) return Cog;
  return Tag;
}

/** Vier ModDB-Tags als ruhige Merkmalsleiste (D-069). */
function ModGlance({ tags }: { tags: string[] }) {
  return (
    <Card className="panel-pad">
      <h2 className="text-fluid-base font-semibold">Auf einen Blick</h2>
      <ul className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tags.slice(0, 4).map((tag) => {
          const Icon = glanceIcon(tag);
          return (
            <li key={tag} className="flex items-center gap-2.5">
              <Icon className="size-5 shrink-0 text-accent" aria-hidden />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-fluid-sm font-semibold text-ink">{tag}</span>
                <span className="text-fluid-2xs text-ink-muted">ModDB-Tag</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/**
 * Community-Feedback (D-069): der Platz fuer Bewertungen bleibt sichtbar,
 * aber ohne erfundene Prozentwerte. Live-Mods haben keine Bismut-Bewertungen.
 */
function CommunityFeedback({ modId, modName, commentCount }: { modId: number; modName: string; commentCount: number }) {
  return (
    <Card className="panel-pad">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-fluid-base font-semibold">
          <UsersRound className="size-4 text-ink-muted" aria-hidden /> Neuestes Feedback
        </h2>
        <p className="text-fluid-2xs text-ink-muted">
          0 Bewertungen · {commentCount.toLocaleString("de-DE")} Kommentare · Keine Empfehlungen
        </p>
      </div>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-fluid-2xl font-bold leading-none text-ink">–</span>
            <span className="text-fluid-xs text-ink-muted">Noch keine Bewertungen in Bismut</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-raised" aria-hidden>
            <div className="h-full w-0 bg-accent" />
          </div>
          <p className="mt-3 text-fluid-2xs leading-relaxed text-ink-muted">
            Aspekte wie Umfang, Atmosphäre, Komplexität oder Performance erscheinen hier, sobald Spieler:innen sie begründet bewerten.
          </p>
        </div>
        <ExperienceShareButton modId={modId} modName={modName} commentCount={commentCount} variant="secondary" label="Bewertung schreiben" icon="pencil" />
      </div>
    </Card>
  );
}
