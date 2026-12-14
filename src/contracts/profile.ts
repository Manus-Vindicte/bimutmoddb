/** Profil-Onboarding (PT-BMD-010): Profiltyp ist KEINE Auth-Rolle. */
import { z } from "zod";

export const PROFILE_TYPES = ["user", "creator"] as const;
export type ProfileType = (typeof PROFILE_TYPES)[number];

export const PROFILE_TYPE_LABELS: Record<ProfileType, string> = {
  user: "Nutzer",
  creator: "Creator",
};

export const ProfileTypeSchema = z.enum(PROFILE_TYPES);

export interface AccountProfile {
  accountId: string;
  profileType: ProfileType;
  updatedAt: string;
}
