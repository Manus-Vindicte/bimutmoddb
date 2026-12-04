import Link from "next/link";
import { PublicShell } from "@/ui/shell/shells";
import { EmptyState, buttonClass } from "@/ui/primitives";

export default function NotFound() {
  return (
    <PublicShell>
      <div className="py-gap-page">
        <EmptyState
          title="Seite nicht gefunden"
          hint="Diese Route existiert nicht in der konzeptuellen Struktur (siehe docs/ROUTE_REGISTRY.md)."
          action={<Link href="/" className={buttonClass("secondary", "sm")}>Zur Startseite</Link>}
        />
      </div>
    </PublicShell>
  );
}
