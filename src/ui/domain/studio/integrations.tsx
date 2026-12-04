"use client";
/** Integrationen: Verbinden/Lösen/Sync wiederholen — reaktiv über setIntegration. */
import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import type { IntegrationState } from "@/contracts/studio";
import { setIntegration } from "@/services/studio";
import { useDemoState } from "@/services/store";
import { Badge, Button, Card, SectionHeading, cx } from "@/ui/primitives";
import { IntegrationStateBadge } from "./badges";
import { RefreshCw } from "lucide-react";

const KIND_HINT: Record<IntegrationState["kind"], string> = {
  github: "Release-Tags und Quellverweis für Mods.",
  patronite: "Unterstützenden-Status (Demo-Name, ähnlich Patron).",
  crowdin: "Lokalisierung: Sync der Übersetzungen.",
};

export function IntegrationsView() {
  const { t } = useI18n();
  const integrations = useDemoState().integrations;
  const [error, setError] = useState<string | null>(null);

  const act = (kind: IntegrationState["kind"], action: "connect" | "disconnect" | "retry") => {
    setError(null);
    const res = setIntegration(kind, action);
    if (!res.ok) setError(res.error.message);
  };

  return (
    <div className="space-y-gap-card">
      <SectionHeading
        title={t("studio.integrations")}
        sub="Verknüpfungen zu externen Zielen — in der Demo rein lokal simuliert, keine reale Verbindung."
      />

      <div className="grid gap-gap-card lg:grid-cols-3">
        {integrations.map((i) => (
          <Card key={i.kind} className="flex flex-col p-pad-md">
            <div className="flex flex-wrap items-center gap-row-md">
              <h3 className="text-fluid-base font-semibold">{i.label}</h3>
              <IntegrationStateBadge state={i.state} />
              <Badge tone="neutral">{i.kind}</Badge>
            </div>
            <p className={cx("mt-row-md flex-1 text-fluid-sm", i.state === "error" ? "text-[var(--danger)]" : "text-ink-secondary")}>{i.detail}</p>
            <p className="mt-row-sm text-fluid-2xs text-ink-muted">{KIND_HINT[i.kind]}</p>

            <div className="mt-row-lg flex flex-wrap gap-row-sm">
              {i.state === "not_connected" && (
                <Button size="sm" variant="primary" onClick={() => act(i.kind, "connect")}>{t("studio.integrations.connect")}</Button>
              )}
              {i.state === "error" && (
                <Button size="sm" variant="primary" onClick={() => act(i.kind, "retry")}>
                  <RefreshCw className="size-3.5" aria-hidden /> {t("studio.integrations.retry")}
                </Button>
              )}
              {i.state !== "not_connected" && (
                <Button size="sm" variant="ghost" onClick={() => act(i.kind, "disconnect")}>{t("studio.integrations.disconnect")}</Button>
              )}
              {i.state === "connected" && (
                <Button size="sm" variant="ghost" onClick={() => act(i.kind, "retry")}>
                  <RefreshCw className="size-3.5" aria-hidden /> {t("studio.integrations.retry")}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {error && <p className="text-fluid-sm text-danger" role="alert">{error}</p>}

      <p className="text-fluid-xs text-ink-muted">
        Hinweis: &quot;GitHub&quot; verbunden wirkt sich auf die Publishing-Quittungen aus (Tag angelegt vs. &quot;nicht verbunden&quot;).
        Modrinth ist nicht integriert — sein Teilergebnis bleibt beim Veröffentlichen unbekannt.
      </p>
    </div>
  );
}
