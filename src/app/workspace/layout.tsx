import type { ReactNode } from "react";
import { PublicShell } from "@/ui/shell/shells";
import { EmptyState } from "@/ui/primitives";

/**
 * Arbeitsbereich (PT-BMD-031): Bibliothek, Meldungen, Modpacks und
 * Kollektionen sind persönliche Daten. Ohne echte Bismut-Web-Sitzung zeigt
 * die Produktion einen Gast-Hinweis statt Fixture-Inhalten.
 */
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") {
    return (
      <PublicShell>
        <EmptyState
          headingLevel="h1"
          title="Anmeldung erforderlich"
          hint="Der persönliche Arbeitsbereich braucht eine Bismut-Web-Sitzung. Echte Sitzungen sind in dieser Umgebung nicht konfiguriert – Beispiel-Bibliothek und Demo-Meldungen werden nicht angezeigt."
        />
      </PublicShell>
    );
  }
  return children;
}
