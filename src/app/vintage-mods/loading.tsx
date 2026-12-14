import { PublicShell } from "@/ui/shell/shells";
import { Card, Skeleton } from "@/ui/primitives";

/** Ladezustand des Live-Katalogs: erwartete Struktur, keine Demo-Daten. */
export default function VintageModsLoading() {
  return (
    <PublicShell wide>
      <div className="layout-stack" aria-busy="true" aria-label="Live-Katalog wird geladen">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <Card key={index} className="p-pad-sm">
              <Skeleton className="aspect-[16/10] w-full" />
              <Skeleton className="mt-3 h-4 w-2/3" />
              <Skeleton className="mt-2 h-3 w-1/3" />
            </Card>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
