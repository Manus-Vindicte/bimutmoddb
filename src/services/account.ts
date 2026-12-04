"use client";
/** Konto & Identität (Simulation) — getrennte Identitäten, Grants, Eligibility. */
import { err, ok, type Result } from "@/contracts/common";
import type { IdentityState, Role } from "@/contracts/account";
import { getDemoState, updateDemoState } from "./store";

export function login(method: "password" | "vintage_story_ticket" | "creator_demo" | "moderator_demo"): Result<IdentityState> {
  let identity: IdentityState;
  switch (method) {
    case "password":
      identity = {
        signedIn: true, userId: "u11", role: "player",
        bismutIdentity: { handle: "sammlerin-mara", displayName: "Sammlerin Mara" },
        vsLicense: { accountName: "mara@demo.invalid", state: "unverified", note: "Ticket-Simulation ausstehend" },
        moddbAuthorId: { id: "", state: "missing" },
        grants: [], communityEligibility: "undetermined",
      };
      break;
    case "vintage_story_ticket":
      identity = {
        signedIn: true, userId: "u11", role: "player",
        bismutIdentity: { handle: "sammlerin-mara", displayName: "Sammlerin Mara" },
        vsLicense: { accountName: "mara@demo.invalid", state: "verified", note: "Ticket-Simulation: bestätigt (Demo)" },
        moddbAuthorId: { id: "", state: "missing" },
        grants: [], communityEligibility: "undetermined",
      };
      break;
    case "creator_demo":
      identity = {
        signedIn: true, userId: "u1", role: "creator",
        bismutIdentity: { handle: "steinmetzin", displayName: "Adelheid Steinmetzin" },
        vsLicense: { accountName: "adelheid@demo.invalid", state: "verified", note: "Demo-Creator" },
        moddbAuthorId: { id: "AD-1180", state: "verified", proofNote: "Nachweis ev5 (illustrativ)" },
        grants: [
          { projectId: "m1", role: "owner" }, { projectId: "m9", role: "maintainer" },
          { projectId: "m4", role: "contributor" },
        ],
        communityEligibility: "eligible",
      };
      break;
    case "moderator_demo":
      identity = {
        signedIn: true, userId: "u5", role: "moderator",
        bismutIdentity: { handle: "moderatorin-grete", displayName: "Moderatorin Grete" },
        moddbAuthorId: { id: "", state: "missing" },
        grants: [], communityEligibility: "undetermined",
      };
      break;
  }
  updateDemoState((s) => ({ ...s, identity }));
  return ok(identity);
}

export function logout(): void {
  updateDemoState((s) => ({
    ...s,
    identity: {
      signedIn: false, role: "visitor" as Role, grants: [], communityEligibility: "undetermined",
    },
  }));
}

/** Lizenzierte VS-Identität verifizieren (Simulation). */
export function verifyVsLicense(): Result<IdentityState> {
  const s = getDemoState();
  if (!s.identity.signedIn) return err("forbidden", "Nicht angemeldet.");
  const identity = {
    ...s.identity,
    vsLicense: {
      accountName: s.identity.vsLicense?.accountName ?? "demo@bismut.invalid",
      state: "verified" as const,
      note: "Ticket-Simulation bestätigt (Demo) — keine reale Prüfung.",
    },
  };
  updateDemoState((s2) => ({ ...s2, identity }));
  return ok(identity);
}

/** ModDB-Autor-ID beanspruchen + Ownership-Nachweis (Simulation). */
export function claimModdbAuthor(id: string): Result<IdentityState> {
  if (!/^[A-Z]{2}-\d{3,5}$/.test(id.trim().toUpperCase())) {
    return err("validation", "Format: AD-1180 (Buchstaben-Zahlen).");
  }
  const s = getDemoState();
  const identity = {
    ...s.identity,
    moddbAuthorId: { id: id.trim().toUpperCase(), state: "claimed" as const, proofNote: undefined },
  };
  updateDemoState((s2) => ({ ...s2, identity }));
  return ok(identity);
}

export function verifyModdbOwnership(): Result<IdentityState> {
  const s = getDemoState();
  if (s.identity.moddbAuthorId?.state !== "claimed") {
    return err("conflict", "Erst beanspruchen, dann verifizieren (Demo-Ablauf).");
  }
  const identity = {
    ...s.identity,
    moddbAuthorId: {
      ...s.identity.moddbAuthorId,
      state: "verified" as const,
      proofNote: "Einmalkennung bestätigt (illustrativ, D-009).",
    },
  };
  updateDemoState((s2) => ({ ...s2, identity }));
  return ok(identity);
}

/** Projekt-Grant anfragen (Simulation; Owner-Seite nicht Teil der Demo). */
export function requestGrant(projectId: string, role: "maintainer" | "contributor"): Result<IdentityState> {
  const s = getDemoState();
  if (s.identity.grants.some((g) => g.projectId === projectId)) {
    return err("conflict", "Grant existiert bereits.");
  }
  const identity = { ...s.identity, grants: [...s.identity.grants, { projectId, role }] };
  updateDemoState((s2) => ({ ...s2, identity }));
  return ok(identity);
}

/** Community-Eligibility umschalten — offene Policy, alternative Fixtures (PT 3.1). */
export function setCommunityEligibility(v: IdentityState["communityEligibility"]): void {
  updateDemoState((s) => ({ ...s, identity: { ...s.identity, communityEligibility: v } }));
}
