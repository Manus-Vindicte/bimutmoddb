"use client";
/**
 * How-it-works-Dialog (PT-BMD-004-A1): Ranking-Erklärung auf Abruf statt
 * permanenter Erklärflächen. Wiederverwendbar auf Startseite, Player Choice
 * und Katalogen.
 */
import { useState } from "react";
import Link from "next/link";
import { Modal } from "@/ui/interactive";
import { buttonClass } from "@/ui/primitives";
import { Activity, Scale, SlidersHorizontal, UsersRound } from "lucide-react";

export function HowItWorksDialog({ label = "Wie funktioniert das Ranking?" }: { label?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className={buttonClass("secondary", "sm")} onClick={() => setOpen(true)}>
        <span className="inline-flex items-center gap-1.5"><SlidersHorizontal className="size-3.5" aria-hidden />{label}</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="So entsteht das Ranking">
        <div className="space-y-row-lg text-fluid-sm">
          <section className="flex items-start gap-3 rounded-lg border border-border bg-surface-raised p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent-soft text-accent"><Scale className="size-4" aria-hidden /></span>
            <div>
              <p className="font-semibold">Öffentliches Standard-Ranking</p>
              <p className="mt-0.5 text-fluid-base font-bold">50 / 50 Downloads + Bewertungen</p>
              <p className="mt-1 text-fluid-xs text-ink-secondary">Reichweite und Community-Stimmen zählen gleich stark. Fehlende Bewertungen bleiben neutral und zählen nicht als negativ.</p>
            </div>
          </section>

          <section className="flex items-start gap-3 rounded-lg border border-border bg-surface-raised p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent-soft text-accent"><Activity className="size-4" aria-hidden /></span>
            <div>
              <p className="font-semibold">Beliebtheit</p>
              <p className="mt-1 text-fluid-xs text-ink-secondary">Downloads zeigen die allgemeine Nachfrage nach einem Projekt.</p>
            </div>
          </section>

          <section className="flex items-start gap-3 rounded-lg border border-border bg-surface-raised p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent-soft text-accent"><UsersRound className="size-4" aria-hidden /></span>
            <div>
              <p className="font-semibold">Community-Stimmen</p>
              <p className="mt-1 text-fluid-xs text-ink-secondary">Begründete Spielerfahrungen fließen in die Community-Seite des Rankings ein.</p>
            </div>
          </section>

          <p className="rounded-lg border border-border p-3 text-fluid-xs text-ink-secondary">
            Deine persönliche Gewichtung ändert nur deine eigene Entdeckung — nie das öffentliche Ranking.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-row-md border-t border-border pt-row-md">
            <Link href="/how-it-works" className="text-fluid-xs font-semibold text-accent hover:underline">Ausführliche Erklärung: How it works →</Link>
            <button type="button" className={buttonClass("primary", "sm")} onClick={() => setOpen(false)}>Verstanden</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
