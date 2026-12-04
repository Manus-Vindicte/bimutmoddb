"use client";
/** Folgt: gefolgte Personen mit Entfolgen-Aktion (community.follow). */
import Link from "next/link";
import { useI18n } from "@/i18n/I18nProvider";
import { useDemoState } from "@/services/store";
import { follow } from "@/services/community";
import { FIXTURE_USERS } from "@/fixtures/registry";
import { Avatar } from "@/ui/media";
import { Badge, EmptyState, buttonClass } from "@/ui/primitives";
import { UserRoundMinus } from "lucide-react";

export function FollowingView() {
  const { t } = useI18n();
  const state = useDemoState();

  const rows = state.follows
    .map((id) => FIXTURE_USERS.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => !!u);

  if (rows.length === 0) {
    return (
      <EmptyState
        title="Du folgst niemandem."
        hint="Folge Personen über ihre Profile (Schaltfläche „Folgen“), um hier Änderungen zu sehen (Demo)."
        action={<Link href="/mods" className={buttonClass("secondary", "sm")}>Zum Katalog</Link>}
      />
    );
  }

  return (
    <ul className="space-y-row-md" aria-label="Gefolgte Personen">
      {rows.map((u) => (
        <li key={u.id} className="flex flex-wrap items-center gap-row-md rounded-lg border border-border bg-surface p-pad-sm">
          <Avatar hue={u.avatarHue} name={u.displayName} size={36} />
          <div className="min-w-40 flex-1">
            <Link href={`/u/${u.handle}`} className="font-semibold text-fluid-base hover:text-accent">{u.displayName}</Link>
            <p className="text-fluid-2xs text-ink-muted">@{u.handle} · {t("profile.joined")} {u.joinedAt}</p>
            <p className="mt-0.5 line-clamp-1 text-fluid-xs text-ink-secondary">{u.bio}</p>
          </div>
          <Badge tone={u.kind === "creator" ? "accent" : u.kind === "moderator" ? "trust" : "neutral"}>{u.kind}</Badge>
          <button type="button" onClick={() => follow(u.id)} className={buttonClass("secondary", "sm")}>
            <UserRoundMinus className="size-4" aria-hidden /> {t("unfollow")}
          </button>
        </li>
      ))}
    </ul>
  );
}
