"use client";
/**
 * Roh importierte ModDB-Beschreibung, neu gestylt (D-056).
 *
 * `html` ist serverseitig bereinigt (Whitelist, keine Skripte/Styles/Klassen,
 * Bilder ueber den lokalen Proxy) und wird in `.mod-description` gerendert.
 * Ein Klick auf ein echtes Bild oeffnet die In-Page-Ansicht; Icons und
 * Textlinks behalten ihr normales Verhalten.
 */
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { MediaLightbox, type LightboxImage } from "@/ui/media-lightbox";

export function ModDescription({ html }: { html: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [images, setImages] = useState<LightboxImage[]>([]);
  const [index, setIndex] = useState<number | null>(null);

  // Breite Community-Tabellen bekommen einen horizontalen Scrollrahmen,
  // ohne das Tabellenlayout selbst zu veraendern.
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    for (const table of Array.from(root.querySelectorAll("table"))) {
      const parent = table.parentElement;
      if (!parent || parent.classList.contains("mod-table-scroll")) continue;
      const wrapper = document.createElement("div");
      wrapper.className = "mod-table-scroll";
      parent.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    }
  }, [html]);

  function openImage(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement | null;
    const image = target?.closest("img");
    if (!image || image.dataset.icon === "true") return;
    const nodes = Array.from(container.current?.querySelectorAll<HTMLImageElement>("img:not([data-icon])") ?? []);
    const position = nodes.indexOf(image as HTMLImageElement);
    if (position < 0) return;
    // Bilder in Community-Links sollen die Ansicht oeffnen, nicht extern navigieren.
    if (image.closest("a")) event.preventDefault();
    setImages(nodes.map((node) => ({ src: node.getAttribute("src") ?? node.src, alt: node.alt || "Bild aus der ModDB-Beschreibung" })));
    setIndex(position);
  }

  if (!html) {
    return <p className="text-fluid-sm text-ink-muted">Keine Beschreibung in der ModDB-API enthalten.</p>;
  }

  return (
    <>
      <div
        ref={container}
        className="mod-description"
        onClick={openImage}
        // Serverseitig durch sanitizeDescriptionHtml bereinigt; hier liegt kein Roh-HTML vom Browser vor.
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <MediaLightbox images={images} index={index} onClose={() => setIndex(null)} onIndexChange={setIndex} />
    </>
  );
}
