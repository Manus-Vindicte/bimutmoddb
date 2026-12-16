import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageSquare, Scale, Star, ThumbsUp } from "lucide-react";
import { Badge, Breadcrumbs, Card, Disclosure, ProgressBar, StatusDot, buttonClass } from "@/ui/primitives";
import { Tabs } from "@/ui/interactive";
import { PublicShell } from "@/ui/shell/shells";
import { ModDescription, ReleaseNotes } from "@/ui/domain/mod-description";
import { compileContent } from "@/services/content-engine";
import { ExperienceShareButton } from "@/ui/domain/experience-share-panel";
import { ModShowPanel } from "@/ui/domain/mod-show-panel";
import { ModGalleryPreview } from "@/ui/domain/mod-gallery-preview";
import { MediaGallery } from "@/ui/domain/media-gallery";
import { sideLabel } from "@/ui/domain/mod-side-label";
import { buildMediaProxyPath } from "@/services/media-url";
import { getVintageMod, getVintageModComments } from "@/services/vintage-moddb";
import { analyzeVintageMod, declaresAiSupportedDevelopment, effectiveSide, type ModQualityAnalysis } from "@/services/mod-quality";
import { gitPreflight } from "@/services/git-preflight";
import type { VintageComment, VintageModScreenshot } from "@/contracts/vintage-moddb";
import type { Locale } from "@/contracts/common";
import type { StringKey } from "@/i18n/de";
import { getServerLocale, translate } from "@/i18n/translate";

export const metadata: Metadata = { title: "Vintage ModDB Mod-Detail" };

/** Tab-Reihenfolge nach der Owner-Referenz (D-069). */
const TABS = [
  { key: "overview", labelKey: "detail.tab.overview" },
  { key: "versions", labelKey: "detail.tab.versions" },
  { key: "gallery", labelKey: "detail.tab.gallery" },
  { key: "community", labelKey: "detail.tab.community" },
  { key: "intelligence", labelKey: "detail.tab.intelligence" },
  { key: "dependencies", labelKey: "detail.tab.dependencies" },
] as const satisfies readonly { key: string; labelKey: StringKey }[];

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
    <Card className="p-3">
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

/** Zentrale Erfahrungsaspekte der Player-Choice-Sidebar (PT-BMD-008). */
const EXPERIENCE_ASPECTS = ["Fun", "Balance", "Performance", "Mehrspieler", "Kompatibilität"] as const;

/**
 * Erklaerbare Heuristik (D-027/D-028/D-042): Qualitaet des Veroeffentlichungs-
 * beitrags, Community-Qualitaet und eine rein informative Zuverlaessigkeit.
 * KI-Erstellung wird nicht automatisch bewertet (D-028).
 */
const PART_LABEL_KEYS: Record<string, StringKey> = {
  logo: "detail.part.logo", media: "detail.part.media", description: "detail.part.description",
  links: "detail.part.links", meta: "detail.part.meta", interactions: "detail.part.interactions",
  follows: "detail.part.follows", downloads: "detail.part.downloads", rating: "detail.part.rating",
};

function QualityAnalysisPanel({ analysis, authors, aiDeclared, locale }: { analysis: ModQualityAnalysis; authors: string[]; aiDeclared: boolean; locale: Locale }) {
  const { reliability, publicationQuality: publication, communityQuality: community } = analysis;
  const architect = authors.length > 0 ? authors.join(", ") : "ich";

  return (
    <div className="flex flex-col gap-4">
      {aiDeclared && (
      <p className="flex items-start gap-2 text-fluid-xs leading-relaxed text-ink-muted">
        <Scale className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
        <span>
          <strong className="font-semibold text-ink-secondary">{translate(locale, "detail.neutralityLabel")}</strong>{" "}
          {translate(locale, "detail.quote", { architect })}
        </span>
      </p>
      )}
      <Card className="panel-pad">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">{translate(locale, "detail.quality.title")}</h2>
            <span className="flex items-center gap-1.5">
              {publication.lowEffort && (
                <Badge tone="danger" title={publication.lowEffortReasons.join("; ")}>{translate(locale, "card.lowEffortNoImage")}</Badge>
              )}
              <Badge tone="accent">{publication.score}/100</Badge>
            </span>
          </div>
          <ProgressBar value={publication.score} label={translate(locale, "detail.quality.title")} />
          <p className="text-fluid-2xs text-ink-muted">{translate(locale, "detail.quality.sub")}</p>
          {publication.lowEffort && (
            <p className="text-fluid-2xs leading-relaxed text-danger">
              {translate(locale, "detail.lowEffortCap")} {publication.lowEffortReasons.join(" · ")}.
            </p>
          )}
          <ul className="flex flex-col gap-0.5 text-fluid-2xs text-ink-muted" aria-label="Teilwerte der Veröffentlichungsqualität">
            {publication.parts.map((part) => (
              <li key={part.key}>· {PART_LABEL_KEYS[part.key] ? translate(locale, PART_LABEL_KEYS[part.key]) : part.label} ({part.weight}%): {part.score === null ? translate(locale, "detail.noData") : Math.round(part.score)}</li>
            ))}
          </ul>
        </div>
      </Card>

      <Card className="panel-pad">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">{translate(locale, "detail.community.title")}</h2>
            <Badge tone="info">{community.score}/100</Badge>
          </div>
          <ul className="flex flex-col gap-0.5 text-fluid-2xs text-ink-muted" aria-label="Teilwerte der Community-Qualität">
            {community.parts.map((part) => (
              <li key={part.key}>· {PART_LABEL_KEYS[part.key] ? translate(locale, PART_LABEL_KEYS[part.key]) : part.label} ({part.weight}%): {part.score === null ? translate(locale, "detail.noRating") : Math.round(part.score)}</li>
            ))}
          </ul>
          <p className="text-fluid-2xs leading-relaxed text-ink-muted">
            {translate(locale, community.ratingAvailable ? "detail.community.noteAvailable" : "detail.community.noteUnavailable")}
          </p>
        </div>
      </Card>

      <Card className="panel-pad">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">{translate(locale, "detail.reliability.title")}</h2>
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
  const locale = await getServerLocale();
  if (!/^\d+$/.test(id)) notFound();
  const result = await getVintageMod(Number(id));
  if (!result.ok && result.error.code === "not_found") notFound();

  // Schneller, read-only Git-Preflight nur fuer den Quellcode-Link (D-038).
  const sourceUrl = result.ok ? result.data.links.find((link) => link.label.toLowerCase() === "quellcode")?.url ?? null : null;
  const [gitResult, commentsResult] = result.ok
    ? await Promise.all([
        sourceUrl ? gitPreflight(sourceUrl) : Promise.resolve(null),
        result.data.assetId > 0 ? getVintageModComments(result.data.assetId).catch(() => null) : Promise.resolve(null),
      ])
    : [null, null];
  const git = gitResult?.ok ? gitResult.data : null;
  const commentsAvailable = Boolean(commentsResult?.ok);
  const rawComments: VintageComment[] = commentsResult?.ok
    ? [...commentsResult.data].sort((a, b) => (b.created ?? "").localeCompare(a.created ?? "") || b.commentid - a.commentid)
    : [];
  const totalCommentCount = commentsAvailable ? rawComments.length : (result.ok ? result.data.commentCount : 0);
  const renderedComments = rawComments.slice(0, 60).map((comment) => {
    const compiled = compileContent(comment.text, `comment:${comment.commentid}`);
    return {
      ...comment,
      html: compiled.html,
      excerpt: compiled.text.trim(),
    };
  });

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
            <ModShowPanel mod={result.data} locale={locale} />
          </div>

          <Tabs tabs={TABS.map((entry) => ({ key: entry.key, label: translate(locale, entry.labelKey) }))} current={current} baseHref={`/vintage-mods/${id}`} compact />

          {current === "community" && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-transparent bg-accent-soft px-3 py-1 text-fluid-xs font-semibold text-accent">
                <Star className="size-3.5" aria-hidden /> Bewertungen (0)
              </span>
              <a
                href="#discussion"
                className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface px-3 py-1 text-fluid-xs text-ink-secondary hover:border-border-glow hover:bg-surface-raised"
              >
                <MessageSquare className="size-3.5" aria-hidden /> Diskussion ({totalCommentCount})
              </a>
            </div>
          )}

          <div className="layout-body mod-detail-layout">
            <div className="stack-content min-w-0 gap-2">
              {current === "overview" && (
                <>
                  {gallery.length > 0 && (
                    <Card className="p-4">
                      <ModGalleryPreview items={gallery} />
                    </Card>
                  )}

                  <Card className="p-3">
                    <div className="flex flex-col gap-2">
                      <h2 className="text-fluid-sm font-semibold">Beschreibung</h2>
                      <ModDescription
                        html={result.data.descriptionHtml}
                        expandLabel="Vollständige Beschreibung anzeigen"
                        collapseLabel="Beschreibung einklappen"
                        footer={result.data.originalUrl ? (
                          <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener"
                            className="text-fluid-xs text-accent hover:underline">Original auf der ModDB ↗</a>
                        ) : undefined}
                      />
                    </div>
                  </Card>

                  <CommunityOverview
                    modId={result.data.id}
                    modName={result.data.name}
                    commentCount={totalCommentCount}
                    commentsAvailable={commentsAvailable}
                    previews={renderedComments.slice(0, 2)}
                  />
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
                      <ul className="grid gap-pad-md">
                        {result.data.releases.map((release) => (
                          <li key={release.id} className="min-w-0 flex flex-col gap-pad-sm rounded-md border border-border bg-surface-raised/40 p-pad-md break-words">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <strong>{release.version}</strong>
                              <span className="text-fluid-2xs text-ink-muted">{release.createdAt ?? "Datum unbekannt"}</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">{release.compatibleVersions.map((tag) => <Badge key={tag} tone="accent">{tag}</Badge>)}</div>
                            <div className="flex flex-col gap-2 border-t border-border pt-3">
                              {release.fileUrl ? (
                                <a href={release.fileUrl} download={release.fileName ?? undefined} rel="noreferrer noopener" className="inline-flex items-center gap-1 text-fluid-xs font-semibold text-accent hover:underline">
                                  Direkt herunterladen ↘ <span className="font-normal text-ink-muted">({release.fileName ?? "ZIP-Archiv"})</span>
                                </a>
                              ) : result.data.originalUrl ? (
                                <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-xs font-semibold text-accent hover:underline">Download auf der ModDB-Seite ↗</a>
                              ) : (
                                <span className="text-fluid-xs text-ink-muted">Kein Download-Link hinterlegt</span>
                              )}
                            </div>
                            {release.changelog ? (
                              <ReleaseNotes releaseId={release.id} html={compileContent(release.changelog, "release:" + release.id).html} />
                            ) : null}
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
                <>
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

                  <section id="discussion" aria-labelledby="discussion-heading" className="scroll-mt-20">
                    <Card className="panel-pad">
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 id="discussion-heading" className="flex items-center gap-2 text-fluid-base font-semibold">
                            <MessageSquare className="size-4 text-accent" aria-hidden />
                            Diskussion ({totalCommentCount.toLocaleString("de-DE")})
                          </h2>
                          {result.data.originalUrl && (
                            <a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-xs text-ink-muted hover:text-accent hover:underline">
                              Original auf ModDB ↗
                            </a>
                          )}
                        </div>

                        {!commentsAvailable ? (
                          <p className="text-fluid-sm text-ink-muted">Kommentare konnten gerade nicht geladen werden.</p>
                        ) : renderedComments.length === 0 ? (
                          <p className="text-fluid-sm text-ink-muted">Noch keine Kommentare in der ModDB.</p>
                        ) : (
                          <ul className="flex flex-col gap-3">
                            {renderedComments.map((comment) => (
                              <li key={comment.commentid} className="rounded-md border border-border bg-surface-raised/40 p-pad-sm">
                                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-fluid-2xs text-ink-muted">
                                  <span className="font-semibold text-ink-secondary">
                                    {comment.userid > 0 ? `Mitglied #${comment.userid}` : "ModDB-Mitglied"}
                                  </span>
                                  <span>{comment.created ?? ""}</span>
                                </div>
                                {comment.html ? (
                                  <div
                                    className="mod-description text-fluid-xs leading-relaxed text-ink-secondary"
                                    dangerouslySetInnerHTML={{ __html: comment.html }}
                                  />
                                ) : (
                                  <p className="text-fluid-xs text-ink-muted">{comment.excerpt || "Leerer Kommentar."}</p>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </Card>
                  </section>
                </>
              )}

              {current === "intelligence" && analysis && (
                <QualityAnalysisPanel
                  analysis={analysis}
                  authors={result.data.authors}
                  aiDeclared={declaresAiSupportedDevelopment(`${result.data.summary}\n${result.data.descriptionText}`)}
                  locale={locale}
                />
              )}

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

            <aside className="stack-panels" aria-label="Entscheidungshilfe">
              <SideCard title="Kompatibilität & Abhängigkeiten">
                <dl className="flex flex-col gap-1.5 text-fluid-xs">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink-muted">Umgebung</dt>
                    <dd className="font-semibold text-accent">{sideLabel(result.data.side)}</dd>
                  </div>
                </dl>
                <Disclosure summary={`Spielversionen (${compatibleVersions.length})`}>
                  {compatibleVersions.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {compatibleVersions.map((version) => <Badge key={version} tone="accent">{version}</Badge>)}
                    </div>
                  ) : (
                    <p className="text-fluid-2xs text-ink-muted">Keine Spielversion angegeben.</p>
                  )}
                </Disclosure>
                <Disclosure summary="Abhängigkeiten">
                  <p className="text-fluid-2xs leading-relaxed text-ink-muted">
                    Keine maschinenlesbare Abhängigkeitsliste in der ModDB-API. Details im Tab „Abhängigkeiten“.
                  </p>
                  <p className="mt-1 text-fluid-2xs leading-relaxed text-ink-muted">
                    Umgebung deklariert <code className="font-mono">{sideInfo?.declared ?? result.data.side}</code>
                    {sideInfo?.adjusted ? <> · aus dem Text abgeleitet <code className="font-mono">{sideInfo.effective}</code></> : null}.
                    {sideInfo?.effective === "server"
                      ? " Auf dem Server installieren; Clients brauchen die Mod nicht zwingend."
                      : sideInfo?.effective === "client" ? " Nur auf dem Client nötig." : " Auf Client und Server nutzbar."}
                  </p>
                </Disclosure>
              </SideCard>

              <SideCard title="Player Choice">
                <div className="flex items-center justify-between text-fluid-2xs">
                  <span className="text-ink-muted">Bismut-Bewertungen</span>
                  <span className="font-semibold tabular-nums text-ink-secondary">0</span>
                </div>
                <ul className="flex flex-col gap-1 text-fluid-2xs" aria-label="Erfahrungsaspekte ohne Bewertung">
                  {EXPERIENCE_ASPECTS.map((aspect) => (
                    <li key={aspect} className="flex items-baseline justify-between gap-3">
                      <span className="text-ink-muted">{aspect}</span>
                      <span className="font-semibold tabular-nums text-ink-secondary">–</span>
                    </li>
                  ))}
                </ul>
                {process.env.NODE_ENV !== "production" && (
                  <ExperienceShareButton
                    modId={result.data.id}
                    modName={result.data.name}
                    commentCount={result.data.commentCount}
                    variant="secondary"
                    className="w-full"
                    label="Bewertung schreiben"
                    icon="pencil"
                  />
                )}
              </SideCard>

              {analysis && (
                <SideCard title="Mod Intelligence">
                  <ul className="flex flex-col gap-1.5 text-fluid-2xs">
                    <li className="flex items-center gap-2">
                      <StatusDot state={analysis.publicationQuality.score >= 70 ? "ok" : analysis.publicationQuality.score >= 40 ? "warn" : "error"} />
                      <span className="text-ink-muted">{translate(locale, "detail.sidebar.quality")}</span>
                      <span className="ml-auto font-semibold tabular-nums text-ink-secondary">{analysis.publicationQuality.score}/100</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <StatusDot state={analysis.effortRisk <= 30 ? "ok" : analysis.effortRisk <= 60 ? "warn" : "error"} />
                      <span className="text-ink-muted">{translate(locale, "detail.sidebar.risk")}</span>
                      <span className="ml-auto font-semibold tabular-nums text-ink-secondary">{analysis.effortRisk}/100</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <StatusDot state="idle" />
                      <span className="text-ink-muted">{translate(locale, "detail.sidebar.performance")}</span>
                      <span className="ml-auto font-semibold text-ink-secondary">{translate(locale, "detail.noData")}</span>
                    </li>
                  </ul>
                  <Link href={`/vintage-mods/${id}?tab=intelligence`} className="text-fluid-2xs font-semibold text-accent hover:underline">
                    {translate(locale, "detail.sidebar.openReport")} →
                  </Link>
                </SideCard>
              )}

              <SideCard title="Projektinformationen">
                <Disclosure summary="Projektinformationen, Autoren & Quellen">
                  <div className="flex flex-col gap-3">
                    <dl className="flex flex-col gap-1 text-fluid-2xs">
                      <div className="flex justify-between gap-3"><dt className="text-ink-muted">Release</dt><dd className="font-semibold tabular-nums text-ink-secondary">{result.data.releases.length}</dd></div>
                      <div className="flex justify-between gap-3"><dt className="text-ink-muted">Weitere Medien</dt><dd className="font-semibold tabular-nums text-ink-secondary">{result.data.screenshotCount}</dd></div>
                      <div className="flex justify-between gap-3"><dt className="text-ink-muted">Zuletzt aktualisiert</dt><dd className="font-semibold tabular-nums text-ink-secondary">{result.data.lastReleased?.slice(0, 10) ?? "unbekannt"}</dd></div>
                      <div className="flex justify-between gap-3"><dt className="text-ink-muted">Lizenz</dt><dd className="font-semibold text-ink-secondary">–</dd></div>
                    </dl>
                    <div className="flex flex-col gap-1">
                      <p className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">Autoren</p>
                      <ul className="flex flex-col gap-1.5">
                        {result.data.authors.map((author) => (
                          <li key={author} className="flex items-center gap-2 text-fluid-2xs text-ink-secondary">
                            <span aria-hidden className="grid size-5 place-items-center rounded-full bg-accent-soft text-fluid-3xs font-semibold text-accent">{author.slice(0, 1).toUpperCase()}</span>
                            <span className="truncate">{author}</span>
                          </li>
                        ))}
                        {result.data.authors.length === 0 && <li className="text-fluid-2xs text-ink-muted">Keine Autor:innen gemeldet.</li>}
                      </ul>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-fluid-2xs font-semibold uppercase tracking-wide text-ink-muted">Quellen</p>
                      <ul className="flex flex-col gap-1 text-fluid-2xs">
                        {result.data.originalUrl && (
                          <li><a href={result.data.originalUrl} target="_blank" rel="noreferrer noopener" className="font-semibold text-accent hover:underline">ModDB-Seite ↗</a></li>
                        )}
                        {result.data.links.map((link) => (
                          <li key={link.label}><a href={link.url} target="_blank" rel="noreferrer noopener" className="font-semibold text-accent hover:underline">{link.label} ↗</a></li>
                        ))}
                        {result.data.links.length === 0 && !result.data.originalUrl && <li className="text-ink-muted">Keine Quellen gemeldet.</li>}
                      </ul>
                    </div>
                  </div>
                </Disclosure>
              </SideCard>
            </aside>
          </div>
        </div>
      )}
    </PublicShell>
  );
}
/**
 * Community-Übersicht (PT-BMD-008): Bewertungen und Diskussion stehen
 * nebeneinander. Das positive/negative Player-Choice-Modell bleibt – ohne
 * Fünf-Sterne-System und ohne erfundene Werte.
 */
function CommunityOverview({
  modId,
  modName,
  commentCount,
  commentsAvailable,
  previews,
}: {
  modId: number;
  modName: string;
  commentCount: number;
  commentsAvailable: boolean;
  previews: { commentid: number; userid: number; created: string | null; excerpt: string }[];
}) {
  return (
    <Card className="p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <section aria-labelledby="community-ratings" className="flex flex-col gap-2">
          <h2 id="community-ratings" className="flex items-center gap-1.5 text-fluid-sm font-semibold">
            <ThumbsUp className="size-4 text-ink-muted" aria-hidden /> Community-Bewertungen
          </h2>
          <p className="text-fluid-2xs text-ink-muted">Noch keine Bewertungen in Bismut.</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-raised" aria-hidden>
            <div className="h-full w-0 bg-accent" />
          </div>
          <div className="flex items-center justify-between text-fluid-2xs text-ink-muted">
            <span>Positiv 0</span>
            <span>Trade-offs 0</span>
          </div>
          {process.env.NODE_ENV !== "production" && (
            <ExperienceShareButton
              modId={modId}
              modName={modName}
              commentCount={commentCount}
              variant="secondary"
              size="sm"
              className="self-start"
              label="Bewertung schreiben"
              icon="pencil"
            />
          )}
        </section>

        <section aria-labelledby="community-discussion" className="flex flex-col gap-2 border-t border-border pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <h2 id="community-discussion" className="flex items-center gap-1.5 text-fluid-sm font-semibold">
            <MessageSquare className="size-4 text-ink-muted" aria-hidden /> Aktuelle Diskussion
          </h2>
          <p className="text-fluid-2xs text-ink-muted">{commentCount.toLocaleString("de-DE")} Kommentare in der ModDB</p>
          {!commentsAvailable ? (
            <p className="text-fluid-2xs leading-relaxed text-ink-muted">
              Kommentare sind momentan nicht abrufbar.
            </p>
          ) : previews.length === 0 ? (
            <p className="text-fluid-2xs leading-relaxed text-ink-muted">
              Noch keine Kommentare vorhanden.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {previews.map((comment) => (
                <li key={comment.commentid} className="rounded border border-border bg-surface-raised/40 px-2.5 py-1.5 text-fluid-2xs">
                  <p className="flex items-center justify-between gap-2 text-ink-muted">
                    <span className="font-semibold text-ink-secondary">
                      {comment.userid > 0 ? `Mitglied #${comment.userid}` : "ModDB-Mitglied"}
                    </span>
                    <span>{comment.created?.slice(0, 10) ?? ""}</span>
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-ink-secondary">{comment.excerpt || "Kommentar ansehen"}</p>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/vintage-mods/${modId}?tab=community#discussion`} className={buttonClass("secondary", "sm", "self-start")}>
            Kommentare ansehen →
          </Link>
        </section>
      </div>
    </Card>
  );
}
