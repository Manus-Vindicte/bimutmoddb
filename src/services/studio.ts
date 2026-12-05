"use client";
/** Creator Studio: Drafts, Validierung, Publishing-Quittungen, Integrationen, Team. */
import { err, ok, type Result } from "@/contracts/common";
import type {
  Draft, DraftSectionKey, IntegrationState, LocalPackageAsset, PublishTarget, ReleaseRecord,
  ValidationReport,
} from "@/contracts/studio";
import { FIXTURE_ANALYTICS, FIXTURE_INTEGRATIONS } from "@/fixtures/registry";
import { getDemoState, updateDemoState } from "./store";

/* ---------------- Drafts ---------------- */

export function createDraft(
  name: string,
  kind: "mod" | "modpack",
  importKind: "native" | "normalized_import",
  packageAsset?: LocalPackageAsset,
): Result<Draft> {
  if (!name.trim()) return err("validation", "Name erforderlich.");
  const stamp = Date.now().toString(36);
  const draft: Draft = {
    id: `d-${stamp}`, name: name.trim(), slug: `draft-${stamp}`, kind, importKind,
    sections: (["basics", "description", "media", "releases", "legal"] as DraftSectionKey[]).map((key) => ({ key, done: false, missing: key === "basics" ? ["Name & Kategorie"] : ["offen"] })),
    completion: 0, state: "draft",
    updatedAt: new Date().toISOString().slice(0, 10), createdAt: new Date().toISOString().slice(0, 10),
    description: "", summary: "", ...(packageAsset ? { packageAsset } : {}),
  };
  updateDemoState((s) => ({ ...s, drafts: [draft, ...s.drafts] }));
  return ok(draft);
}

export function toggleSection(draftId: string, key: DraftSectionKey, done: boolean): void {
  updateDemoState((s) => ({
    ...s,
    drafts: s.drafts.map((d) => {
      if (d.id !== draftId) return d;
      const sections = d.sections.map((sec) => (sec.key === key ? { ...sec, done } : sec));
      const doneCount = sections.filter((x) => x.done).length;
      return {
        ...d, sections,
        completion: Math.round((doneCount / sections.length) * 100),
        state: doneCount === sections.length ? "ready" : d.state === "ready" ? "draft" : d.state,
      };
    }),
  }));
}

export function updateDraftText(draftId: string, patch: { summary?: string; description?: string }): void {
  updateDemoState((s) => ({
    ...s,
    drafts: s.drafts.map((d) => (d.id === draftId ? { ...d, ...patch, updatedAt: new Date().toISOString().slice(0, 10) } : d)),
  }));
}

/* ---------------- Validierung & Publishing ---------------- */

/** Deterministische Konzept-Validierung aus Draft-Zustand (keine echte Prüfung). */
export function validateDraft(draftId: string, version: string, channel: "stable" | "beta" | "alpha"): Result<ReleaseRecord> {
  const s = getDemoState();
  const d = s.drafts.find((x) => x.id === draftId);
  if (!d) return err("not_found", "Entwurf nicht gefunden.");
  if (!/^\d+\.\d+(\.\d+)?(-rc\d+|\.0)?$/.test(version)) return err("validation", "Version als x.y[.z][-rcN].");
  if (s.releases.some((r) => r.draftId === draftId && r.version === version)) {
    return err("conflict", `Version ${version} existiert für diesen Entwurf bereits.`);
  }

  const issues: ValidationReport["issues"] = [];
  const missingMedia = d.sections.find((x) => x.key === "media");
  const missingDesc = d.sections.find((x) => x.key === "description");
  const missingLegal = d.sections.find((x) => x.key === "legal");
  if (missingMedia && !missingMedia.done) issues.push({ code: "MEDIA_MISSING", severity: "error", message: "Kein Bildmaterial im Paket.", part: "media" });
  if (missingDesc && !missingDesc.done) issues.push({ code: "DESC_INCOMPLETE", severity: "warning", message: "Beschreibung unvollständig.", part: "description" });
  if (missingLegal && !missingLegal.done) issues.push({ code: "LICENSE_UNCONFIRMED", severity: "error", message: "Lizenzbestätigung fehlt.", part: "legal" });
  if (d.importKind === "normalized_import") issues.push({ code: "SCAN_UNKNOWN", severity: "info", message: "Signaturprüfung des Imports: Teilergebnis unbekannt.", part: "releases" });

  const hasError = issues.some((i) => i.severity === "error");
  const release: ReleaseRecord = {
    id: `r-${Date.now().toString(36)}`, draftId, version, channel,
    state: hasError ? "issues" : "validated",
    validation: {
      issues,
      partsOk: d.sections.filter((x) => x.done).map((x) => x.key),
      partsFailed: d.sections.filter((x) => !x.done).map((x) => x.key),
      unknown: d.importKind === "normalized_import" ? ["releases/scan"] : [],
    },
    receipts: [], htmlExportAvailable: false,
    createdAt: new Date().toISOString().slice(0, 10), updatedAt: new Date().toISOString().slice(0, 10),
  };
  updateDemoState((s2) => ({ ...s2, releases: [release, ...s2.releases] }));
  return ok(release);
}

/** Publishing je Ziel mit deterministischen Quittungen (Simulation, PT 3.3). */
export function publishRelease(releaseId: string, targets: PublishTarget[]): Result<ReleaseRecord> {
  const s = getDemoState();
  const r = s.releases.find((x) => x.id === releaseId);
  if (!r) return err("not_found", "Release nicht gefunden.");
  if (r.state === "published") return err("conflict", "Release ist bereits veröffentlicht.");
  if (r.state === "issues") return err("conflict", "Validierung unbestanden — Publishing blockiert (Demo).");

  const at = new Date().toISOString();
  const receipts = targets.map((t): ReleaseRecord["receipts"][number] => {
    if (t === "bismut-moddb") return { target: t, state: "ok", detail: `Release ${r.version} registriert (Demo-Quittung).`, at, illustrative: true };
    if (t === "github") return { target: t, state: s.integrations.find((i) => i.kind === "github")?.state === "connected" ? "ok" : "error", detail: s.integrations.find((i) => i.kind === "github")?.state === "connected" ? "Tag angelegt (Demo-Quittung)." : "GitHub nicht verbunden.", at, illustrative: true };
    return { target: t, state: "unknown", detail: "Ergebnis unbekannt — Ziel antwortete nicht (Demo).", at, illustrative: true };
  });
  const published = receipts.some((x) => x.state === "ok");
  const updated: ReleaseRecord = { ...r, receipts: [...r.receipts, ...receipts], state: published ? "published" : r.state, updatedAt: at };
  updateDemoState((s2) => ({ ...s2, releases: s2.releases.map((x) => (x.id === releaseId ? updated : x)) }));
  return ok(updated);
}

/** HTML-Export (konzeptuell): erzeugt Vorschau-Text, keine echte Datei. */
export function exportHtmlPreview(releaseId: string): Result<string> {
  const s = getDemoState();
  const r = s.releases.find((x) => x.id === releaseId);
  if (!r) return err("not_found", "Release nicht gefunden.");
  if (r.state === "issues") return err("conflict", "Export erst nach bestandener Validierung (Demo).");
  const d = s.drafts.find((x) => x.id === r.draftId);
  const html = [
    "<!doctype html>", `<title>${d?.name ?? "Projekt"} ${r.version}</title>`,
    `<h1>${d?.name ?? ""} ${r.version}</h1>`, `<p>${d?.summary ?? ""}</p>`,
    `<!-- konzeptueller Export, ${new Date().toISOString()} -->`,
  ].join("\n");
  updateDemoState((s2) => ({ ...s2, releases: s2.releases.map((x) => (x.id === releaseId ? { ...x, htmlExportAvailable: true } : x)) }));
  return ok(html);
}

/* ---------------- Integrationen ---------------- */

export function setIntegration(kind: IntegrationState["kind"], action: "connect" | "disconnect" | "retry"): Result<IntegrationState> {
  const s = getDemoState();
  const idx = s.integrations.findIndex((i) => i.kind === kind);
  if (idx < 0) return err("not_found", "Integration nicht gefunden.");
  let next = s.integrations[idx];
  if (action === "connect") next = { ...next, state: "connected", detail: "Verknüpft (Demo) — keine reale Verbindung." };
  if (action === "disconnect") next = { ...next, state: "not_connected", detail: "Verknüpfung gelöst (Demo)." };
  if (action === "retry") next = { ...next, state: "connected", detail: "Sync erfolgreich wiederholt (Demo)." };
  updateDemoState((s2) => ({ ...s2, integrations: s2.integrations.map((i, j) => (j === idx ? next : i)) }));
  return ok(next);
}

export function integrations(): IntegrationState[] {
  return getDemoState().integrations;
}

export function analyticsFor(projectId: string) {
  return FIXTURE_ANALYTICS.filter((a) => a.projectId === projectId);
}

export const DEFAULT_INTEGRATIONS = FIXTURE_INTEGRATIONS;
