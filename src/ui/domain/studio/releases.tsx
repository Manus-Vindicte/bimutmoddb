"use client";
/** Releases-Liste: alle Releases mit Zustand, Kanal, Validierungsstand. */
import Link from "next/link";
import { useDemoState } from "@/services/store";
import { Badge, Card, EmptyState, cx } from "@/ui/primitives";
import { ChannelBadge, ReleaseStateBadge } from "./badges";

const STATE_HINT: Record<string, string> = {
  validating: "Validierung läuft (Demo-Zustand).",
  validated: "Validierung bestanden — Publishing möglich.",
  issues: "Validierung unbestanden — Publishing blockiert.",
  published: "Veröffentlicht — Quittungen sichtbar.",
  blocked: "Blockiert (z. B. Budget, Demo).",
};

export function ReleasesList() {
  const state = useDemoState();
  const releases = [...state.releases].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const draftName = (id: string) => state.drafts.find((d) => d.id === id)?.name ?? "—";

  if (releases.length === 0) {
    return <EmptyState title="Keine Releases." hint="Im Draft-Editor „Validieren & Release anlegen“ nutzen." />;
  }

  return (
    <div className="space-y-gap-card">
      <p className="max-w-prose text-fluid-sm text-ink-secondary">
        Zustände: bestanden → veröffentlicht; Fehler oder blockiert bleiben sichtbar. Alle Quittungen sind Demo-Werte.
      </p>
      <ul className="space-y-row-lg">
        {releases.map((r) => (
          <Card as="li" key={r.id} className="p-pad-md">
            <div className="flex flex-wrap items-center gap-row-md">
              <Link href={`/studio/releases/${r.id}`} className="font-mono text-fluid-base font-semibold text-ink hover:text-accent">v{r.version}</Link>
              <ChannelBadge channel={r.channel} />
              <ReleaseStateBadge state={r.state} />
              <span className="text-fluid-2xs text-ink-muted">{r.createdAt} → {r.updatedAt}</span>
              <Link href={`/studio/releases/${r.id}`} className={cx("ml-auto text-fluid-xs text-accent underline-offset-2 hover:underline")}>Details →</Link>
            </div>
            <div className="mt-row-md flex flex-wrap items-center gap-row-md text-fluid-sm">
              <span className="text-ink-secondary">Entwurf: <Link href={`/studio/drafts/${r.draftId}`} className="underline-offset-2 hover:underline">{draftName(r.draftId)}</Link></span>
              {r.validation.issues.length > 0
                ? <Badge tone="warning">{r.validation.issues.length} Befund(e)</Badge>
                : <Badge tone="success">ohne Befunde</Badge>}
              {r.validation.unknown.length > 0 && <Badge tone="info">Teilergebnis unbekannt</Badge>}
              {r.receipts.length > 0 && <Badge tone="neutral">{r.receipts.length} Quittung(en)</Badge>}
            </div>
            <p className="mt-row-sm text-fluid-xs text-ink-muted">{STATE_HINT[r.state]}</p>
          </Card>
        ))}
      </ul>
    </div>
  );
}
