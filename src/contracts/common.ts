/**
 * Bismut ModDB — Conceptual Contracts (PROVISIONAL)
 *
 * Der kanonische Q20-Contract-Satz war nicht verfügbar (Decision Log D-001).
 * Diese Verträge sind abgeleitete Konzeptverträge: stabil genug für die
 * konzeptuelle Website, ausdrücklich vorläufig gegenüber späteren
 * kanonischen Verträgen. Mock- und künftige Live-Adapter teilen genau
 * diese Schnittstelle.
 */
import { z } from "zod";

export const Locale = z.enum(["de", "en"]);
export type Locale = z.infer<typeof Locale>;

export type ThemeChoice = "light" | "dark" | "system";
export type Density = "compact" | "balanced" | "comfortable";

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ApiError {
  code:
    | "not_found"
    | "conflict"
    | "forbidden"
    | "validation"
    | "unavailable"
    | "rate_limited"
    | "budget_blocked"
    | "unknown";
  message: string;
  retryAfterSeconds?: number;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const err = (
  code: ApiError["code"],
  message: string,
  extra?: { retryAfterSeconds?: number },
): Result<never> => ({
  ok: false,
  error: extra?.retryAfterSeconds !== undefined
    ? { code, message, retryAfterSeconds: extra.retryAfterSeconds }
    : { code, message },
});

/** Feature-/Modul-Fähigkeit eines Projekts oder Systems. */
export type CapabilityState =
  | "available"
  | "missing"
  | "pending"
  | "blocked"
  | "not_assessed";

export interface Capability {
  key: string;
  state: CapabilityState;
  note?: string;
}

/** Revision einer Entität (optimistische Synchronisation, konzeptuell). */
export interface Revision {
  revision: number;
  updatedAt: string; // ISO 8601
}

export const IsoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}Z)?$/, "ISO date expected");
