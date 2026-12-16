import { z } from "zod";

const nullableText = z.string().nullable().optional();
const textList = z.array(z.string()).optional().default([]);

export const VintageModSummarySchema = z.object({
  modid: z.number().int().positive(),
  assetid: z.number().int().nonnegative().optional().default(0),
  name: z.string().trim().min(1),
  summary: z.string().optional().default(""),
  author: z.string().optional().default("Unbekannt"),
  urlalias: nullableText,
  modidstrs: textList,
  side: z.string().optional().default("unknown"),
  type: z.string().optional().default("mod"),
  // Listen-Antwort: `logo`. Detail-Antwort: `logofile`/`logofilename` (D-054).
  logo: nullableText,
  logofile: nullableText,
  logofilename: nullableText,
  downloads: z.number().nonnegative().optional().default(0),
  follows: z.number().nonnegative().optional().default(0),
  trendingpoints: z.number().optional().default(0),
  comments: z.number().nonnegative().optional().default(0),
  tags: textList,
  lastreleased: nullableText,
});

export const VintageModListResponseSchema = z.object({
  statuscode: z.union([z.string(), z.number()]),
  mods: z.array(VintageModSummarySchema).optional().default([]),
}).passthrough();

export const VintageModTagSchema = z.object({
  tagid: z.number().int().positive(),
  name: z.string().trim().min(1),
});

export const VintageModTagsResponseSchema = z.object({
  statuscode: z.union([z.string(), z.number()]),
  tags: z.array(VintageModTagSchema).optional().default([]),
}).passthrough();

export const VintageGameVersionSchema = z.object({
  tagid: z.number().int(),
  name: z.string().trim().min(1),
});

export const VintageGameVersionsResponseSchema = z.object({
  statuscode: z.union([z.string(), z.number()]),
  gameversions: z.array(VintageGameVersionSchema).optional().default([]),
}).passthrough();

export type VintageGameVersion = {
  id: number;
  name: string;
};

export const VintageModReleaseSchema = z.object({
  releaseid: z.number().int().positive(),
  fileid: z.number().int().nonnegative().nullable().optional(),
  modversion: z.string().optional().default("Unbekannt"),
  tags: textList,
  created: nullableText,
  mainfile: nullableText,
  filename: nullableText,
  changelog: nullableText,
}).passthrough();

export const VintageModScreenshotSchema = z.object({
  fileid: z.number().int().positive(),
  mainfile: nullableText,
  filename: nullableText,
  thumbnailfilename: nullableText,
  created: nullableText,
}).passthrough();

export const VintageModDetailSchema = VintageModSummarySchema.extend({
  text: z.string().optional().default(""),
  homepageurl: nullableText,
  sourcecodeurl: nullableText,
  issuetrackerurl: nullableText,
  wikiurl: nullableText,
  created: nullableText,
  lastmodified: nullableText,
  releases: z.array(VintageModReleaseSchema).optional().default([]),
  screenshots: z.array(VintageModScreenshotSchema).optional().default([]),
  dependencies: z.array(z.unknown()).optional().default([]),
}).passthrough();

export const VintageModDetailResponseSchema = z.object({
  statuscode: z.union([z.string(), z.number()]),
  mod: VintageModDetailSchema.optional(),
}).passthrough();

export const VintageCommentSchema = z.object({
  commentid: z.number().int().positive(),
  assetid: z.number().int().nonnegative(),
  userid: z.number().int().nonnegative().optional().default(0),
  text: z.string().optional().default(""),
  created: nullableText,
  lastmodified: nullableText,
}).passthrough();

export const VintageCommentsResponseSchema = z.object({
  statuscode: z.union([z.string(), z.number()]),
  comments: z.array(VintageCommentSchema).optional().default([]),
}).passthrough();

export type VintageComment = {
  commentid: number;
  assetid: number;
  userid: number;
  text: string;
  created: string | null;
  lastmodified: string | null;
};

export type VintageModSummary = {
  id: number;
  assetId: number;
  name: string;
  summary: string;
  author: string;
  alias: string | null;
  identifiers: string[];
  side: string;
  kind: string;
  logoUrl: string | null;
  downloads: number;
  follows: number;
  trendingPoints: number;
  commentCount: number;
  tags: string[];
  lastReleased: string | null;
  /** Kanonische ModDB-Seite; null, wenn die ModDB keinen oeffentlichen Alias hat. */
  originalUrl: string | null;
};

export type VintageModRelease = {
  id: number;
  version: string;
  compatibleVersions: string[];
  createdAt: string | null;
  fileUrl: string | null;
  fileName: string | null;
  changelog: string | null;
};

export type VintageModScreenshot = {
  id: number;
  url: string | null;
  thumbnailUrl: string | null;
  fileName: string | null;
  createdAt: string | null;
};

export type VintageModDetail = VintageModSummary & {
  /** Asset-Owner aus der API plus Co-Autoren von der ModDB-Seite (D-039). */
  authors: string[];
  /** Anzahl weiterer Medien auf der ModDB-Seite (Screenshots). */
  screenshotCount: number;
  screenshots: VintageModScreenshot[];
  /** Plaintext der Beschreibung fuer Analyse und Fallback (D-028). */
  descriptionText: string;
  /**
   * Bereinigtes Roh-HTML der Originalbeschreibung (D-056). Skripte, Styles,
   * Klassen und fremde Attribute sind entfernt; Bilder zeigen auf den lokalen
   * `/media/[key]`-Proxy. Wird in `.mod-description` neu gestylt.
   */
  descriptionHtml: string;
  releases: VintageModRelease[];
  links: { label: string; url: string }[];
  originalDescriptionAvailable: boolean;
};
