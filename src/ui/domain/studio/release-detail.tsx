"use client";
/**
 * Release-Detail: Validierungsreport, Publishing mit Ziel-Checkboxen,
 * Quittungsliste (inkl. unbekannter Teilergebnisse) und HTML-Export-Vorschau.
 */
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import type { PublishTarget } from "@/contracts/studio";
import { exportHtmlPreview, publishRelease } from "@/services/studio";
import { useDemoState } from "@/services/store";
import { Badge, Button, Card, Checkbox, EmptyState, cx } from "@/ui/primitives";
import { ChannelBadge, ReceiptStateBadge, ReleaseStateBadge, SeverityBadge } from "./badges";
import { UpstreamReleaseCheck } from "./upstream-release-check";

const TARGET_LABEL: Record<PublishTarget, string> = {
  "bismut-moddb": "Bismut ModDB (primär)",
  github: "GitHub (Release-Tag)",
  modrinth: "Modrinth (Spiegel)",
};

const ALL_TARGETS: PublishTarget[] = ["bismut-moddb", "github", "modrinth"];

export function ReleaseDetailView({ releaseId }: { releaseId: string }) {
  const { t } = useI18n();
  const state = useDemoState();
  const release = state.releases.find((r) => r.id === releaseId);
  const draft = state.drafts.find((d) => d.id === release?.draftId);

  const [targets, setTargets] = useState<PublishTarget[]>(["bismut-moddb"]);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportHtml, setExportHtml] = useState<string | null>(null);

  if (!release || !draft) {
    return (
      <EmptyState
        title="Release nicht gefunden."
        hint="Die ID existiert nicht im Demo-Zustand (möglicherweise zurückgesetzt)."
        action={<Link href="/studio/releases" className="text-fluid-sm text-accent underline-offset-2 hover:underline">{t("common.back")} — {t("studio.releases")}</Link>}
      />
    );
  }

  const v = release.validation;
  const publishBlocked = release.state === "issues";
  const alreadyPublished = release.state === "published";

  const toggleTarget = (t2: PublishTarget) =>
    setTargets((prev) => (prev.includes(t2) ? prev.filter((x) => x !== t2) : [...prev, t2]));

  const onPublish = () => {
    setPublishError(null);
    const res = publishRelease(release.id, targets);
    if (!res.ok) setPublishError(res.error.message);
  };

  const onExport = () => {
    setExportError(null);
    const res = exportHtmlPreview(release.id);
    if (!res.ok) { setExportError(res.error.message); setExportHtml(null); return; }
    setExportHtml(res.data);
  };

  return (
    <div className="space-y-gap-card">
      {/* Kopf */}
      <Card className="p-pad-md">
        <div className="flex flex-wrap items-center gap-row-md">
          <h2 className="font-mono text-fluid-lg font-semibold">v{release.version}</h2>
          <ChannelBadge channel={release.channel} />
          <ReleaseStateBadge state={release.state} />
          <Link href={`/studio/drafts/${draft.id}`} className="ml-auto text-fluid-xs text-accent underline-offset-2 hover:underline">
            Entwurf: {draft.name}
          </Link>
        </div>
        <p className="mt-row-sm text-fluid-2xs text-ink-muted">
          angelegt {release.createdAt} · aktualisiert {release.updatedAt} · Konzept-Demo, alle Werte illustrativ
        </p>
      </Card>

      {/* Offizieller Upstream-Status (PT-BMD-011) */}
      <Card className="p-pad-md">
        <h3 className="mb-row-md text-fluid-base font-semibold">Offizieller Upstream-Status</h3>
        <p className="mb-row-md text-fluid-2xs leading-relaxed text-ink-muted">
          Der Abgleich liest nur die öffentliche ModDB. „Offiziell bestätigt“ gilt ausschließlich bei spiegelgleichem
          Mod-ID/Versions-Paar; veröffentlicht wird manuell über das offizielle Formular (Opt-in des Owners).
        </p>
        <UpstreamReleaseCheck defaultVersion={release.version} />
      </Card>

      {/* Validierungsreport */}
      <Card className="p-pad-md">
        <h3 className="mb-row-lg text-fluid-base font-semibold">Validierungsreport</h3>

        {v.issues.length === 0 ? (
          <p className="text-fluid-sm text-success">Keine Befunde — Validierung bestanden.</p>
        ) : (
          <ul className="space-y-row-md">
            {v.issues.map((i) => (
              <li key={i.code} className="rounded-md border border-border bg-surface-raised px-pad-sm py-row-md">
                <div className="flex flex-wrap items-center gap-row-md text-fluid-sm">
                  <SeverityBadge severity={i.severity} />
                  <span className="font-mono text-xs font-semibold">{i.code}</span>
                  <Badge tone="neutral">Teil: {i.part}</Badge>
                </div>
                <p className="mt-row-sm text-fluid-sm text-ink-secondary">{i.message}</p>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-row-lg flex flex-wrap gap-row-md">
          <span className="text-fluid-2xs uppercase tracking-wide text-ink-muted">Teilergebnisse:</span>
          {v.partsOk.map((p) => <Badge key={p} tone="success">{p} ok</Badge>)}
          {v.partsFailed.map((p) => <Badge key={p} tone="danger">{p} fehlgeschlagen</Badge>)}
          {v.unknown.map((p) => (
            <Badge key={p} tone="info" title="Ergebnis lag nicht vor — wird sichtbar gehalten (Demo).">
              {p}: {t("studio.release.unknown")}
            </Badge>
          ))}
          {v.partsOk.length + v.partsFailed.length + v.unknown.length === 0 && (
            <span className="text-fluid-xs text-ink-muted">keine Teilangaben</span>
          )}
        </div>
      </Card>

      {/* Publishing */}
      <Card className="p-pad-md">
        <h3 className="mb-row-lg text-fluid-base font-semibold">Veröffentlichen</h3>
        <div className="flex flex-wrap gap-row-lg">
          {ALL_TARGETS.map((t2) => (
            <Checkbox key={t2} label={TARGET_LABEL[t2]} checked={targets.includes(t2)} onChange={() => toggleTarget(t2)} />
          ))}
        </div>
        <div className="mt-row-lg flex flex-wrap items-center gap-row-md">
          <Button variant="primary" onClick={onPublish} disabled={publishBlocked || alreadyPublished || targets.length === 0}>
            {t("studio.release.publish")}
          </Button>
          {publishBlocked && (
            <span className="text-fluid-sm text-danger">Validierung unbestanden — Publishing blockiert (Demo).</span>
          )}
          {alreadyPublished && (
            <span className="text-fluid-sm text-success">Bereits veröffentlicht — Quittungen siehe unten.</span>
          )}
          {!publishBlocked && !alreadyPublished && (
            <span className="text-fluid-xs text-ink-muted">
              Simuliert: ModDB ok, GitHub nur bei Verbindung, Modrinth antwortet nicht — Teilergebnis bleibt unbekannt.
            </span>
          )}
        </div>
        {publishError && <p className="mt-row-md text-fluid-sm text-danger" role="alert">{publishError}</p>}
      </Card>

      {/* Quittungen */}
      <Card className="p-pad-md">
        <h3 className="mb-row-lg text-fluid-base font-semibold">{t("studio.release.receipts")} ({release.receipts.length})</h3>
        {release.receipts.length === 0 ? (
          <p className="text-fluid-sm text-ink-secondary">Noch keine Quittungen — noch nicht veröffentlicht.</p>
        ) : (
          <ul className="space-y-row-md">
            {release.receipts.map((r, i) => (
              <li key={`${r.target}-${i}`} className="rounded-md border border-border bg-surface-raised px-pad-sm py-row-md">
                <div className="flex flex-wrap items-center gap-row-md text-fluid-sm">
                  <span className="font-medium">{r.target}</span>
                  <ReceiptStateBadge state={r.state} />
                  {r.illustrative && <Badge tone="neutral">Demo-Quittung</Badge>}
                  <span className="ml-auto font-mono text-fluid-2xs text-ink-muted">{r.at}</span>
                </div>
                <p className={cx("mt-row-sm text-fluid-sm", r.state === "unknown" ? "text-[var(--info)]" : "text-ink-secondary")}>
                  {r.detail}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* HTML-Export */}
      <Card className="p-pad-md">
        <div className="flex flex-wrap items-center justify-between gap-row-md">
          <h3 className="text-fluid-base font-semibold">{t("studio.release.export")}</h3>
          <Button variant="secondary" size="sm" onClick={onExport}>Vorschau erzeugen</Button>
        </div>
        <p className="mt-row-sm max-w-prose text-fluid-xs text-ink-muted">
          Konzeptueller Export als Textvorschau — es wird keine Datei erzeugt und nichts hochgeladen.
        </p>
        {exportError && <p className="mt-row-md text-fluid-sm text-danger" role="alert">{exportError}</p>}
        {exportHtml !== null && (
          <pre className="mt-row-md overflow-x-auto rounded-md border border-border bg-surface-raised p-pad-sm font-mono text-fluid-xs text-ink-secondary">
            {exportHtml}
          </pre>
        )}
      </Card>
    </div>
  );
}
