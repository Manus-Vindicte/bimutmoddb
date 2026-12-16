"use client";
import { PublicShell } from "@/ui/shell/shells";
import { Button, Card } from "@/ui/primitives";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PublicShell>
      <Card className="mx-auto mt-gap-page max-w-xl p-pad-lg">
        <h1 className="text-fluid-xl font-semibold">Unerwarteter Fehler</h1>
        <p className="mt-2 text-fluid-sm text-ink-secondary">
          Der Demo-Zustand bleibt erhalten. Wenn der Fehler anhält, kann die Demo zurückgesetzt werden (Demo-Banner).
        </p>
        <p className="mt-2 font-mono text-fluid-2xs text-ink-muted">{error.message}</p>
        <div className="mt-pad-sm"><Button type="button" onClick={reset}>Erneut versuchen</Button></div>
      </Card>
    </PublicShell>
  );
}
