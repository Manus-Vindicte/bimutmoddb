"use client";
/** Admin: Quellen-Verwaltung — Trust-Badges, Wechsel, lastCheckedAt. */
import { useState } from "react";
import type { SourceRecord } from "@/contracts/admin";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { useDemoState } from "@/services/store";
import { setSourceTrust } from "@/services/admin";
import { Card, EmptyState } from "@/ui/primitives";
import { ActionError, RoleHint, TrustBadge } from "@/ui/domain/admin";

const KIND_LABEL: Record<SourceRecord["kind"], string> = {
  github: "GitHub", website: "Webseite", forum: "Forum", mirror: "Spiegelserver",
};
const ALL_TRUSTS: SourceRecord["trust"][] = ["verified", "unverified", "quarantined"];

export default function AdminSourcesPage() {
  const { t } = useI18n();
  const state = useDemoState();
  const [error, setError] = useState<string | null>(null);

  const act = (sourceId: string, trust: SourceRecord["trust"]) => {
    const res = setSourceTrust(sourceId, trust);
    setError(res.ok ? null : res.error.message);
  };

  return (
    <SectionShell area="admin" title={t("admin.sources")}>
      <div className="space-y-gap-card">
        <RoleHint />
        <ActionError error={error} onDismiss={() => setError(null)} />

        {state.sources.length === 0 ? (
          <EmptyState title="Keine Quellen vorhanden." />
        ) : (
          <ul className="space-y-row-md">
            {state.sources.map((s) => (
              <Card as="li" key={s.id} className="p-pad-sm">
                <div className="flex flex-wrap items-center gap-2 text-fluid-2xs text-ink-muted">
                  <span className="font-mono">{s.id}</span>
                  <BadgeKind kind={s.kind} />
                  <TrustBadge trust={s.trust} />
                  <span className="ml-auto">zuletzt geprüft: {s.lastCheckedAt}</span>
                </div>
                <p className="mt-row-sm text-fluid-sm font-semibold">{s.label}</p>
                <p className="text-fluid-2xs text-ink-muted">
                  <a href={s.url} rel="noreferrer noopener" className="underline underline-offset-2 hover:no-underline">{s.url}</a>
                </p>
                <div className="mt-row-md flex flex-wrap items-center gap-2" role="group" aria-label={`${t("admin.source.trust")}: ${s.label}`}>
                  {ALL_TRUSTS.filter((x) => x !== s.trust).map((x) => (
                    <button
                      key={x}
                      type="button"
                      onClick={() => act(s.id, x)}
                      className="inline-flex items-center rounded-md border border-border-strong bg-surface px-2.5 py-1 text-fluid-xs font-medium text-ink hover:bg-surface-raised"
                      title={`${t("admin.source.trust")} wechseln`}
                    >
                      → {t(x === "verified" ? "admin.source.verified" : x === "unverified" ? "admin.source.unverified" : "admin.source.quarantined")}
                    </button>
                  ))}
                </div>
              </Card>
            ))}
          </ul>
        )}
      </div>
    </SectionShell>
  );
}

function BadgeKind({ kind }: { kind: SourceRecord["kind"] }) {
  return <span className="rounded-full border border-border bg-surface-raised px-2 py-0.5 font-semibold">{KIND_LABEL[kind]}</span>;
}
