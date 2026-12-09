"use client";
/**
 * "Erfahrung teilen" als rechtes Seitenpanel (D-068).
 *
 * Der Trigger sitzt neben den Kommentaren bzw. im Player-Choice-Panel und
 * oeffnet statt einer Navigation ein Modal mit Formular. Die Demo speichert
 * nur lokal im Browser - keine Server-Mutation, keine erfundenen Stimmen.
 */
import { useState, type FormEvent } from "react";
import { MessageSquare, Pencil, Plus } from "lucide-react";
import { Modal, ToggleChip } from "@/ui/interactive";
import { Button, Field, Textarea, type ButtonSize, type ButtonVariant } from "@/ui/primitives";

const ASPECTS = ["Fun", "Balance", "Performance", "Mehrspieler", "Kompatibilität"] as const;
const SENTIMENTS = [
  { key: "positive", label: "Positive Erfahrung" },
  { key: "tradeoff", label: "Trade-off" },
] as const;
const MIN_CHARS = 20;
const MAX_CHARS = 800;
const STORE_KEY = "bismut-moddb-demo/experience-entries-v1";

type Aspect = (typeof ASPECTS)[number];
type Sentiment = (typeof SENTIMENTS)[number]["key"];

export function ExperienceShareButton({
  modId,
  modName,
  commentCount,
  variant = "ghost",
  size = "sm",
  className,
  label = "Erfahrung teilen",
  icon = "plus",
}: {
  modId: number;
  modName: string;
  commentCount: number;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  label?: string;
  icon?: "plus" | "pencil";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        {icon === "pencil" ? <Pencil className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />} {label}
      </Button>
      <ExperienceSharePanel
        open={open}
        onClose={() => setOpen(false)}
        modId={modId}
        modName={modName}
        commentCount={commentCount}
      />
    </>
  );
}

function ExperienceSharePanel({
  open,
  onClose,
  modId,
  modName,
  commentCount,
}: {
  open: boolean;
  onClose: () => void;
  modId: number;
  modName: string;
  commentCount: number;
}) {
  const [aspect, setAspect] = useState<Aspect | null>(null);
  const [sentiment, setSentiment] = useState<Sentiment>("positive");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const remaining = MAX_CHARS - text.length;

  function close() {
    onClose();
    // Beim naechsten Oeffnen wieder mit einem leeren Formular starten.
    setSaved(false);
    setError(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!aspect) {
      setError("Wähle zuerst einen Aspekt.");
      return;
    }
    const value = text.trim();
    if (value.length < MIN_CHARS) {
      setError(`Beschreibe deine Erfahrung in mindestens ${MIN_CHARS} Zeichen.`);
      return;
    }
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      const list = raw ? (JSON.parse(raw) as unknown[]) : [];
      list.push({ modId, modName, aspect, sentiment, text: value, createdAt: new Date().toISOString() });
      window.localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(-50)));
    } catch {
      /* Demo laeuft ohne Persistenz weiter */
    }
    setError(null);
    setSaved(true);
  }

  return (
    <Modal open={open} onClose={close} title="Erfahrung teilen" side>
      {saved ? (
        <div className="flex flex-col gap-4">
          <p className="text-fluid-sm text-ink-secondary">
            Danke! Deine Erfahrung zu <strong className="text-ink">{modName}</strong> ist in dieser Demo lokal gespeichert.
          </p>
          <p className="text-fluid-2xs text-ink-muted">
            Sie wird nicht veröffentlicht und mit keiner ModDB-Stimme verrechnet.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setSaved(false);
                setText("");
                setAspect(null);
              }}
            >
              Weitere Erfahrung teilen
            </Button>
            <Button variant="ghost" onClick={close}>Schließen</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex items-start gap-2 rounded-md border border-border bg-surface-raised/60 p-3 text-fluid-2xs text-ink-muted">
            <MessageSquare className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span>
              {commentCount.toLocaleString("de-DE")} Kommentare in der ModDB. Bismut-Erfahrungen sind davon getrennt und
              werden nicht als Daumen-Zahlen gezählt.
            </span>
          </div>

          <Field label="Aspekt" required group>
            <div className="flex flex-wrap gap-1.5">
              {ASPECTS.map((entry) => (
                <ToggleChip key={entry} label={entry} active={aspect === entry} onClick={() => setAspect(entry)} />
              ))}
            </div>
          </Field>

          <Field label="Einordnung" group>
            <div className="flex flex-wrap gap-1.5">
              {SENTIMENTS.map((entry) => (
                <ToggleChip
                  key={entry.key}
                  label={entry.label}
                  active={sentiment === entry.key}
                  onClick={() => setSentiment(entry.key)}
                />
              ))}
            </div>
          </Field>

          <Field label="Was hast du erlebt?" hint={`${remaining} Zeichen übrig`} required>
            <Textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={6}
              maxLength={MAX_CHARS}
              placeholder="z. B. funktioniert im Mehrspieler, braucht aber viel Speicher"
            />
          </Field>

          {error && <p role="alert" className="text-fluid-2xs text-[var(--danger)]">{error}</p>}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="ghost" onClick={close}>Abbrechen</Button>
            <Button type="submit" variant="primary">Erfahrung teilen</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
