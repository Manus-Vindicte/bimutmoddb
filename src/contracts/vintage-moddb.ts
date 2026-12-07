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
  logo: nullableText,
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

export const VintageModReleaseSchema = z.object({
  releaseid: z.number().int().positive(),
  modversion: z.string().optional().default("Unbekannt"),
  tags: textList,
  created: nullableText,
  mainfile: nullableText,
  filename: nullableText,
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
  releases: z.array(VintageModReleaseSchema).optional().default([]),
  screenshots: z.array(VintageModScreenshotSchema).optional().default([]),
}).passthrough();

export const VintageModDetailResponseSchema = z.object({
  statuscode: z.union([z.string(), z.number()]),
  mod: VintageModDetailSchema.optional(),
}).passthrough();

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
};

export type VintageModScreenshot = {
  id: number;
  url: string | null;
  thumbnailUrl: string | null;
  fileName: string | null;
  createdAt: string | null;
};

/** Inline-Knoten der ModDB-Beschreibung (D-049); nur sichere, typisierte Tags. */
export type DescriptionInline =
  | { type: "text"; text: string }
  | { type: "strong"; children: DescriptionInline[] }
  | { type: "em"; children: DescriptionInline[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string; children: DescriptionInline[] }
  | { type: "image"; src: string; alt: string; width?: number; height?: number };

/** Block-Knoten der ModDB-Beschreibung (D-049). */
export type DescriptionBlock =
  | { type: "heading"; level: 2 | 3; children: DescriptionInline[] }
  | { type: "paragraph"; children: DescriptionInline[] }
  | { type: "list"; ordered: boolean; items: DescriptionInline[][] }
  | { type: "quote"; children: DescriptionInline[] }
  | { type: "code"; text: string }
  | { type: "divider" };

export type VintageModDetail = VintageModSummary & {
  /** Asset-Owner aus der API plus Co-Autoren von der ModDB-Seite (D-039). */
  authors: string[];
  /** Anzahl weiterer Medien auf der ModDB-Seite (Screenshots). */
  screenshotCount: number;
  screenshots: VintageModScreenshot[];
  /** Plaintext der Beschreibung fuer Analyse und Fallback (D-028). */
  descriptionText: string;
  /** Formatierte Beschreibung inkl. Bildern und Links fuer die Detailseite (D-049). */
  descriptionBlocks: DescriptionBlock[];
  releases: VintageModRelease[];
  links: { label: string; url: string }[];
  originalDescriptionAvailable: boolean;
};
