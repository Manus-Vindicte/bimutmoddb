import Link from "next/link";
import { PublicShell } from "@/ui/shell/shells";
import { EmptyState, buttonClass } from "@/ui/primitives";

export default function NotFound() {
  return (
    <PublicShell>
      <div className="py-gap-page">
        <EmptyState
          headingLevel="h1"
          title="Seite nicht gefunden"
          hint="Diese Adresse existiert nicht oder wurde verschoben."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/" className={buttonClass("secondary", "sm")}>Zur Startseite</Link>
              <Link href="/mods" className={buttonClass("primary", "sm")}>Mods entdecken</Link>
            </div>
          }
        />
      </div>
    </PublicShell>
  );
}
