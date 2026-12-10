"use client";
/**
 * "Install in Bismut" als klar markierte Konzept-Demo (D-057).
 *
 * Bismut hat in dieser Demo kein Produktions-Backend: Es wird nichts
 * heruntergeladen, nichts installiert und nichts gespeichert. Der Dialog sagt
 * das offen und verlinkt die offizielle ModDB-Quelle.
 */
import { useState } from "react";
import Link from "next/link";
import { Download, ShieldCheck } from "lucide-react";
import { Modal } from "@/ui/interactive";
import { Badge, buttonClass, type ButtonSize } from "@/ui/primitives";

export function InstallDemoButton({ modName, version, fileUrl, originalUrl, size = "md" }: {
  modName: string;
  version: string | null;
  fileUrl: string | null;
  originalUrl: string | null;
  size?: ButtonSize;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Konzept-Demo: Bismut installiert nichts"
        className={buttonClass("secondary", size, "w-full")}
      >
        <Download className="size-4" aria-hidden /> Install in Bismut
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Installation ist simuliert">
        <div className="flex flex-col gap-4 text-fluid-sm">
          <p className="flex flex-wrap items-center gap-2">
            <Badge tone="warning">Konzept-Demo</Badge>
            <span className="text-fluid-2xs text-ink-muted">kein Produktions-Backend</span>
          </p>

          <section className="flex flex-col gap-2 rounded-md border border-border bg-surface-raised p-4">
            <p className="font-semibold">{modName}{version ? ` · ${version}` : ""}</p>
            <p className="text-fluid-xs leading-relaxed text-ink-secondary">
              In dieser Demo wird nichts heruntergeladen, entpackt oder in einen Workspace geschrieben.
              Die Schaltfläche zeigt nur, wie der Einstieg später aussehen würde: Quelle prüfen,
              Version wählen, Abhängigkeiten bestätigen, Installation bestätigen.
            </p>
          </section>

          <section className="flex items-start gap-3 rounded-md border border-border p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <p className="text-fluid-xs leading-relaxed text-ink-secondary">
              Echte Dateien kommen weiterhin ausschließlich von der offiziellen ModDB. Bismut hostet
              keine Mod-Downloads und verändert keine Dateien.
            </p>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
            <div className="flex flex-wrap items-center gap-4">
              {fileUrl && (
                <a href={fileUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-xs font-semibold text-accent hover:underline">
                  Offizielle Datei herunterladen ↗
                </a>
              )}
              {originalUrl && (
                <a href={originalUrl} target="_blank" rel="noreferrer noopener" className="text-fluid-xs font-semibold text-accent hover:underline">
                  ModDB-Seite ↗
                </a>
              )}
              <Link href="/how-it-works" className="text-fluid-xs text-ink-muted underline-offset-2 hover:text-accent hover:underline">
                Wie Bismut arbeitet
              </Link>
            </div>
            <button type="button" className={buttonClass("primary", "sm")} onClick={() => setOpen(false)}>Verstanden</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
