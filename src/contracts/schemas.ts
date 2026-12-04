/**
 * Runtime-Validierung der Kernverträge (PT Wave 0.2): zod-Schemas für
 * Fixture-Daten, damit Contracts ausführbar geprüft werden.
 */
import { z } from "zod";
import { REVIEW_REASONS } from "./review";
import { PROJECT_KINDS } from "./project";

export const ProjectSummarySchema = z.object({
  id: z.string().min(2),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(PROJECT_KINDS),
  name: z.string().min(2),
  summary: z.string().min(10),
  ownerId: z.string().min(2),
  categories: z.array(z.string()).min(1),
  tags: z.array(z.string()),
  loaders: z.array(z.string()).min(1),
  gameVersions: z.array(z.string()).min(1),
  downloads: z.number().int().nonnegative(),
  reviewCount: z.number().int().nonnegative(),
  positiveRate: z.number().min(0).max(1).nullable(),
  popularity: z.number().min(0).max(100),
  popularityNote: z.string().min(4),
  createdAt: z.string(),
  updatedAt: z.string(),
  coverHue: z.number().int().min(0).max(359),
  status: z.string(),
  license: z.string(),
});

export const ReviewSchema = z.object({
  id: z.string().min(2),
  projectId: z.string().min(2),
  authorId: z.string().min(2),
  createdAt: z.string(),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  reasons: z.array(z.enum(REVIEW_REASONS)).min(1),
  body: z.string().optional(),
  revision: z.number().int().positive(),
  edits: z.number().int().nonnegative(),
  plusOnes: z.number().int().nonnegative(),
});

export const CommunityNoteSchema = z.object({
  id: z.string().min(2),
  projectId: z.string().min(2),
  authorId: z.string().min(2),
  createdAt: z.string(),
  kind: z.enum(["correction", "compatibility", "heads_up"]),
  body: z.string().min(4),
  status: z.enum(["visible", "flagged", "withdrawn"]),
  helpful: z.number().int().nonnegative(),
});

export const UserProfileSchema = z.object({
  id: z.string().min(2),
  handle: z.string().regex(/^[a-z0-9-]+$/),
  displayName: z.string().min(2),
  kind: z.enum(["player", "creator", "team_member", "moderator"]),
  joinedAt: z.string(),
  bio: z.string().optional(),
  avatarHue: z.number().int().min(0).max(359),
});
