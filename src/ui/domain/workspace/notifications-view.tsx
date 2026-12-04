"use client";
/** Benachrichtigungen: gelesen/ungelesen, "Alle lesen", Links (Demo-State). */
import Link from "next/link";
import { useI18n } from "@/i18n/I18nProvider";
import { useDemoState } from "@/services/store";
import { markNotificationRead, markAllNotificationsRead } from "@/services/workspace";
import { FIXTURE_USERS } from "@/fixtures/registry";
import type { NotificationKind } from "@/contracts/workspace";
import { Avatar } from "@/ui/media";
import { Badge, Button, Card, EmptyState, SectionHeading } from "@/ui/primitives";
import { CheckCheck, Reply, UserPlus, Tag, ShieldAlert, Info } from "lucide-react";

const KIND_LABEL: Record<NotificationKind, { label: string; tone: "accent" | "info" | "success" | "warning" | "trust" | "neutral" }> = {
  reply: { label: "Antwort", tone: "accent" },
  follow: { label: "Follower", tone: "info" },
  release: { label: "Release", tone: "success" },
  moderation: { label: "Moderation", tone: "warning" },
  system: { label: "System", tone: "neutral" },
};

function KindIcon({ kind }: { kind: NotificationKind }) {
  const cls = "size-4";
  return kind === "reply" ? <Reply className={cls} aria-hidden />
    : kind === "follow" ? <UserPlus className={cls} aria-hidden />
    : kind === "release" ? <Tag className={cls} aria-hidden />
    : kind === "moderation" ? <ShieldAlert className={cls} aria-hidden />
    : <Info className={cls} aria-hidden />;
}

export function NotificationsView() {
  const { t } = useI18n();
  const state = useDemoState();
  const unread = state.notifications.filter((n) => !n.read).length;

  if (state.notifications.length === 0) {
    return <EmptyState title={t("ws.notifications.empty")} hint="Hier erscheinen Antworten, Releases, Follower und Moderations-Hinweise (Demo)." />;
  }

  return (
    <div>
      <SectionHeading
        title={t("ws.notifications")}
        sub="Ungelesen werden hervorgehoben. Nur Simulation — es werden keine echten Zustellungen erzeugt."
        action={
          unread > 0 ? (
            <Button variant="secondary" size="sm" onClick={markAllNotificationsRead}>
              <CheckCheck className="size-4" aria-hidden /> {t("ws.notifications.readAll")}
            </Button>
          ) : undefined
        }
      />

      <p className="mb-row-lg text-fluid-sm text-ink-secondary" aria-live="polite">
        {t("ws.notifications.unread", { n: unread })}
      </p>

      <ul className="space-y-row-md" aria-label="Benachrichtigungen">
        {state.notifications.map((n) => {
          const actor = n.actorId ? FIXTURE_USERS.find((u) => u.id === n.actorId) : undefined;
          const kind = KIND_LABEL[n.kind];
          const title = (
            <span className={n.read ? "text-fluid-sm font-medium" : "text-fluid-sm font-bold"}>{n.title}</span>
          );
          return (
            <li key={n.id}>
              <Card className={n.read ? "p-pad-sm opacity-90" : "p-pad-sm"}>
                <div className="flex flex-wrap items-start gap-row-md">
                  {actor ? (
                    <Avatar hue={actor.avatarHue} name={actor.displayName} size={32} />
                  ) : (
                    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-raised text-ink-secondary">
                      <KindIcon kind={n.kind} />
                    </span>
                  )}
                  <div className="min-w-48 flex-1">
                    <div className="flex flex-wrap items-center gap-row-sm">
                      <Badge tone={kind.tone}>{kind.label}</Badge>
                      {!n.read && <Badge tone="danger">neu</Badge>}
                    </div>
                    <div className="mt-1">
                      {n.href ? (
                        <Link href={n.href} onClick={() => markNotificationRead(n.id)} className="hover:text-accent hover:underline underline-offset-2">
                          {title}
                        </Link>
                      ) : title}
                    </div>
                    <p className="text-fluid-xs text-ink-secondary">{n.body}</p>
                    <p className="mt-0.5 text-fluid-2xs text-ink-muted">
                      {n.createdAt}{actor ? ` · von ${actor.displayName}` : ""}
                    </p>
                  </div>
                  {!n.read && (
                    <Button variant="ghost" size="sm" onClick={() => markNotificationRead(n.id)}>
                      Als gelesen markieren
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
