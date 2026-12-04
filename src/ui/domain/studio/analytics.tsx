"use client";
/** Analytics (privat, illustrativ): Downloads-/Review-Serien, Top-Quellen, Fenster. */
import { useI18n } from "@/i18n/I18nProvider";
import { analyticsFor } from "@/services/studio";
import { listProjectsByIds } from "@/services/catalog";
import { Badge, Card, EmptyState, ProgressBar, SectionHeading } from "@/ui/primitives";
import { BarChart } from "@/ui/media";

const PROJECT_IDS = ["m1", "m9"];

export function AnalyticsView() {
  const { t } = useI18n();
  const models = PROJECT_IDS.flatMap((id) => analyticsFor(id));

  return (
    <div className="space-y-gap-card">
      <SectionHeading
        title={t("studio.analytics")}
        sub={`${t("studio.analytics.note")} Fenster: 30 Tage.`}
      />

      {models.length === 0 ? (
        <EmptyState title="Keine Analytics-Daten." hint="Für diese Demo gibt es Beispielwerte für ausgewählte Projekte." />
      ) : (
        <div className="grid gap-gap-card lg:grid-cols-2">
          {models.map((a) => {
            const project = listProjectsByIds([a.projectId])[0];
            const totalDownloads = a.downloadsSeries.reduce((x, y) => x + y, 0);
            const totalReviews = a.reviewsSeries.reduce((x, y) => x + y, 0);
            return (
              <Card key={`${a.projectId}-${a.window}`} className="p-pad-md">
                <div className="flex flex-wrap items-center gap-row-md">
                  <h3 className="text-fluid-base font-semibold">{project?.name ?? a.projectId}</h3>
                  <Badge tone="info">Fenster {a.window}</Badge>
                  <Badge tone="neutral">privat</Badge>
                </div>
                <p className="mt-row-sm text-fluid-2xs text-ink-muted">{a.note}</p>

                <div className="mt-row-lg space-y-row-lg">
                  <div>
                    <div className="mb-row-sm flex items-baseline justify-between">
                      <span className="text-fluid-sm font-medium">Downloads</span>
                      <span className="text-fluid-xs text-ink-secondary">Σ {totalDownloads} (illustrativ)</span>
                    </div>
                    <BarChart series={a.downloadsSeries} label={`Downloads ${project?.name ?? a.projectId}`} />
                  </div>
                  <div>
                    <div className="mb-row-sm flex items-baseline justify-between">
                      <span className="text-fluid-sm font-medium">Reviews</span>
                      <span className="text-fluid-xs text-ink-secondary">Σ {totalReviews} (illustrativ)</span>
                    </div>
                    <BarChart series={a.reviewsSeries} label={`Reviews ${project?.name ?? a.projectId}`} />
                  </div>
                </div>

                <div className="mt-row-lg">
                  <h4 className="mb-row-sm text-fluid-sm font-medium">Top-Quellen</h4>
                  <ul className="space-y-row-sm">
                    {a.topSources.map((s) => (
                      <li key={s.label} className="flex items-center gap-row-md">
                        <span className="w-48 shrink-0 truncate text-fluid-xs text-ink-secondary" title={s.label}>{s.label}</span>
                        <div className="flex-1"><ProgressBar value={s.share * 100} label={`Anteil ${s.label}`} /></div>
                        <Badge tone="neutral">{Math.round(s.share * 100)}%</Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-fluid-2xs text-ink-muted">
        Diese Ansicht ist nur für Creator:innen sichtbar. Die angezeigten Zahlen sind Beispiele und keine Live-Analytics.
      </p>
    </div>
  );
}
