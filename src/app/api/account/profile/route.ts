/** Sessiongeschützter Profil-Endpunkt (PT-BMD-010); Logik in services/profile-api. */
import { profileHandlers } from "@/services/profile-api";

export const runtime = "nodejs";

export const GET = profileHandlers.GET;
export const PUT = profileHandlers.PUT;
