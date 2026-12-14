import { PublicShell } from "@/ui/shell/shells";
import { Card, Skeleton } from "@/ui/primitives";

/** Ladezustand der Mod-Detailseite: Kopf, Tabs, Inhalt und Sidebar als Skeletons. */
export default function VintageModDetailLoading() {
  return (
    <PublicShell wide>
      <div className="layout-stack layout-stack-detail mx-auto w-full max-w-[var(--shell-max-detail)]" aria-busy="true" aria-label="Mod-Details werden geladen">
        <Skeleton className="h-4 w-48" />

        <Card className="p-4">
          <div className="flex items-start gap-4">
            <Skeleton className="size-14 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
            <Skeleton className="h-8 w-40" />
          </div>
        </Card>

        <Skeleton className="h-9 w-full" />

        <div className="layout-body mod-detail-layout">
          <div className="stack-content">
            <Card className="p-4">
              <Skeleton className="aspect-[21/9] max-h-52 w-full" />
            </Card>
            <Card className="p-3">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-2 h-16 w-full" />
            </Card>
          </div>
          <div className="stack-panels">
            {Array.from({ length: 3 }, (_, index) => (
              <Card key={index} className="p-3">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-2 h-20 w-full" />
              </Card>
            ))}
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
