"use client";
/**
 * Isolierter Demo-State (PT Wave 0.3 / D-005):
 * - Versioniert, in localStorage persistiert, jederzeit zurücksetzbar.
 * - Mutationen ausschließlich über services/*-Aktionen.
 * - SSR rendert Fixture-Grundzustand; hydratisierter Store überlagert ihn.
 */
import { useEffect, useState } from "react";
import type { IdentityState } from "@/contracts/account";
import type { Appeal, IntelligenceJob, SecurityCase, SourceRecord, TaxonomyEntry } from "@/contracts/admin";
import type { ReportItem } from "@/contracts/review";
import type { CommunityNote, Review } from "@/contracts/review";
import type { Draft, IntegrationState, ReleaseRecord } from "@/contracts/studio";
import type {
  Collection, LauncherHandoff, LibraryEntry, ModpackDraft, NotificationItem,
} from "@/contracts/workspace";
import {
  FIXTURE_APPEALS, FIXTURE_DRAFTS, FIXTURE_HANDOFFS, FIXTURE_JOBS, FIXTURE_LIBRARY,
  FIXTURE_MODPACK_DRAFTS, FIXTURE_NOTIFICATIONS, FIXTURE_RELEASES, FIXTURE_REPORTS,
  FIXTURE_SECURITY_CASES, FIXTURE_SOURCES, FIXTURE_TAXONOMY_ADMIN, FIXTURE_USER_COLLECTIONS,
  DEMO_USER_ID, DEMO_CREATOR_ID,
} from "@/fixtures/registry";

export const STORE_KEY = "bismut-moddb-demo/v1";
export const STORE_VERSION = 1;

export interface DemoState {
  v: number;
  /** Review-Id -> plusOne gesetzt */
  plusOnes: Record<string, boolean>;
  follows: string[]; // userId/handle
  helpfulNotes: Record<string, boolean>;
  userReviews: Review[];
  userNotes: CommunityNote[];
  reports: ReportItem[];
  library: LibraryEntry[];
  userCollections: Collection[];
  drafts: Draft[];
  releases: ReleaseRecord[];
  integrations: IntegrationState[];
  modpackDrafts: ModpackDraft[];
  handoffs: LauncherHandoff[];
  notifications: NotificationItem[];
  identity: IdentityState;
  appeals: Appeal[];
  reportOverrides: Record<string, Pick<ReportItem, "state" | "queue">>;
  noteOverrides: Record<string, Pick<CommunityNote, "status">>;
  securityCases: SecurityCase[];
  jobs: IntelligenceJob[];
  /** Intelligence-Budget (Demo): Punkte pro Quartal. */
  intelBudget: { remaining: number; total: number };
  sources: SourceRecord[];
  taxonomy: TaxonomyEntry[];
}

export const DEFAULT_IDENTITY: IdentityState = {
  signedIn: false,
  role: "visitor",
  grants: [],
  communityEligibility: "undetermined",
};

export function initialIdentity(): IdentityState {
  // PT-BMD-028: In Produktion sind Demo-Identitaet und Demo-Schreibpfade
  // unerreichbar. Entwicklungs- und Testlaeufe behalten die lokale Persona.
  if (process.env.NODE_ENV === "production") return { ...DEFAULT_IDENTITY };
  return {
    signedIn: true,
    userId: DEMO_USER_ID,
    role: "player",
    bismutIdentity: { handle: "sammlerin-mara", displayName: "Sammlerin Mara" },
    vsLicense: { accountName: "mara@demo.invalid", state: "unverified", note: "Ticket-Simulation ausstehend" },
    moddbAuthorId: { id: "", state: "missing" },
    grants: [],
    communityEligibility: "undetermined",
  };
}

export function initialState(): DemoState {
  return {
    v: STORE_VERSION,
    plusOnes: {},
    follows: [],
    helpfulNotes: {},
    userReviews: [],
    userNotes: [],
    reports: structuredClone(FIXTURE_REPORTS),
    library: structuredClone(FIXTURE_LIBRARY),
    userCollections: structuredClone(FIXTURE_USER_COLLECTIONS),
    drafts: [],
    releases: [],
    integrations: structuredClone([
      { kind: "github", label: "GitHub", state: "connected", detail: "Repo verknüpft: Releases-Tags aktiv (Demo)." },
      { kind: "patronite", label: "Patronite", state: "not_connected", detail: "Keine Verknüpfung eingerichtet." },
      { kind: "crowdin", label: "Crowdin", state: "error", detail: "Letzter Sync fehlgeschlagen: 429 (Demo-Verhalten)." },
    ]),
    modpackDrafts: structuredClone(FIXTURE_MODPACK_DRAFTS),
    handoffs: structuredClone(FIXTURE_HANDOFFS),
    notifications: structuredClone(FIXTURE_NOTIFICATIONS),
    identity: initialIdentity(),
    appeals: structuredClone(FIXTURE_APPEALS),
    reportOverrides: {},
    noteOverrides: {},
    securityCases: structuredClone(FIXTURE_SECURITY_CASES),
    jobs: structuredClone(FIXTURE_JOBS),
    intelBudget: { remaining: 12, total: 12 },
    sources: structuredClone(FIXTURE_SOURCES),
    taxonomy: structuredClone(FIXTURE_TAXONOMY_ADMIN),
  };
}

/** Creator-Perspektive für /studio. */
export const STUDIO_IDENTITY_ID = DEMO_CREATOR_ID;

type Listener = () => void;

let state: DemoState | null = null; // null = SSR / unhydratisiert
const listeners = new Set<Listener>();

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    /* Storage voll/privat — Demo läuft dann ohne Persistenz weiter */
  }
}

export function hydrateStore(): DemoState {
  if (state) return state;
  let loaded: DemoState | null = null;
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        if (parsed?.v === STORE_VERSION) loaded = parsed;
      }
    } catch {
      loaded = null;
    }
  }
  state = loaded ?? initialState();
  return state;
}

export function getDemoState(): DemoState {
  return state ?? initialState();
}

export function isHydrated(): boolean {
  return state !== null;
}

export function updateDemoState(fn: (s: DemoState) => DemoState): void {
  if (typeof window === "undefined") return;
  hydrateStore();
  state = fn(state!);
  persist();
  listeners.forEach((l) => l());
}

export function subscribeDemoState(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function resetDemoState(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORE_KEY);
  state = null;
  hydrateStore();
  listeners.forEach((l) => l());
}

export function getSnapshot(): DemoState {
  return state ?? initialState();
}

/** React-Hook: abonniert den Demo-State (Client). */
export function useDemoState(): DemoState {
  const [snap, setSnap] = useState<DemoState>(() => hydrateStore());
  useEffect(() => subscribeDemoState(() => setSnap(getDemoState())), []);
  return snap;
}
