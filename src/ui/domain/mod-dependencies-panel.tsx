/**
 * Read-Only Dependency-Modul für den bestehenden Mod-Detail-Tab „Abhängigkeiten“.
 * Trennt strikt „Offiziell deklariert“ von „Texthinweis mit Originalbeleg“;
 * bei fehlender oder fehlgeschlagener Analyse bleiben nur Originaldaten sichtbar.
 */
import Link from "next/link";
import type { DbAnalystReport } from "@/contracts/db-analyst";
import type { VintageModDetail } from "@/contracts/vintage-moddb";
import { Badge, Card } from "@/ui/primitives";

const RESOLUTION_LABELS = {
  exact: { label: "Exakter Katalog-Treffer", tone: "success" as const },
  ambiguous: { label: "Mehrdeutig", tone: "warning" as const },
  unresolved: { label: "Nicht zugeordnet", tone: "neutral" as const },
};

const RELATION_LABELS = {
  required: { label: "Erforderlich", tone: "accent" as const },
  optional: { label: "Optional", tone: "info" as const },
  mentioned: { label: "Erwähnt", tone: "neutral" as const },
  unclear: { label: "Unklar", tone: "warning" as const },
};

export function ModDependenciesPanel({ report }: { report: DbAnalystReport<VintageModDetail> }) {
  return (
    <div className="flex flex-col gap-4">
      <Card className="panel-pad">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-fluid-base font-semibold">Offiziell deklariert</h2>
            <Badge tone={report.declaredDependencies.length > 0 ? "success" : "neutral"}>
              {report.declaredDependencies.length > 0
                ? `${report.declaredDependencies.length} deklariert`
                : "keine Daten in der ModDB-API"}
            </Badge>
          </div>
          {report.declaredDependencies.length === 0 ? (
            <p className="text-fluid-sm text-ink-secondary">
              Die offizielle ModDB-API liefert zu diesem Eintrag keine strukturierten Abhängigkeiten.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {report.declaredDependencies.map((dep) => (
                <li key={`${dep.source}-${dep.modIdStr}`} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-raised/40 p-pad-sm text-fluid-xs">
                  <div className="flex items-center gap-2">
                    {dep.matchedModId ? (
                      <Link href={`/vintage-mods/${dep.matchedModId}`} className="font-semibold text-accent hover:underline">
                        {dep.modIdStr}
                      </Link>
                    ) : (
                      <span className="font-semibold text-ink">{dep.modIdStr}</span>
                    )}
                    {dep.versionRange && <Badge tone="neutral">{dep.versionRange}</Badge>}
                  </div>
                  <Badge tone="neutral">{dep.source === "verified_modinfo" ? "modinfo" : "ModDB-Feld"}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card className="panel-pad">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-fluid-base font-semibold">Texthinweis mit Originalbeleg</h2>
            <span className="font-mono text-fluid-2xs text-ink-muted" title="Deterministischer Deduplizierungs-Hash">
              Hash {report.sourceHash.slice(0, 8)}
            </span>
          </div>

          {report.analysisStatus === "failed_closed" || report.extractedHints.length === 0 ? (
            <p className="text-fluid-sm text-ink-secondary">
              Keine verifizierten Texthinweise vorhanden. Originaldaten und normale Katalogsuche bleiben unverändert nutzbar.
            </p>
          ) : (
            <>
              <p className="text-fluid-2xs text-ink-muted">
                Nur lesender Hinweis aus dem Beschreibungstext – kein automatisches Installieren oder Publizieren.
              </p>
              <ul className="flex flex-col gap-3">
                {report.extractedHints.map((hint, index) => {
                  const resMeta = RESOLUTION_LABELS[hint.resolution];
                  const relMeta = RELATION_LABELS[hint.relation];
                  return (
                    <li key={`${hint.targetName}-${index}`} className="flex flex-col gap-2 rounded-md border border-border bg-surface-raised/40 p-pad-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {hint.resolution === "exact" && hint.matchedModId ? (
                            <Link href={`/vintage-mods/${hint.matchedModId}`} className="text-fluid-sm font-semibold text-accent hover:underline">
                              {hint.targetName}
                            </Link>
                          ) : (
                            <span className="text-fluid-sm font-semibold text-ink">{hint.targetName}</span>
                          )}
                          <Badge tone={relMeta.tone}>{relMeta.label}</Badge>
                          <Badge tone={resMeta.tone}>{resMeta.label}</Badge>
                        </div>
                        <span className="text-fluid-2xs text-ink-muted">
                          {hint.sourceKind === "changelog"
                            ? `Changelog${hint.version ? ` · v${hint.version}` : ""}`
                            : "Beschreibung"}
                        </span>
                      </div>
                      <blockquote className="border-l-2 border-border-strong pl-3 text-fluid-xs italic text-ink-secondary">
                        „{hint.evidenceQuote}“
                      </blockquote>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
