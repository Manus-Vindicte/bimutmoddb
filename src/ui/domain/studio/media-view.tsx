"use client";
/** Medien: SVG-generierte Demo-Medien + „fehlende Medien" als Zustand. */
import Link from "next/link";
import { useI18n } from "@/i18n/I18nProvider";
import { useDemoState } from "@/services/store";
import { Badge, Card, SectionHeading } from "@/ui/primitives";
import { GalleryFrame } from "@/ui/media";

/** Beispielhafte Galerie (deterministisch aus Seed/Hue generiert). */
const SAMPLES = [
  { hue: 24, seed: 0, caption: "Grubenlampe Plus — Galeriebild 1 (Standard)" },
  { hue: 24, seed: 1, caption: "Grubenlampe Plus — Galeriebild 2 (Lichtmodus) — im Draft fehlend" },
  { hue: 40, seed: 2, caption: "Winterpack — Galeriebild 1 (Lagerfeuer)" },
  { hue: 260, seed: 3, caption: "Tiefenadern — Galeriebild 1 (Adernübersicht)" },
];

export function MediaView() {
  const { t } = useI18n();
  const state = useDemoState();

  return (
    <div className="space-y-gap-card">
      <SectionHeading
        title={t("studio.media")}
        sub={t("studio.media.note")}
      />

      <Card className="p-pad-md">
        <h3 className="mb-row-lg text-fluid-base font-semibold">Beispiele (SVG-generiert, deterministisch)</h3>
        <div className="grid gap-row-lg sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLES.map((s) => <GalleryFrame key={s.caption} hue={s.hue} seed={s.seed} caption={s.caption} />)}
          <GalleryFrame hue={40} seed={4} caption="Winterpack — Galeriebild 2 (Winterpfad) — fehlt als offener Punkt" missing />
          <GalleryFrame hue={40} seed={5} caption="Winterpack — Galeriebild 3 (Manifest-Abnahme) — fehlt als offener Punkt" missing />
        </div>
        <p className="mt-row-lg text-fluid-xs text-ink-muted">
          Die Demo nutzt keine externen Assets: Medien werden als SVG aus Hue/Seed erzeugt. Fehlendes Bildmaterial wird
          ausdrücklich als Zustand dargestellt, nicht versteckt.
        </p>
      </Card>

      <Card className="p-pad-md">
        <h3 className="mb-row-lg text-fluid-base font-semibold">Fehlende Medien je Entwurf</h3>
        <ul className="space-y-row-lg">
          {state.drafts.map((d) => {
            const mediaSection = d.sections.find((s) => s.key === "media");
            const missing = mediaSection?.missing ?? [];
            return (
              <li key={d.id} className="rounded-md border border-border bg-surface-raised px-pad-sm py-row-md">
                <div className="flex flex-wrap items-center gap-row-md text-fluid-sm">
                  <Link href={`/studio/drafts/${d.id}`} className="font-medium hover:text-accent">{d.name}</Link>
                  {mediaSection?.done ? <Badge tone="success">Medien vollständig</Badge> : <Badge tone="warning">offene Punkte</Badge>}
                </div>
                {missing.length > 0 && (
                  <ul className="mt-row-md space-y-row-md sm:flex sm:gap-row-md">
                    {missing.map((m, i) => (
                      <li key={m} className="sm:w-72">
                        <GalleryFrame hue={i * 60 + 10} seed={i} caption={m} missing />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
