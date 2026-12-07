/**
 * Home-Sektionen "Top Mods" und "Top Autoren" (D-039).
 *
 * Top Mods kommt live aus der ModDB-Liste (Sortierung Downloads). Top Autoren
 * liest den gescrapten Co-Autor-Snapshot: die offizielle API nennt nur den
 * Asset-Owner, Co-Autoren stehen nur auf den Mod-Seiten.
 */
import Link from "next/link";
import { Download } from "lucide-react";
import { listVintageMods } from "@/services/vintage-moddb";
import { creatorSnapshotInfo, topCreators } from "@/services/top-creators";
import { Card, SectionHeading, cx } from "@/ui/primitives";

const ROW = "relative flex items-center gap-3 px-pad-md py-2.5 transition-colors hover:bg-surface-raised/60 focus-within:bg-surface-raised/60";
const RANK = "w-7 shrink-0 text-right font-mono text-fluid-xs tabular-nums text-ink-muted";

/** Kompakte Zahl fuer enge Zeilen: 3.276.680 -> "3,3 Mio.". */
const compact = new Intl.NumberFormat("de-DE", { notation: "compact", maximumFractionDigits: 1 });

export async function HomeTops() {
  const result = await listVintageMods("downloads");
  const mods = result.ok ? result.data.slice(0, 8) : [];
  const creators = topCreators(8);
  const info = creatorSnapshotInfo();
  const stand = info.generatedAt.slice(0, 10);

  return (
    <div className="my-gap-page grid gap-gap-page xl:grid-cols-2">
      <section aria-labelledby="home-top-mods-heading">
        <SectionHeading
          eyebrow="Live aus der Vintage ModDB"
          title="Top Mods"
          sub="Die meisten Downloads über alle Vintage-Story-Mods hinweg."
          action={<Link href="/mods?sort=downloads" className="text-fluid-xs font-semibold text-accent hover:underline">Alle nach Downloads →</Link>}
        />
        <span id="home-top-mods-heading" className="sr-only">Top Mods</span>
        {mods.length === 0 ? (
          <Card className="p-pad-md"><p className="text-fluid-sm text-ink-muted">Die ModDB ist gerade nicht erreichbar.</p></Card>
        ) : (
          <Card className="divide-y divide-border p-0">
            <ol className="list-none">
              {mods.map((mod, index) => (
                <li key={mod.id} className={ROW}>
                  <span aria-hidden className={cx(RANK, index < 3 && "font-semibold text-ink-secondary")}>{index + 1}</span>
                  <Link href={`/vintage-mods/${mod.id}`} className="min-w-0 flex-1 truncate text-fluid-sm font-semibold after:absolute after:inset-0 after:content-[''] hover:text-accent">{mod.name}</Link>
                  <span className="hidden max-w-[8rem] truncate text-fluid-2xs text-ink-muted sm:block">{mod.author}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-fluid-2xs tabular-nums text-ink-muted">
                    <Download className="size-3.5" aria-hidden />{mod.downloads.toLocaleString("de-DE")}
                  </span>
                  {mod.originalUrl && (
                    <a href={mod.originalUrl} target="_blank" rel="noreferrer" title="Original bei ModDB" className="relative z-10 shrink-0 text-fluid-2xs text-ink-muted hover:text-accent">↗</a>
                  )}
                </li>
              ))}
            </ol>
          </Card>
        )}
      </section>

      <section aria-labelledby="home-top-creators-heading">
        <SectionHeading
          eyebrow="Co-Autoren von den ModDB-Seiten"
          title="Top Autoren"
          sub="Gutschrift über alle genannten Autoren, nicht nur den Asset-Owner."
        />
        <span id="home-top-creators-heading" className="sr-only">Top Autoren</span>
        <Card className="divide-y divide-border p-0">
          <ol className="list-none">
            {creators.map((creator, index) => (
              <li key={creator.name} className={ROW}>
                <span aria-hidden className={cx(RANK, index < 3 && "font-semibold text-ink-secondary")}>{index + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-fluid-sm font-semibold">{creator.name}</span>
                  <span className="block truncate text-fluid-2xs text-ink-muted">{creator.topMod}</span>
                </span>
                <span className="w-28 shrink-0 text-right text-fluid-2xs tabular-nums text-ink-muted">
                  {creator.mods} Mod{creator.mods === 1 ? "" : "s"} · {compact.format(creator.downloads)}
                </span>
              </li>
            ))}
          </ol>
        </Card>
        <p className="mt-row-sm text-fluid-2xs leading-relaxed text-ink-muted">
          Basis: {info.selection} · Stand {stand} · {info.withCoAuthors} Mods mit mehreren Autoren{info.noPublicPage > 0 ? ` · ${info.noPublicPage} Einträge ohne öffentliche Seite (nur API-Owner)` : ""}. Volle Gutschrift je genanntem Autor, daher keine eindeutigen Spielerzahlen.
        </p>
      </section>
    </div>
  );
}
