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
import { Card, SectionHeading } from "@/ui/primitives";

const ROW = "flex items-center gap-3 px-pad-md py-2.5";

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
                  <span aria-hidden className="w-6 shrink-0 text-right font-mono text-fluid-xs tabular-nums text-ink-muted">{index + 1}</span>
                  <Link href={`/vintage-mods/${mod.id}`} className="min-w-0 flex-1 truncate text-fluid-sm font-semibold hover:text-accent">{mod.name}</Link>
                  <span className="hidden max-w-[8rem] truncate text-fluid-2xs text-ink-muted sm:block">{mod.author}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-fluid-2xs tabular-nums text-ink-muted">
                    <Download className="size-3.5" aria-hidden />{mod.downloads.toLocaleString("de-DE")}
                  </span>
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
                <span aria-hidden className="w-6 shrink-0 text-right font-mono text-fluid-xs tabular-nums text-ink-muted">{index + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-fluid-sm font-semibold">{creator.name}</span>
                  <span className="block truncate text-fluid-2xs text-ink-muted">{creator.topMod}</span>
                </span>
                <span className="shrink-0 text-right text-fluid-2xs tabular-nums text-ink-muted">
                  <span className="block">{creator.mods} Mod{creator.mods === 1 ? "" : "s"}</span>
                  <span className="block">{creator.downloads.toLocaleString("de-DE")} Downloads</span>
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
