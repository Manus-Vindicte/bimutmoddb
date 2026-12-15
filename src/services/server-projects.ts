import type { VintageModSummary } from "@/contracts/vintage-moddb";
import { hasServerTag } from "./mod-quality";

// D-086: names observed in public metadata, never a registry of owners or confirmed servers.
const names = [
  { name: "Sundered Isles", prefix: "" },
  { name: "Shores of Aetheria", prefix: "Æ |" },
  { name: "WanderWorlds", prefix: "WW" },
  { name: "Crown & Coalition", prefix: "" },
  { name: "The Revived Lands", prefix: "" },
  { name: "Tábor", prefix: "CZ4" },
];

export type ProjectCandidate = {
  slug: string;
  name: string;
  members: { mod: VintageModSummary; reason: string; indirect: boolean }[];
};

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const words = (text: string) => " " + fold(text).replace(/[^\p{L}\d]+/gu, " ").trim() + " ";

function namedSource(mod: VintageModSummary, name: string) {
  const marker = words(name);
  if (words(mod.name).includes(marker)) return "Titel";
  if (words(mod.summary).includes(marker)) return "Kurzbeschreibung";
  const alias = marker.trim().replaceAll(" ", "");
  if (mod.originalUrl && alias.length >= 6 && fold(mod.alias ?? "").replace(/[-_.]/g, "").startsWith(alias)) return "ModDB-Link";
}

export function proposeProjects(pool: VintageModSummary[]): ProjectCandidate[] {
  const mods = pool.filter(mod => hasServerTag(mod.tags));
  const patterns = names.map(({ name, prefix }) => ({ name, prefix, acronym: false }));
  // A short code needs an explicit server reference and matching title.
  for (const mod of mods) {
    const code = mod.name.match(/^([A-Z][A-Z0-9]{1,5})\s/)?.[1];
    if (!code || names.some(item => fold(item.name) === fold(code)) || /^(VS|VSS|API|JSON|UI|HUD|PVP|PVE|RPG|MOD|TEST|DEV|RPC|DLL|NPC|FPS|QoL)$/i.test(code)) continue;
    if (words(mod.summary).includes(" " + fold(code) + " server ") && !patterns.some(p => p.prefix === code)) {
      patterns.push({ name: code, prefix: code, acronym: true });
    }
  }

  // New distinctive multi-word names can be discovered without adding aliases.
  for (const mod of mods) {
    const phrase = mod.summary.match(/\b(?:for|on) (?:the )?([A-Z][a-zA-Z]+(?: [A-Z][a-zA-Z]+){1,2}) [Ss]erver\b/)?.[1];
    if (!phrase || /\b(Vintage Story|Public|Private|Dedicated|Multiplayer|Official)\b/i.test(phrase)) continue;
    if (!patterns.some(p => words(p.name) === words(phrase))) patterns.push({ name: phrase, prefix: "", acronym: false });
  }

  const groups = patterns.map(({ name, prefix, acronym }) => {
    const direct = new Map<number, string>();
    const authors = new Set<string>();
    const prefixed = (mod: VintageModSummary) => prefix && (acronym
      ? mod.name.startsWith(prefix + " ")
      : mod.name.startsWith(prefix) || (prefix === "CZ4" && /^cz4/i.test(mod.name)));
    for (const mod of mods) {
      const source = acronym
        ? prefixed(mod) && words(mod.summary).includes(" " + fold(name) + " server ") && "Kurzbeschreibung"
        : namedSource(mod, name);
      if (!source) continue;
      direct.set(mod.id, source);
      if (prefixed(mod) && mod.author && mod.author !== "Unbekannt") authors.add(mod.author);
    }
    const members: ProjectCandidate["members"] = [];
    if (acronym && authors.size !== 1) return { name, slug: fold(name), members };
    for (const mod of mods) {
      const source = direct.get(mod.id);
      if (source && (!acronym || authors.has(mod.author))) {
        members.push({ mod, reason: source + " · " + name + (acronym ? " Server" : ""), indirect: false });
      } else if (prefixed(mod) && authors.has(mod.author)) {
        members.push({ mod, reason: "Gleicher Autor · Präfix „" + prefix + "“", indirect: true });
      }
    }
    return { name, slug: fold(name).replace(/[^a-z0-9]+/g, "-"), members };
  });

  // Ambiguous matches remain in the individual catalog only.
  const occurrences = new Map<number, number>();
  for (const group of groups) for (const { mod } of group.members) {
    occurrences.set(mod.id, (occurrences.get(mod.id) ?? 0) + 1);
  }
  for (const group of groups) {
    group.members = group.members.filter(({ mod }) => occurrences.get(mod.id) === 1)
      .sort((a, b) => Number(a.indirect) - Number(b.indirect) || a.mod.id - b.mod.id);
  }
  const eligible = groups.filter(group => group.members.length >= 2 && group.members.some(m => !m.indirect));
  const slugs = new Map<string, number>();
  for (const { slug } of eligible) slugs.set(slug, (slugs.get(slug) ?? 0) + 1);
  return eligible.filter(group => slugs.get(group.slug) === 1)
    .sort((a, b) => b.members.length - a.members.length || a.name.localeCompare(b.name, "de"));
}
