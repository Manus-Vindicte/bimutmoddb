"use client";
/**
 * Direkte `bismut://install`-Übergabe an den nativen Bismut Launcher inkl.
 * Blur/Visibility-Fallback nach 1,7 s, falls das OS-Protokoll nicht
 * registriert ist oder kein Launcher installiert ist.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CloudOff, Download, Rocket } from "lucide-react";
import type { Locale } from "@/contracts/common";
import { buildInstallDeepLink } from "@/services/launcher-deep-link";
import { Modal } from "@/ui/interactive";
import { Badge, buttonClass, type ButtonSize } from "@/ui/primitives";

const PROTOCOL_TIMEOUT_MS = 1700;

export function InstallInLauncherButton({
  modId,
  modName,
  version,
  releaseId,
  fileUrl,
  originalUrl,
  size = "sm",
  locale = "de",
}: {
  modId: number;
  modName: string;
  version: string | null;
  releaseId: number | null;
  fileUrl: string | null;
  originalUrl: string | null;
  size?: ButtonSize;
  locale?: Locale;
}) {
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const timerRef = useRef<number | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const deepLink = buildInstallDeepLink({ modId, modName, version, releaseId });
  const en = locale === "en";

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      cleanupRef.current?.();
    };
  }, []);

  function launchProtocol() {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    cleanupRef.current?.();

    let handled = false;
    const finishSuccess = () => {
      if (handled) return;
      handled = true;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      cleanup();
    };
    const onVisibility = () => {
      if (document.hidden) finishSuccess();
    };
    const cleanup = () => {
      window.removeEventListener("blur", finishSuccess);
      document.removeEventListener("visibilitychange", onVisibility);
      cleanupRef.current = null;
    };

    window.addEventListener("blur", finishSuccess);
    document.addEventListener("visibilitychange", onVisibility);
    cleanupRef.current = cleanup;

    timerRef.current = window.setTimeout(() => {
      if (!handled) {
        cleanup();
        setFallbackOpen(true);
      }
    }, PROTOCOL_TIMEOUT_MS);

    try {
      window.location.assign(deepLink);
    } catch {
      cleanup();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      setFallbackOpen(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={launchProtocol}
        title={en ? "Open in Bismut Launcher (bismut://install)" : "Im Bismut Launcher installieren (bismut://install)"}
        className={buttonClass("secondary", size, "flex-1 sm:flex-none")}
      >
        <Rocket className="size-4" aria-hidden />
        {en ? "Install in Launcher" : "Im Launcher"}
      </button>

      <Modal
        open={fallbackOpen}
        onClose={() => setFallbackOpen(false)}
        title={en ? "Bismut Launcher did not respond" : "Bismut Launcher nicht erkannt"}
      >
        <div className="flex flex-col gap-4 text-fluid-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="warning">{en ? "Protocol fallback" : "Protokoll-Fallback"}</Badge>
            <code className="rounded bg-surface-raised px-2 py-0.5 font-mono text-fluid-2xs text-ink-muted">
              bismut://install?modId={modId}
            </code>
          </div>

          <p className="text-fluid-xs leading-relaxed text-ink-secondary">
            {en
              ? `If Bismut Launcher is not installed on this device, you can install it first or download ${modName} manually.`
              : `Falls der Bismut Launcher auf diesem Gerät noch nicht installiert ist, kannst du ihn zuerst einrichten oder ${modName} direkt als Archiv herunterladen.`}
          </p>

          <section className="flex flex-col gap-2 rounded-md border border-border bg-surface-raised p-pad-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-fluid-xs font-semibold">
                {modName}{version ? ` · v${version}` : ""}
              </p>
              <a
                href={deepLink}
                className="text-fluid-2xs font-semibold text-accent hover:underline"
              >
                {en ? "Retry bismut:// link →" : "bismut:// erneut öffnen →"}
              </a>
            </div>
            <div className="flex flex-wrap gap-row-md pt-row-xs">
              <Link href="/about" className={buttonClass("primary", "sm")}>
                {en ? "Install Bismut Launcher" : "Launcher installieren"}
              </Link>
              {(fileUrl || originalUrl) && (
                <a
                  href={fileUrl ?? originalUrl ?? "#"}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={buttonClass("secondary", "sm")}
                >
                  <Download className="size-4" aria-hidden />
                  {en ? "Direct download" : "Direkt-Download"}
                </a>
              )}
            </div>
          </section>

          <section className="flex items-start gap-3 rounded-md border border-border p-pad-sm">
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-raised text-ink-muted">
              <CloudOff className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 text-fluid-2xs leading-relaxed text-ink-secondary">
              <p className="font-semibold text-ink">
                {en ? "Queue for Post-Sync" : "Für Post-Sync vormerken"}
              </p>
              <p>
                {en
                  ? "Queuing installs into your cloud profile requires an active Bismut Web login and paired launcher (currently unpaired)."
                  : "Das Vormerken für einen anderen Rechner erfordert eine aktive Bismut-Web-Anmeldung samt gekoppeltem Launcher (aktuell nicht gekoppelt)."}
              </p>
            </div>
          </section>
        </div>
      </Modal>
    </>
  );
}
