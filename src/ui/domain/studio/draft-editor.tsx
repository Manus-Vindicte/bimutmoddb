"use client";
/** Draft-Editor: Abschnitte togglen, Texte speichern, Validierung → Release. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { bumpVersion, type VersionPart } from "@/services/version";
import { useI18n } from "@/i18n/I18nProvider";
import type { DraftSectionKey, ReleaseRecord } from "@/contracts/studio";
import { toggleSection, updateDraftText, validateDraft } from "@/services/studio";
import { useDemoState } from "@/services/store";
import {
  Badge, Button, Card, Checkbox, EmptyState, Field, Input, ProgressBar, Select, Textarea, cx,
} from "@/ui/primitives";
import {
  ChannelBadge, DraftStateBadge, ImportKindBadge, ReleaseStateBadge, SectionKeyLabel,
} from "./badges";
import { ArrowRight } from "lucide-react";

const SECTION_ORDER: DraftSectionKey[] = ["basics", "description", "media", "releases", "legal"];

export function DraftEditor({ draftId }: { draftId: string }) {
  const { t } = useI18n();
  const [clientReady, setClientReady] = useState(false);
  const state = useDemoState();
  const draft = state.drafts.find((d) => d.id === draftId);

  useEffect(() => setClientReady(true), []);

  const [summary, setSummary] = useState(draft?.summary ?? "");
  const [description, setDescription] = useState(draft?.description ?? "");
  // Lokale Textfelder folgen dem Draft-Wechsel (nicht jedem Store-Update).
  useEffect(() => {
    setSummary(draft?.summary ?? "");
    setDescription(draft?.description ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftId]);

  const [version, setVersion] = useState("");
  const [channel, setChannel] = useState<"stable" | "beta" | "alpha">("stable");
  const [validateError, setValidateError] = useState<string | null>(null);
  const [created, setCreated] = useState<ReleaseRecord | null>(null);

  if (!clientReady) {
    return <p className="py-pad-lg text-fluid-sm text-ink-secondary" role="status">Entwurf wird geladen…</p>;
  }

  if (!draft) {
    return (
      <EmptyState
        title="Entwurf nicht gefunden."
        hint="Die ID existiert nicht im Demo-Zustand (möglicherweise zurückgesetzt)."
        action={<Link href="/studio/drafts" className="text-fluid-sm text-accent underline-offset-2 hover:underline">{t("common.back")} — {t("studio.drafts")}</Link>}
      />
    );
  }

  const draftReleases = state.releases.filter((r) => r.draftId === draft.id);

  const onValidate = () => {
    setValidateError(null);
    setCreated(null);
    const res = validateDraft(draft.id, version, channel);
    if (!res.ok) { setValidateError(res.error.message); return; }
    setCreated(res.data);
  };

  return (
    <div className="space-y-gap-card">
      {/* Kopf */}
      <Card className="p-pad-md">
        <div className="flex flex-wrap items-center gap-row-md">
          <h2 className="text-fluid-lg font-semibold">{draft.name}</h2>
          <DraftStateBadge state={draft.state} />
          <ImportKindBadge importKind={draft.importKind} />
          <Badge tone="neutral">{draft.kind === "mod" ? "Mod" : "Modpack"}</Badge>
          <Link href="/studio/drafts" className="ml-auto text-fluid-xs text-accent underline-offset-2 hover:underline">{t("common.back")}</Link>
        </div>
        <div className="mt-row-md flex items-center gap-row-md">
          <span className="shrink-0 text-fluid-2xs uppercase tracking-wide text-ink-muted">{t("studio.draft.completion")}</span>
          <div className="flex-1"><ProgressBar value={draft.completion} label={`${t("studio.draft.completion")}: ${draft.name}`} /></div>
          <span className="text-fluid-xs font-medium text-ink-secondary">{draft.completion}%</span>
        </div>
      </Card>

      {draft.packageAsset && (
        <Card className="p-pad-md">
          <h3 className="mb-row-sm text-fluid-base font-semibold">Eingereichtes Modpaket</h3>
          <p className="break-all text-fluid-sm font-medium">{draft.packageAsset.filename}</p>
          <dl className="mt-row-md grid gap-row-md text-fluid-xs sm:grid-cols-2">
            <div><dt className="text-ink-muted">Größe</dt><dd>{(draft.packageAsset.size / (1024 * 1024)).toFixed(1)} MB</dd></div>
            <div><dt className="text-ink-muted">Prüfsumme SHA‑256</dt><dd className="break-all font-mono">{draft.packageAsset.sha256}</dd></div>
            <div><dt className="text-ink-muted">Ablage</dt><dd>Nur lokal in diesem Browser</dd></div>
          </dl>
          <p className="mt-row-md text-fluid-xs text-ink-secondary">Der Paketinhalt wurde nicht an einen Server übertragen und ist nicht öffentlich gelistet.</p>
        </Card>
      )}

      {/* Abschnitte */}
      <Card className="p-pad-md">
        <h3 className="mb-row-lg text-fluid-base font-semibold">Abschnitte</h3>
        <ul className="space-y-row-md">
          {SECTION_ORDER.map((key) => {
            const sec = draft.sections.find((s) => s.key === key)!;
            return (
              <li key={key} className="rounded-md border border-border bg-surface-raised px-pad-sm py-row-md">
                <div className="flex flex-wrap items-center gap-row-md">
                  <Checkbox
                    label={<span className="font-medium"><SectionKeyLabel sectionKey={key} /></span>}
                    checked={sec.done}
                    onChange={(v) => toggleSection(draft.id, key, v)}
                  />
                  {sec.done ? <Badge tone="success">erledigt</Badge> : <Badge tone="warning">offen</Badge>}
                  <span className="ml-auto text-fluid-2xs text-ink-muted">Abschnitt {key}</span>
                </div>
                {sec.missing.length > 0 && (
                  <div className="mt-row-sm flex flex-wrap gap-row-sm">
                    {sec.missing.map((m) => (
                      <Badge key={m} tone={sec.done ? "neutral" : "warning"}>{t("studio.draft.missing")}: {m}</Badge>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Texte */}
      <Card className="p-pad-md">
        <h3 className="mb-row-lg text-fluid-base font-semibold">Texte</h3>
        <div className="space-y-row-lg">
          <Field label="Kurzfassung" hint="Beim Verlassen des Feldes gespeichert (Demo).">
            <Textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              onBlur={() => updateDraftText(draft.id, { summary })}
              aria-label="Kurzfassung"
            />
          </Field>
          <Field label="Beschreibung" hint="Beim Verlassen des Feldes gespeichert (Demo).">
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={() => updateDraftText(draft.id, { description })}
              className="min-h-40"
              aria-label="Beschreibung"
            />
          </Field>
        </div>
      </Card>

      {/* Validieren & Release anlegen */}
      <Card className="p-pad-md">
        <h3 className="mb-row-sm text-fluid-base font-semibold">Validieren &amp; Release anlegen</h3>
        <p className="mb-row-lg max-w-prose text-fluid-sm text-ink-secondary">
          Die Prüfung ist deterministisch aus dem Demo-Zustand: Medien fehlen → Fehler; Lizenz unbestätigt → Fehler;
          Beschreibung unvollständig → Warnung; bei normalisiertem Import ist die Signaturprüfung ein unbekanntes Teilergebnis.
        </p>
        <div className="flex flex-wrap items-end gap-row-md">
          <Field label={t("studio.release.version")} required>
            <Input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="z. B. 1.7.0" className="w-40" />
          </Field>
          <div className="flex items-end gap-1" aria-label="Version erhöhen">
            {(["patch", "minor", "major"] as VersionPart[]).map((part) => (
              <Button
                key={part}
                variant="quiet"
                size="sm"
                onClick={() => {
                  const result = bumpVersion(version, part);
                  if (!result.ok) { setValidateError(result.error.message); return; }
                  setValidateError(null);
                  setVersion(result.data);
                }}
                title={`Version erhöhen (${part})`}
              >
                +{part}
              </Button>
            ))}
          </div>
          <Field label={t("studio.release.channel")} required>
            <Select value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)} className="w-32">
              <option value="stable">stable</option>
              <option value="beta">beta</option>
              <option value="alpha">alpha</option>
            </Select>
          </Field>
          <Button variant="primary" onClick={onValidate}>{t("studio.release.validate")} …</Button>
        </div>
        {validateError && <p className="mt-row-md text-fluid-sm text-danger" role="alert">{validateError}</p>}
        {created && (
          <div className="mt-row-lg rounded-md border border-border bg-surface-raised p-pad-sm">
            <div className="flex flex-wrap items-center gap-row-md text-fluid-sm">
              <span className="font-medium">Release angelegt:</span>
              <span className="font-mono">v{created.version}</span>
              <ChannelBadge channel={created.channel} />
              <ReleaseStateBadge state={created.state} />
            </div>
            {created.validation.issues.length > 0 && (
              <ul className="mt-row-sm list-inside list-disc text-fluid-xs text-ink-secondary">
                {created.validation.issues.map((i) => (
                  <li key={i.code}>{i.code} ({i.severity}) — {i.message}</li>
                ))}
              </ul>
            )}
            <Link
              href={`/studio/releases/${created.id}`}
              className={cx("mt-row-md inline-flex items-center gap-1 text-fluid-sm text-accent underline-offset-2 hover:underline")}
            >
              Release-Detail öffnen <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        )}
      </Card>

      {/* Bereits angelegte Releases */}
      <Card className="p-pad-md">
        <h3 className="mb-row-lg text-fluid-base font-semibold">{t("studio.releases")} ({draftReleases.length})</h3>
        {draftReleases.length === 0 ? (
          <p className="text-fluid-sm text-ink-secondary">Noch keine Releases für diesen Entwurf.</p>
        ) : (
          <ul className="space-y-row-sm">
            {draftReleases.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-row-md text-fluid-sm">
                <Link href={`/studio/releases/${r.id}`} className="font-mono text-ink hover:text-accent">v{r.version}</Link>
                <ChannelBadge channel={r.channel} />
                <ReleaseStateBadge state={r.state} />
                <span className="ml-auto text-fluid-2xs text-ink-muted">{r.updatedAt}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
