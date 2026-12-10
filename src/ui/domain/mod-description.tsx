"use client";
/**
 * Roh importierte ModDB-Beschreibung, neu gestylt (D-056, normalisiert in D-061).
 *
 * `html` ist serverseitig bereinigt (Whitelist, keine Skripte/Styles/Klassen,
 * Bilder ueber den lokalen Proxy) und wird in `.mod-description` gerendert.
 * Ein Klick auf ein echtes Bild oeffnet die In-Page-Ansicht; Icons und
 * Textlinks behalten ihr normales Verhalten.
 *
 * D-062: Sehr lange Beschreibungen werden bei 2400 px eingeklappt und mit
 * "Mehr anzeigen" vollstaendig geoeffnet. Die Lesespalte ist 1000 px breit und
 * horizontal zentriert; der Text bleibt linksbuendig.
 */
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { MediaLightbox, type LightboxImage } from "@/ui/media-lightbox";
import { buttonClass } from "@/ui/primitives";

export function ModDescription({
  html,
  expandLabel = "Mehr anzeigen",
  collapseLabel = "Weniger anzeigen",
  footer,
}: {
  html: string;
  expandLabel?: string;
  collapseLabel?: string;
  /** Zusatzinhalt, der erst mit der vollstaendigen Beschreibung erscheint. */
  footer?: ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const clamp = useRef<HTMLDivElement>(null);
  const [images, setImages] = useState<LightboxImage[]>([]);
  const [index, setIndex] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [collapsible, setCollapsible] = useState(false);

  // Tabellen-Scrollrahmen, Tracking-Pixel entfernen und Einklapp-Grenze messen.
  useEffect(() => {
    const root = container.current;
    const frame = clamp.current;
    if (!root || !frame) return;

    const measure = () => {
      if (expanded) return;
      setCollapsible(frame.scrollHeight > frame.clientHeight + 8);
    };

    for (const table of Array.from(root.querySelectorAll("table"))) {
      const parent = table.parentElement;
      if (!parent || parent.classList.contains("mod-table-scroll")) continue;
      const wrapper = document.createElement("div");
      wrapper.className = "mod-table-scroll";
      parent.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    }

    // Vergroessern-Hinweis und Bildrahmen kommen bereits aus dem Sanitizer
    // (D-067); hier wird nur noch aufgeraeumt.

    // Tracking-Pixel (2x2) und kaputte Bilder entfernen: Sie tragen keinen
    // Inhalt und hinterlassen nur leere Rahmen. Erst nach dem Laden
    // entscheidbar, daher Listener fuer noch nicht geladene Bilder.
    const listeners: Array<{ img: HTMLImageElement; load: () => void; error: () => void }> = [];
    const prune = (img: HTMLImageElement) => {
      if (!img.isConnected) return;
      if (img.naturalWidth > 2 && img.naturalHeight > 2) return;
      const link = img.closest("a");
      const frame = img.closest(".mod-image-frame");
      img.remove();
      if (frame && !frame.querySelector("img")) frame.remove();
      if (link && !link.textContent.trim() && !link.querySelector("img")) link.remove();
    };
    for (const img of Array.from(root.querySelectorAll("img"))) {
      if (img.complete) {
        prune(img);
        continue;
      }
      const load = () => { prune(img); measure(); };
      const error = () => { prune(img); measure(); };
      img.addEventListener("load", load, { once: true });
      img.addEventListener("error", error, { once: true });
      listeners.push({ img, load, error });
    }

    measure();
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      for (const { img, load, error } of listeners) {
        img.removeEventListener("load", load);
        img.removeEventListener("error", error);
      }
    };
  }, [html, expanded]);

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
      <div ref={clamp} id="mod-description-body" data-expanded={expanded} className="mod-description-clamp">
        <div
          ref={container}
          className="mod-description"
          onClick={openImage}
          // Serverseitig durch sanitizeDescriptionHtml bereinigt; hier liegt kein Roh-HTML vom Browser vor.
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {collapsible && !expanded && (
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-surface to-transparent" />
        )}
      </div>
      {collapsible && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="mod-description-body"
          onClick={() => setExpanded((value) => !value)}
          className={buttonClass("secondary", "sm", "self-start")}
        >
          {expanded ? <ChevronUp className="size-3.5" aria-hidden /> : <ChevronDown className="size-3.5" aria-hidden />}
          {expanded ? collapseLabel : expandLabel}
        </button>
      )}
      {expanded && footer}
      <MediaLightbox images={images} index={index} onClose={() => setIndex(null)} onIndexChange={setIndex} />
    </>
  );
}
