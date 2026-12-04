"use client";
/** Admin/Intelligence-Aktionen (Moderator-Rolle erforderlich — Capability-Demo). */
import { err, ok, type Result } from "@/contracts/common";
import type { AppealState, JobLevel, SecurityState, SourceRecord, TaxonomyEntry } from "@/contracts/admin";
import { getDemoState, updateDemoState } from "./store";

const LEVEL_COST: Record<JobLevel, number> = { 0: 0, 1: 1, 2: 2, 3: 4, 4: 8, 5: 12 };

function requireModerator() {
  const s = getDemoState();
  return s.identity.role === "moderator" ? ok(s.identity) : err("forbidden", "Für diesen Bereich fehlt die erforderliche Moderationsberechtigung.");
}

export function resolveReport(reportId: string, decision: "resolved" | "escalated"): Result<void> {
  if (!requireModerator().ok) return err("forbidden", "Moderator-Rolle erforderlich (Demo).");
  updateDemoState((s) => ({
    ...s,
    reportOverrides: { ...s.reportOverrides, [reportId]: { state: decision, queue: s.reports.find((r) => r.id === reportId)?.queue ?? "normal" } },
  }));
  return ok(undefined);
}

export function moderateNote(noteId: string, status: "visible" | "flagged" | "withdrawn"): Result<void> {
  if (!requireModerator().ok) return err("forbidden", "Moderator-Rolle erforderlich (Demo).");
  updateDemoState((s) => ({ ...s, noteOverrides: { ...s.noteOverrides, [noteId]: { status } } }));
  return ok(undefined);
}

export function decideAppeal(appealId: string, state: Exclude<AppealState, "open">): Result<void> {
  if (!requireModerator().ok) return err("forbidden", "Moderator-Rolle erforderlich (Demo).");
  updateDemoState((s) => ({
    ...s,
    appeals: s.appeals.map((a) => (a.id === appealId ? { ...a, state, decidedAt: new Date().toISOString().slice(0, 10) } : a)),
  }));
  return ok(undefined);
}

export function setSecurityCaseState(caseId: string, state: SecurityState): Result<void> {
  if (!requireModerator().ok) return err("forbidden", "Moderator-Rolle erforderlich (Demo).");
  updateDemoState((s) => ({
    ...s,
    securityCases: s.securityCases.map((c) => (c.id === caseId ? { ...c, state } : c)),
  }));
  return ok(undefined);
}

/** Analyse-Job in Queue stellen — Budget & Cache (deterministisch, Demo). */
export function queueJob(target: string, projectId: string | undefined, level: JobLevel): Result<void> {
  if (!requireModerator().ok) return err("forbidden", "Moderator-Rolle erforderlich (Demo).");
  const s = getDemoState();
  const cost = LEVEL_COST[level];
  const cached = s.jobs.find((j) => j.projectId === projectId && j.level === level && j.state === "done");
  if (cached) {
    const job = {
      id: `ij-${Date.now().toString(36)}`, target, projectId, level,
      state: "cache_hit" as const, resultSummary: cached.resultSummary,
      cacheHit: true, costNote: "Cache-Treffer — Budget unverändert.", createdAt: new Date().toISOString().slice(0, 10),
    };
    updateDemoState((s2) => ({ ...s2, jobs: [job, ...s2.jobs] }));
    return ok(undefined);
  }
  if (s.intelBudget.remaining < cost) {
    return err("budget_blocked", `Budget reicht nicht: ${s.intelBudget.remaining} übrig, L${level} kostet ${cost} (Demo).`);
  }
  const job = {
    id: `ij-${Date.now().toString(36)}`, target, projectId, level,
    state: "running" as const, createdAt: new Date().toISOString().slice(0, 10),
  };
  updateDemoState((s2) => ({
    ...s2,
    jobs: [job, ...s2.jobs],
    intelBudget: { ...s2.intelBudget, remaining: s2.intelBudget.remaining - cost },
  }));
  return ok(undefined);
}

/** Laufenden Job abschließen (Simulation des Ergebnisses). */
export function finishJob(jobId: string, outcome: "done" | "failed"): Result<void> {
  if (!requireModerator().ok) return err("forbidden", "Moderator-Rolle erforderlich (Demo).");
  updateDemoState((s) => ({
    ...s,
    jobs: s.jobs.map((j) => {
      if (j.id !== jobId || j.state !== "running") return j;
      return {
        ...j, state: outcome,
        resultSummary: outcome === "done" ? `L${j.level} abgeschlossen (Demo-Ergebnis).` : "Fehler — wiederholbar (Demo).",
      };
    }),
  }));
  return ok(undefined);
}

export function setSourceTrust(sourceId: string, trust: SourceRecord["trust"]): Result<void> {
  if (!requireModerator().ok) return err("forbidden", "Moderator-Rolle erforderlich (Demo).");
  updateDemoState((s) => ({
    ...s,
    sources: s.sources.map((x) => (x.id === sourceId ? { ...x, trust, lastCheckedAt: new Date().toISOString().slice(0, 10) } : x)),
  }));
  return ok(undefined);
}

export function addTaxonomyEntry(kind: TaxonomyEntry["kind"], label: string): Result<TaxonomyEntry> {
  if (!requireModerator().ok) return err("forbidden", "Moderator-Rolle erforderlich (Demo).");
  if (!label.trim()) return err("validation", "Label erforderlich.");
  const entry: TaxonomyEntry = {
    id: `${kind}-${Date.now().toString(36)}`, kind, label: label.trim(),
    slug: label.trim().toLowerCase().replace(/\s+/g, "-"), usageCount: 0, state: "active",
  };
  updateDemoState((s) => ({ ...s, taxonomy: [entry, ...s.taxonomy] }));
  return ok(entry);
}

export function deprecateTaxonomy(entryId: string): Result<void> {
  if (!requireModerator().ok) return err("forbidden", "Moderator-Rolle erforderlich (Demo).");
  updateDemoState((s) => ({
    ...s,
    taxonomy: s.taxonomy.map((t) => (t.id === entryId ? { ...t, state: t.state === "active" ? "deprecated" : "active" } : t)),
  }));
  return ok(undefined);
}
