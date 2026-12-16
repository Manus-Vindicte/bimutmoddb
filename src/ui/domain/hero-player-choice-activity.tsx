"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MessageSquareText } from "lucide-react";
import type { Locale } from "@/contracts/common";
import { translate } from "@/i18n/dictionary";
import type { HeroPlayerChoiceActivityItem } from "@/services/home-discovery";
import { relativeReleased } from "@/ui/domain/live-mod-card";

const EXPERIENCE_STORE_KEY = "bismut-moddb-demo/experience-entries-v1";

interface StoredExperienceEntry {
  modId?: number;
  modName?: string;
  aspect?: string;
  sentiment?: "positive" | "tradeoff";
  text?: string;
  createdAt?: string;
}

export function HeroPlayerChoiceActivity({
  items,
  locale,
}: {
  items: HeroPlayerChoiceActivityItem[];
  locale: Locale;
}) {
  const [entries, setEntries] = useState<HeroPlayerChoiceActivityItem[]>(items);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(EXPERIENCE_STORE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) return;

      const ownEntries: HeroPlayerChoiceActivityItem[] = parsed
        .slice(-3)
        .reverse()
        .filter((entry): entry is Required<Pick<StoredExperienceEntry, "modId" | "modName">> & StoredExperienceEntry =>
          typeof entry?.modId === "number" && typeof entry?.modName === "string",
        )
        .map((entry) => ({
          modId: entry.modId,
          modName: entry.modName,
          author: translate(locale, "home.activityOwnTag"),
          href: `/vintage-mods/${entry.modId}?tab=community`,
          badge: entry.aspect ? `${translate(locale, "home.activityOwnTag")} · ${entry.aspect}` : translate(locale, "home.activityOwnTag"),
          detail: entry.text?.trim() || entry.modName,
          lastReleased: entry.createdAt ?? null,
        }));

      if (ownEntries.length === 0) return;
      const seen = new Set(ownEntries.map((item) => item.modId));
      const merged = [...ownEntries, ...items.filter((item) => !seen.has(item.modId))].slice(0, 3);
      setEntries(merged);
    } catch {
      /* Demo bleibt bei serverseitigem Feed ohne lokalen Speicher. */
    }
  }, [items, locale]);

  return (
    <aside
      aria-label={translate(locale, "home.activityTitle")}
      className="hero-activity-panel w-full min-w-0 rounded-xl border p-pad-sm lg:justify-self-end"
    >
      <div className="hero-activity-head flex items-center justify-between gap-row-md border-b pb-row-sm">
        <h2 className="inline-flex min-w-0 items-center gap-row-sm truncate text-fluid-2xs font-semibold uppercase tracking-[0.09em]">
          <MessageSquareText className="size-3.5 shrink-0 text-accent" aria-hidden />
          <span className="truncate">{translate(locale, "home.activityTitle")}</span>
        </h2>
        <Link
          href="/player-choice"
          className="inline-flex shrink-0 items-center gap-row-xs text-fluid-2xs font-semibold text-accent hover:underline"
        >
          {translate(locale, "home.activityOpen")}
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      {entries.length === 0 ? (
        <div className="mt-row-md flex flex-col gap-row-sm">
          <p className="text-fluid-xs opacity-85">{translate(locale, "home.activityEmpty")}</p>
          <Link href="/mods" className="inline-flex items-center gap-row-xs text-fluid-xs font-semibold text-accent hover:underline">
            {translate(locale, "home.activityShareCta")} <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      ) : (
        <ul className="mt-row-sm space-y-row-xs">
          {entries.slice(0, 3).map((entry) => (
            <li key={`${entry.modId}-${entry.badge}`} className="hero-activity-item min-w-0">
              <Link
                href={entry.href}
                className="hero-activity-link group flex items-center justify-between gap-row-md rounded-lg px-2.5 py-row-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-fluid-xs font-semibold leading-snug group-hover:text-accent">
                    {entry.modName}
                  </p>
                  <p className="truncate text-fluid-2xs opacity-80">
                    {entry.detail}
                    {entry.lastReleased ? (
                      <span suppressHydrationWarning> · {relativeReleased(entry.lastReleased, new Date(), locale)}</span>
                    ) : null}
                  </p>
                </div>
                <span className="hero-activity-pill shrink-0 rounded-full px-2.5 py-row-xs text-fluid-2xs font-medium">
                  {entry.badge}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
