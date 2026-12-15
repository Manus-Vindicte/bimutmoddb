"use client";
/**
 * Galerie des Mod-Details (D-054): grosse, scharfe Vorschauen aus dem lokalen
 * Bild-Cache. Ein Klick oeffnet die In-Page-Ansicht; es gibt keinen neuen Tab.
 */
import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { MediaLightbox, type LightboxImage } from "@/ui/media-lightbox";

export function MediaGallery({ items }: { items: LightboxImage[] }) {
  const [index, setIndex] = useState<number | null>(null);

  if (items.length === 0) {
    return <p className="text-fluid-sm text-ink-muted">Keine weiteren Medien in der ModDB-API enthalten.</p>;
  }

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map((item, position) => (
          <li key={`${item.src}-${position}`}>
            <button
              type="button"
              onClick={() => setIndex(position)}
              aria-label={`Bild öffnen: ${item.caption ?? item.alt}`}
              className="group relative block aspect-[16/9] w-full overflow-hidden rounded-lg border border-border bg-surface-raised transition-colors hover:border-accent focus-visible:border-accent"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-contain"
              />
              <span className="pointer-events-none absolute inset-0 grid place-items-center bg-overlay/40 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <span className="grid size-10 place-items-center rounded-full border border-border-strong bg-surface text-ink">
                  <Maximize2 className="size-4" aria-hidden />
                </span>
              </span>
            </button>
            <p className="mt-1 truncate text-fluid-2xs text-ink-muted">{item.caption ?? item.alt}</p>
          </li>
        ))}
      </ul>
      <MediaLightbox images={items} index={index} onClose={() => setIndex(null)} onIndexChange={setIndex} />
    </>
  );
}
