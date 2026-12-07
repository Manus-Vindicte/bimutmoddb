"use client";
/**
 * In-Page-Bildansicht (D-054): kein neuer Tab, keine Navigation weg von der
 * Mod-Detailseite. Esc schliesst, Pfeiltasten blaettern, der Fokus kehrt zum
 * ausloesenden Element zurueck.
 */
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cx } from "@/ui/primitives";

export interface LightboxImage {
  src: string;
  alt: string;
  caption?: string;
}

export function MediaLightbox({ images, index, onClose, onIndexChange }: {
  images: LightboxImage[];
  index: number | null;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const open = index !== null && images.length > 0 && index < images.length;
  const current = open ? images[index] : null;

  useEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (images.length < 2) return;
      if (event.key === "ArrowRight") onIndexChange((index + 1) % images.length);
      if (event.key === "ArrowLeft") onIndexChange((index - 1 + images.length) % images.length);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, index, images.length, onClose, onIndexChange]);

  if (!open || !current || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex flex-col bg-overlay" role="presentation">
      <div className="absolute inset-0" onClick={onClose} aria-hidden />
      <div role="dialog" aria-modal="true" aria-label="Bildansicht" className="relative z-10 flex h-full min-h-0 flex-col p-pad-md">
        <div className="flex items-center justify-between gap-row-md">
          <p className="min-w-0 truncate text-fluid-xs text-ink-secondary">{current.caption ?? current.alt}</p>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Bildansicht schließen"
            className="fluid-press grid size-9 shrink-0 place-items-center rounded-full border border-border-strong bg-surface text-ink-secondary hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center justify-center py-row-md">
          {images.length > 1 && (
            <button
              type="button"
              onClick={() => onIndexChange((index - 1 + images.length) % images.length)}
              aria-label="Vorheriges Bild"
              className={cx("fluid-press absolute left-0 z-10 grid size-10 place-items-center rounded-full border border-border-strong bg-surface/90 text-ink-secondary hover:text-ink", "sm:left-2")}
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
          )}
          {/* Das Bild liegt bereits im lokalen /media-Cache; die Ansicht laedt es ohne Umweg ueber den externen Host. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current.src} alt={current.alt} className="max-h-full max-w-full rounded-lg object-contain" />
          {images.length > 1 && (
            <button
              type="button"
              onClick={() => onIndexChange((index + 1) % images.length)}
              aria-label="Nächstes Bild"
              className={cx("fluid-press absolute right-0 z-10 grid size-10 place-items-center rounded-full border border-border-strong bg-surface/90 text-ink-secondary hover:text-ink", "sm:right-2")}
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          )}
        </div>

        <p className="text-center text-fluid-2xs text-ink-muted">
          Bild {index + 1} von {images.length} · lokal ausgeliefert
        </p>
      </div>
    </div>,
    document.body,
  );
}
