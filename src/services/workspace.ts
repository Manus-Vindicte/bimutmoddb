"use client";
/** Workspace: Library, Collections, Modpack-Builder, Handoffs, Notifications. */
import { err, ok, type Result } from "@/contracts/common";
import type { ConflictFlag, LauncherHandoff, ModpackDraft } from "@/contracts/workspace";
import { FIXTURE_PROJECTS, FIXTURE_PROJECTS as ALL } from "@/fixtures/registry";
import { DEMO_USER_ID } from "@/fixtures/registry";
import { getDemoState, updateDemoState } from "./store";

/* ---------------- Library ---------------- */

export function addToLibrary(projectId: string): void {
  updateDemoState((s) => {
    if (s.library.some((e) => e.projectId === projectId)) return s;
    return { ...s, library: [...s.library, { projectId, addedAt: new Date().toISOString().slice(0, 10) }] };
  });
}

export function removeFromLibrary(projectId: string): void {
  updateDemoState((s) => ({ ...s, library: s.library.filter((e) => e.projectId !== projectId) }));
}

export function togglePin(projectId: string): void {
  updateDemoState((s) => ({
    ...s,
    library: s.library.map((e) => (e.projectId === projectId ? { ...e, pinned: !e.pinned } : e)),
  }));
}

/* ---------------- Collections ---------------- */

export function createCollection(name: string, description: string, visibility: "public" | "private"): Result<unknown> {
  if (!name.trim()) return err("validation", "Name erforderlich.");
  const col = {
    id: `uc-${Date.now().toString(36)}`, slug: `meine-${Date.now().toString(36)}`,
    name: name.trim(), description: description.trim(),
    kind: "user" as const, ownerHandle: "sammlerin-mara",
    projectIds: [], visibility, createdAt: new Date().toISOString().slice(0, 10),
    updatedAt: new Date().toISOString().slice(0, 10), coverHue: (Date.now() % 360),
  };
  updateDemoState((s) => ({ ...s, userCollections: [col, ...s.userCollections] }));
  return ok(col);
}

export function collectionAddProject(colId: string, projectId: string): void {
  updateDemoState((s) => ({
    ...s,
    userCollections: s.userCollections.map((c) =>
      c.id === colId && !c.projectIds.includes(projectId)
        ? { ...c, projectIds: [...c.projectIds, projectId], updatedAt: new Date().toISOString().slice(0, 10) }
        : c),
  }));
}

export function collectionRemoveProject(colId: string, projectId: string): void {
  updateDemoState((s) => ({
    ...s,
    userCollections: s.userCollections.map((c) =>
      c.id === colId ? { ...c, projectIds: c.projectIds.filter((p) => p !== projectId) } : c),
  }));
}

/* ---------------- Modpack Builder ---------------- */

export function createModpackDraft(name: string): Result<ModpackDraft> {
  if (!name.trim()) return err("validation", "Name erforderlich.");
  const stamp = Date.now().toString(36);
  const draft: ModpackDraft = {
    id: `md-${stamp}`, name: name.trim(), slug: `entwurf-${stamp}`,
    projectIds: [], notes: "", locks: {}, updatedAt: new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString().slice(0, 10), state: "draft",
  };
  updateDemoState((s) => ({ ...s, modpackDrafts: [draft, ...s.modpackDrafts] }));
  return ok(draft);
}

export function builderAdd(draftId: string, projectId: string): void {
  updateDemoState((s) => ({
    ...s,
    modpackDrafts: s.modpackDrafts.map((d) =>
      d.id === draftId && !d.projectIds.includes(projectId)
        ? { ...d, projectIds: [...d.projectIds, projectId], updatedAt: new Date().toISOString().slice(0, 10) }
        : d),
  }));
}

export function builderRemove(draftId: string, projectId: string): void {
  updateDemoState((s) => ({
    ...s,
    modpackDrafts: s.modpackDrafts.map((d) =>
      d.id === draftId
        ? { ...d, projectIds: d.projectIds.filter((p) => p !== projectId), locks: Object.fromEntries(Object.entries(d.locks).filter(([k]) => k !== projectId)) }
        : d),
  }));
}

export function builderReorder(draftId: string, from: number, to: number): void {
  updateDemoState((s) => ({
    ...s,
    modpackDrafts: s.modpackDrafts.map((d) => {
      if (d.id !== draftId) return d;
      const arr = [...d.projectIds];
      const [moved] = arr.splice(from, 1);
      arr.splice(to, 0, moved);
      return { ...d, projectIds: arr };
    }),
  }));
}

export function builderTogglePin(draftId: string, projectId: string): void {
  updateDemoState((s) => ({
    ...s,
    modpackDrafts: s.modpackDrafts.map((d) => {
      if (d.id !== draftId) return d;
      const cur = d.locks[projectId] ?? { pinned: false };
      return { ...d, locks: { ...d.locks, [projectId]: { ...cur, pinned: !cur.pinned } } };
    }),
  }));
}

/**
 * Konflikte & Abhängigkeitszustände (deterministische Demo-Regeln):
 * - duplicate_module: Treppenbaukasten (m16) + Voxelplattformen (m3)
 * - incompatibility: Bergbau-Bohrer (m7) frisst keine Tiefenadern (m4)
 * - missing_dependency: Steinschrift (m13) braucht Ruinen & Relikte (m9) ≥ 0.7;
 *                      Bergbau-Bohrer (m7) braucht Werkbank-Automatik (m14)
 */
export function computeConflicts(draft: ModpackDraft): ConflictFlag[] {
  const ids = new Set(draft.projectIds);
  const out: ConflictFlag[] = [];
  if (ids.has("m16") && ids.has("m3")) out.push({ a: "Treppenbaukasten", b: "Voxelplattformen", kind: "duplicate_module", note: "Beide liefern Treppenformen — Modul doppelt.", severity: "warning" });
  if (ids.has("m7") && ids.has("m4")) out.push({ a: "Bergbau-Bohrer", b: "Erzvielfalt: Tiefenadern", kind: "incompatibility", note: "Bohrer baut Adern-Erzblöcke bewusst nicht ab (Design).", severity: "warning" });
  if (ids.has("m13") && !ids.has("m9")) out.push({ a: "Steinschrift", b: "Ruinen & Relikte ≥ 0.7", kind: "missing_dependency", note: "Kapitel 3 blockiert ohne Abhängigkeit.", severity: "error" });
  if (ids.has("m7") && !ids.has("m14")) out.push({ a: "Bergbau-Bohrer", b: "Werkbank-Automatik", kind: "missing_dependency", note: "Bohrer benötigt Automatik-Basis.", severity: "error" });
  return out;
}

export function builderSetStateFromConflicts(draftId: string): void {
  updateDemoState((s) => ({
    ...s,
    modpackDrafts: s.modpackDrafts.map((d) => {
      if (d.id !== draftId) return d;
      const conflicts = computeConflicts(d);
      const hasError = conflicts.some((c) => c.severity === "error");
      const hasWarn = conflicts.some((c) => c.severity === "warning");
      return { ...d, state: hasError ? "draft" : hasWarn ? "validated_with_warnings" : "ready" };
    }),
  }));
}

export function generateLockfile(draft: ModpackDraft): { entries: { projectId: string; versionId?: string; pinned: boolean }[] } {
  const ids = new Set(Object.keys(draft.locks));
  return {
    entries: draft.projectIds.map((pid) => {
      const proj = ALL.find((p) => p.id === pid);
      const lock = draft.locks[pid] ?? {};
      return {
        projectId: pid,
        versionId: ids.has(pid) && lock.pinned ? proj?.versions[0]?.id : lock.versionId,
        pinned: !!lock.pinned,
      };
    }),
  };
}

/** Launcher-Handoff simulieren (keine echte Installation — PT 3.4). */
export function simulateHandoff(draftId: string): Result<LauncherHandoff> {
  const s = getDemoState();
  const d = s.modpackDrafts.find((x) => x.id === draftId);
  if (!d) return err("not_found", "Entwurf nicht gefunden.");
  if (d.projectIds.length === 0) return err("conflict", "Leeres Paket kann nicht übergeben werden.");
  const h: LauncherHandoff = {
    id: `lh-${Date.now().toString(36)}`, modpackDraftId: draftId,
    at: new Date().toISOString(), state: "simulated",
    detail: `Handoff simuliert: ${d.projectIds.length} Einträge, ${d.projectIds.filter((p) => d.locks[p]?.pinned).length} gepinnt (Demo).`,
  };
  updateDemoState((s2) => ({
    ...s2,
    handoffs: [h, ...s2.handoffs],
    modpackDrafts: s2.modpackDrafts.map((x) => (x.id === draftId ? { ...x, state: "handoff_simulated" } : x)),
  }));
  return ok(h);
}

/* ---------------- Notifications ---------------- */

export function markNotificationRead(id: string): void {
  updateDemoState((s) => ({
    ...s,
    notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
  }));
}

export function markAllNotificationsRead(): void {
  updateDemoState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
}

export function unreadCount(): number {
  return getDemoState().notifications.filter((n) => !n.read).length;
}

/** Helper für Sichten: Projekt zu Library-Id. */
export function libraryProjects() {
  const s = getDemoState();
  return s.library
    .map((e) => ({ entry: e, project: FIXTURE_PROJECTS.find((p) => p.id === e.projectId) }))
    .filter((x): x is { entry: typeof x.entry; project: NonNullable<typeof x.project> } => !!x.project);
}

export const WORKSPACE_OWNER = DEMO_USER_ID;
