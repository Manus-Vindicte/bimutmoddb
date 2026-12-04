/** Identität & Konto (Simulation). PROVISIONAL (D-001). */

export type Role = "visitor" | "player" | "creator" | "moderator";

export interface IdentityState {
  signedIn: boolean;
  userId?: string;
  role: Role;
  bismutIdentity?: { handle: string; displayName: string };
  /** Lizenzierte Vintage-Story-Identität (getrennt von Bismut-Identität). */
  vsLicense?: {
    accountName: string;
    state: "verified" | "unverified" | "missing";
    note?: string;
  };
  /** ModDB-Autor-ID mit Ownership-Nachweis (getrennt von o. g.). */
  moddbAuthorId?: {
    id: string;
    state: "claimed" | "verified" | "missing";
    proofNote?: string;
  };
  grants: { projectId: string; role: "owner" | "maintainer" | "contributor" }[];
  /** Community-Eligibility ist ungeklärt (PT Wave 3.1) → alternative Fixtures. */
  communityEligibility: "eligible" | "undetermined" | "ineligible";
}

export interface LoginSimulation {
  method: "password" | "vintage_story_ticket" | "guest";
  note: string;
  illustrative: true;
}
