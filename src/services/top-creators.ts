/**
 * Top-Autoren aus dem gescrapten ModDB-Snapshot (D-039).
 *
 * Co-Autoren werden von den ModDB-Seiten gelesen (die API nennt nur den
 * Asset-Owner). Jeder genannte Autor bekommt die Downloads des Mods in voller
 * Hoehe gutgeschrieben - das ist eine "Credit"-Rangliste, keine Schaetzung
 * eindeutiger Spielerzahlen. Der Snapshot deckt die Top 300 Mods nach
 * Downloads ab und ist bewusst statisch (Scrapen passiert nicht pro Request).
 */
import snapshot from "@/data/moddb-authors.json";

export interface TopCreator {
  name: string;
  /** Anzahl der Mods im Snapshot, an denen der Autor beteiligt ist. */
  mods: number;
  /** Summe der Downloads dieser Mods (volle Gutschrift). */
  downloads: number;
  /** Bekanntester Mod des Autors im Snapshot. */
  topMod: string;
}

export interface CreatorSnapshotInfo {
  generatedAt: string;
  selection: string;
  scrapedMods: number;
  noPublicPage: number;
  withCoAuthors: number;
}

interface ModInput {
  name: string;
  downloads: number;
  authors: string[];
}

/** Reine Aggregation, separat testbar. */
export function aggregateCreators(mods: ModInput[]): TopCreator[] {
  const byAuthor = new Map<string, { mods: number; downloads: number; topMod: string; topDownloads: number }>();
  for (const mod of mods) {
    for (const author of new Set(mod.authors)) {
      const entry = byAuthor.get(author) ?? { mods: 0, downloads: 0, topMod: mod.name, topDownloads: -1 };
      entry.mods += 1;
      entry.downloads += mod.downloads;
      if (mod.downloads > entry.topDownloads) {
        entry.topDownloads = mod.downloads;
        entry.topMod = mod.name;
      }
      byAuthor.set(author, entry);
    }
  }
  return [...byAuthor.entries()]
    .map(([name, entry]) => ({ name, mods: entry.mods, downloads: entry.downloads, topMod: entry.topMod }))
    .sort((a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name, "de"));
}

const creators = aggregateCreators(snapshot.mods);

export function topCreators(limit = 8): TopCreator[] {
  return creators.slice(0, limit);
}

export function creatorSnapshotInfo(): CreatorSnapshotInfo {
  return {
    generatedAt: snapshot.generatedAt,
    selection: snapshot.coverage.selection,
    scrapedMods: snapshot.coverage.scrapedMods,
    noPublicPage: snapshot.coverage.noPublicPage,
    withCoAuthors: snapshot.coverage.withCoAuthors,
  };
}
