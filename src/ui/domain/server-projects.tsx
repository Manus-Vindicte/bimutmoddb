import Link from "next/link";
import { ArrowUpRight, Layers3 } from "lucide-react";
import { buildMediaProxyPath } from "@/services/media-url";
import { proposeProjects } from "@/services/server-projects";
import type { VintageModSummary } from "@/contracts/vintage-moddb";

export function ServerProjects({ mods }: { mods: VintageModSummary[] }) {
  const groups = proposeProjects(mods);
  if (!groups.length) return null;
  return (
    <section aria-label="Projektvorschläge" className="mb-gap-card">
      <div className="mb-row-md flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="display-title text-fluid-lg font-bold">Projektvorschläge · {groups.length}</h2>
        <a href="#einzelmods" className="text-fluid-xs font-semibold text-accent">Alle {mods.length} Mods ↓</a>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {groups.map(({ slug, name, members }) => {
          const image = members.find(({ mod }) => mod.logoUrl)?.mod.logoUrl;
          const src = image && buildMediaProxyPath(image);
          const authors = new Set(members.map(({ mod }) => mod.author)).size;
          return (
            <li key={slug} className="min-w-0">
              <Link href={"/server-projects/" + slug} prefetch={false}
                className="group flex h-full items-center gap-3 rounded-lg border border-border bg-surface p-pad-sm transition-colors hover:border-accent hover:bg-accent-soft">
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md bg-surface-raised text-accent">
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img alt="" src={src} className="size-12 object-contain" />
                  ) : <Layers3 aria-hidden className="size-5" />}
                </span>
                <span className="min-w-0">
                  <strong className="block break-words text-fluid-sm">{name}</strong>
                  <span className="text-fluid-xs text-ink-secondary">{members.length} Mods · {authors} {authors === 1 ? "Autor" : "Autoren"}</span>
                </span>
                <ArrowUpRight aria-hidden className="ml-auto size-4 shrink-0 text-accent" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
