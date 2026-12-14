"use client";
/**
 * Upstream-Abgleich im Release-Detail (PT-BMD-011).
 *
 * Zeigt die drei getrennten Zustände Entwurf / eingereicht-ausstehend /
 * offiziell bestätigt. Der Abgleich liest nur den öffentlichen Upstream;
 * veröffentlicht wird ausschließlich manuell über das offizielle ModDB-Formular.
 */
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  RELEASE_CONFIRMATION_LABELS,
  type ReleaseConfirmationState,
  type UpstreamReleaseCheck as UpstreamCheck,
} from "@/contracts/upstream-release";
import { Badge, Button, Field, Input } from "@/ui/primitives";

const TONE: Record<ReleaseConfirmationState, "neutral" | "warning" | "success"> = {
  draft: "neutral",
  submitted_pending: "warning",
  published_verified: "success",
};

export function UpstreamReleaseCheck({ defaultVersion, defaultModId = "" }: { defaultVersion: string; defaultModId?: string }) {
  const [modId, setModId] = useState(defaultModId);
  const [version, setVersion] = useState(defaultVersion);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [check, setCheck] = useState<UpstreamCheck | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    setCheck(null);
    const query = `modId=${encodeURIComponent(modId.trim())}&version=${encodeURIComponent(version.trim())}${submitted ? "&submitted=1" : ""}`;
    const response = await fetch(`/api/studio/release-status?${query}`);
    setBusy(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? `Status ${response.status}`);
      return;
    }
    const body = (await response.json()) as { check: UpstreamCheck };
    setCheck(body.check);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)]">
        <Field label="ModDB-ID" required>
          <Input value={modId} onChange={(event) => setModId(event.target.value)} inputMode="numeric" placeholder="z. B. 13423" />
        </Field>
        <Field label="Version" required>
          <Input value={version} onChange={(event) => setVersion(event.target.value)} placeholder="z. B. 1.2.0" />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-fluid-2xs text-ink-secondary">
        <input
          type="checkbox"
          checked={submitted}
          onChange={(event) => setSubmitted(event.target.checked)}
          className="size-3.5 accent-[var(--accent)]"
        />
        Als beim offiziellen Formular eingereicht markiert
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={run} disabled={busy || !modId.trim() || !version.trim()}>
          {busy ? "Prüft …" : "Offiziellen Status prüfen"}
        </Button>
        {modId.trim() && (
          <a
            href={`https://mods.vintagestory.at/mod/${encodeURIComponent(modId.trim())}`}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 text-fluid-2xs font-semibold text-accent hover:underline"
          >
            Offizielle ModDB-Seite <ExternalLink className="size-3" aria-hidden />
          </a>
        )}
      </div>

      {error && <p role="alert" className="text-fluid-2xs text-[var(--danger)]">{error}</p>}

      {check && (
        <div className="rounded-md border border-border bg-surface-raised/40 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={TONE[check.state]}>{RELEASE_CONFIRMATION_LABELS[check.state]}</Badge>
            <span className="text-fluid-2xs text-ink-muted">geprüft {check.checkedAt.slice(0, 19).replace("T", " ")} UTC</span>
          </div>
          <p className="mt-1.5 text-fluid-xs text-ink-secondary">{check.detail}</p>
          <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-fluid-2xs text-ink-muted">
            <div className="flex gap-1"><dt>Mod-ID</dt><dd className="font-semibold text-ink-secondary">{check.modId}</dd></div>
            <div className="flex gap-1"><dt>Version</dt><dd className="font-semibold text-ink-secondary">{check.version}</dd></div>
            <div className="flex gap-1"><dt>Release-ID</dt><dd className="font-semibold text-ink-secondary">{check.releaseId ?? "–"}</dd></div>
          </dl>
          <a href={check.sourceUrl} target="_blank" rel="noreferrer noopener" className="mt-2 inline-block break-all text-fluid-2xs font-semibold text-accent hover:underline">
            Nachweisquelle: {check.sourceUrl} ↗
          </a>
        </div>
      )}
    </div>
  );
}
