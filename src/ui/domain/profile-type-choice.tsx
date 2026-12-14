"use client";
/**
 * Profilwahl nach dem Bismut-Web-Login (PT-BMD-010): Nutzer oder Creator.
 *
 * Der Profiltyp ist kein Auth-Rollenmerkmal und gibt keine Moderations- oder
 * Veroeffentlichungsrechte. Gespeichert wird ausschliesslich ueber den
 * sessiongeschuetzten Endpunkt `/api/account/profile`; ohne verifizierte
 * Session antwortet er 401 und die Auswahl bleibt ungespeichert (fail-closed).
 */
import { useState } from "react";
import { Hammer, User } from "lucide-react";
import { PROFILE_TYPES, PROFILE_TYPE_LABELS, type ProfileType } from "@/contracts/profile";
import { Button, cx } from "@/ui/primitives";

type State = "idle" | "saving" | "saved" | "unauth" | "unavailable" | "error";

const HINTS: Record<ProfileType, string> = {
  user: "Ich nutze und bewerte Inhalte.",
  creator: "Ich veroeffentliche eigene Inhalte.",
};

const ICONS: Record<ProfileType, typeof User> = { user: User, creator: Hammer };

export function ProfileTypeChoice() {
  const [state, setState] = useState<State>("idle");
  const [selected, setSelected] = useState<ProfileType | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    if (!selected) { setMessage("Bitte einen Profiltyp wählen."); return; }
    setState("saving");
    setMessage(null);
    const response = await fetch("/api/account/profile", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profileType: selected }),
    });
    if (response.status === 401) { setState("unauth"); setMessage("Nicht gespeichert: Bismut-Web-Anmeldung erforderlich."); return; }
    if (response.status === 503) { setState("unavailable"); setMessage("Nicht gespeichert: Profil-Speicher nicht konfiguriert."); return; }
    if (!response.ok) { setState("error"); setMessage("Speichern fehlgeschlagen."); return; }
    setState("saved");
    setMessage("Profiltyp gespeichert.");
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Profiltyp" className="grid gap-2 sm:grid-cols-2">
        {PROFILE_TYPES.map((type) => {
          const Icon = ICONS[type];
          const active = selected === type;
          return (
            <button
              key={type}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => { setSelected(type); if (state === "saved" || state === "error") setState("idle"); }}
              className={cx(
                "flex items-start gap-2 rounded-md border p-3 text-left transition-colors",
                active ? "border-accent bg-accent-soft" : "border-border bg-surface hover:border-border-glow hover:bg-surface-raised",
              )}
            >
              <Icon className={cx("mt-0.5 size-4 shrink-0", active ? "text-accent" : "text-ink-muted")} aria-hidden />
              <span className="flex min-w-0 flex-col">
                <span className="text-fluid-sm font-semibold text-ink">{PROFILE_TYPE_LABELS[type]}</span>
                <span className="text-fluid-2xs text-ink-muted">{HINTS[type]}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-fluid-2xs leading-relaxed text-ink-muted">
        Der Profiltyp ist keine Rolle: er gewährt keine Moderations-, Team- oder Veröffentlichungsrechte.
        {state === "unauth" && " Der Vintage-Story-Login ist davon getrennt und dient nur dem Publishing."}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm" onClick={save} disabled={state === "saving" || state === "saved"}>
          {state === "saving" ? "Speichert …" : "Profiltyp speichern"}
        </Button>
        {message && <span role="status" className="text-fluid-2xs text-ink-muted">{message}</span>}
      </div>
      {state === "unavailable" && (
        <p className="text-fluid-2xs text-ink-muted">PostgreSQL ist in dieser Umgebung nicht konfiguriert.</p>
      )}
    </div>
  );
}
