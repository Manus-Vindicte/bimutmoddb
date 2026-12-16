"use client";
/**
 * Galerie-Vorschau der Uebersicht (D-069): ein grosses Bild mit Zaehler,
 * Pfeilen und Thumbnail-Leiste. Klick oeffnet die bestehende In-Page-Ansicht.
 */
import { useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { MediaLightbox, type LightboxImage } from "@/ui/media-lightbox";
import { cx } from "@/ui/primitives";

export function ModGalleryPreview({ items }: { items: LightboxImage[] }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);

  if (items.length === 0) {
    return <p className="text-fluid-sm text-ink-muted">Keine weiteren Medien in der ModDB-API enthalten.</p>;
  }

  const current = items[active];
  const go = (step: number) => setActive((index) => (index + step + items.length) % items.length);

  return (
    <>
      <div className="relative overflow-hidden rounded-lg border border-border bg-surface-raised">
        <button
          type="button"
          onClick={() => setOpen(active)}
          aria-label={`Bild öffnen: ${current.caption ?? current.alt}`}
          className="group relative block aspect-[21/9] max-h-52 w-full focus-visible:outline-2 focus-visible:outline-accent"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current.src} alt={current.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          <span className="pointer-events-none absolute right-3 top-3 rounded-full border border-border bg-surface/90 px-2 py-0.5 text-fluid-2xs font-semibold tabular-nums text-ink backdrop-blur-sm">
            {active + 1} / {items.length}
          </span>
          <span className="pointer-events-none absolute inset-0 grid place-items-center bg-overlay/30 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <span className="grid size-10 place-items-center rounded-full border border-border-strong bg-surface text-ink">
              <Maximize2 className="size-4" aria-hidden />
            </span>
          </span>
        </button>
        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Vorheriges Bild"
              className="absolute left-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-border-strong bg-surface/90 text-ink hover:bg-surface"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Nächstes Bild"
              className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-border-strong bg-surface/90 text-ink hover:bg-surface"
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </>
        )}
      </div>
      {items.length > 1 && (
        <ul className="mt-2 grid grid-cols-5 gap-1.5" aria-label="Vorschaubilder">
          {items.slice(0, 5).map((item, position) => (
            <li key={`${item.src}-${position}`}>
              <button
                type="button"
                onClick={() => setActive(position)}
                aria-label={`Vorschau ${position + 1}: ${item.caption ?? item.alt}`}
                aria-current={position === active ? "true" : undefined}
                className={cx(
                  "relative block h-10 w-full overflow-hidden rounded-md border bg-surface-raised",
                  position === active ? "border-accent" : "border-border hover:border-border-glow",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.src} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <MediaLightbox images={items} index={open} onClose={() => setOpen(null)} onIndexChange={setOpen} />
    </>
  );
}
