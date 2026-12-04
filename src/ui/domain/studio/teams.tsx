"use client";
/**
 * Teams: Team-Mitglieder mit Rollen, Grants (Projekt → Rolle).
 * Einladen ist lokale Simulation (kein Store-Zustand, keine Wirkung).
 */
import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { FIXTURE_STUDIO_TEAM } from "@/fixtures/registry";
import { listProjectsByIds } from "@/services/catalog";
import { Avatar } from "@/ui/media";
import { Badge, Button, Card, cx } from "@/ui/primitives";
import { SectionHeading } from "@/ui/primitives";
import { RoleBadge, userHue, userName } from "./badges";
import { UserPlus } from "lucide-react";

const GRANT_ROLE_TONE = { owner: "trust", maintainer: "accent", contributor: "info" } as const;

export function TeamsView() {
  const { t } = useI18n();
  const team = FIXTURE_STUDIO_TEAM;
  // Lokale Simulation: eingeladene Mitglieder leben nur in dieser Komponente.
  const [invited, setInvited] = useState<string[]>([]);

  const projectName = (id: string) => listProjectsByIds([id])[0]?.name ?? id;

  return (
    <div className="space-y-gap-card">
      <SectionHeading
        title={`${t("studio.teams")}: ${team.name}`}
        sub="Rollen und Grants des Demo-Kollektivs. Einladen ist Simulation ohne Wirkung (kein Store-Zustand)."
      />

      <Card className="p-pad-md">
        <h3 className="mb-row-lg text-fluid-base font-semibold">Mitglieder ({team.members.length + invited.length})</h3>
        <ul className="space-y-row-md">
          {team.members.map((m) => (
            <li key={m.userId} className="flex flex-wrap items-center gap-row-md rounded-md border border-border bg-surface-raised px-pad-sm py-row-md">
              <Avatar hue={userHue(m.userId)} name={userName(m.userId)} size={28} />
              <span className="text-fluid-sm font-medium">{userName(m.userId)}</span>
              <span className="font-mono text-fluid-2xs text-ink-muted">{m.userId}</span>
              <span className="ml-auto"><RoleBadge role={m.role} /></span>
            </li>
          ))}
          {invited.map((name) => (
            <li key={name} className="flex flex-wrap items-center gap-row-md rounded-md border border-dashed border-border-strong px-pad-sm py-row-md">
              <Avatar hue={(name.length * 37) % 360} name={name} size={28} />
              <span className="text-fluid-sm font-medium">{name}</span>
              <Badge tone="neutral">Eingeladen · lokal simuliert</Badge>
              <Button
                size="sm" variant="quiet"
                className={cx("ml-auto")}
                onClick={() => setInvited((prev) => prev.filter((x) => x !== name))}
              >
                {t("studio.team.remove")}
              </Button>
            </li>
          ))}
        </ul>
        <div className="mt-row-lg flex flex-wrap items-center gap-row-md">
          <Button
            variant="secondary" size="sm"
            onClick={() => setInvited((prev) => prev.includes("Werkmeister Jonas") ? prev : [...prev, "Werkmeister Jonas"])}
          >
            <UserPlus className="size-4" aria-hidden /> {t("studio.team.invite")}
          </Button>
          <span className="text-fluid-xs text-ink-muted">Simulation ohne Wirkung — Zustand bleibt lokal, nichts wird gespeichert.</span>
        </div>
      </Card>

      <Card className="p-pad-md">
        <h3 className="mb-row-lg text-fluid-base font-semibold">Grants (Projekt → Rolle)</h3>
        <ul className="space-y-row-sm">
          {team.grants.map((g) => (
            <li key={g.projectId} className="flex flex-wrap items-center gap-row-md text-fluid-sm">
              <span className="font-medium">{projectName(g.projectId)}</span>
              <span className="font-mono text-fluid-2xs text-ink-muted">{g.projectId}</span>
              <span className="ml-auto"><Badge tone={GRANT_ROLE_TONE[g.role as keyof typeof GRANT_ROLE_TONE] ?? "neutral"}>{g.role}</Badge></span>
            </li>
          ))}
        </ul>
        <p className="mt-row-lg text-fluid-xs text-ink-muted">
          Grants steuern, welche Aktionen am Projekt möglich sind (z. B. Creator-Antworten im Feedback).
        </p>
      </Card>
    </div>
  );
}
