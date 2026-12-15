import type { VintageModSummary } from "@/contracts/vintage-moddb";

// D-084: evidence for browsing only. Never infer installation side or compatibility.
export const serverCategories = {
  admin: "Administration",
  permissions: "Berechtigungen",
  economy: "Wirtschaft & Handel",
  claims: "Grundstücksschutz",
  performance: "Performance",
  multiplayer: "Multiplayer",
  chat: "Kommunikation",
  tools: "Server-Werkzeuge",
  content: "Serverspezifische Inhalte",
} as const;

export type ServerCategory = keyof typeof serverCategories;
export const categoryKeys = Object.keys(serverCategories) as ServerCategory[];
export type CategoryEvidence = {
  category: ServerCategory;
  source: "Tag" | "Titel" | "Kurzbeschreibung";
  match: string;
};

const rules: Record<ServerCategory, { tags: string[]; pattern?: RegExp }> = {
  admin: { tags: ["administration"], pattern: /\b(admins?(?! areas?\b)|administrators?|administration|moderation tools?|server manager|server management|ban list|bannliste)\b/i },
  permissions: { tags: ["permissions"], pattern: /\b(permissions?|whitelist(?:ing)?|allowlist|access control|player roles?|server ranks?|staff roles?|berechtigungen|zugriffsrechte)\b/i },
  economy: { tags: ["economy"], pattern: /\b(economy|currency|player shops?|auction house|marketplace|handelssystem|währung)\b/i },
  claims: { tags: ["claims"], pattern: /\b(land claims?|claims|claim protection|claim kit|claim link|claim limits?|anti[- ]?grief(?:ing)?|land protection|grundstücksschutz)\b/i },
  performance: { tags: ["optimization", "performance"], pattern: /\b(profiler|vsprofiler|profiling|server[- ]side optimizations?|server performance|tick rate|lag reduction|reduces? lag|serveroptimierung)\b/i },
  multiplayer: { tags: ["multiplayer"], pattern: /\b(multiplayer|pvp|co-op|mehrspieler|player groups?)\b/i },
  chat: { tags: ["chat"], pattern: /\b(chat(?! commands?\b)|server messages?|private messages?|discord (?:bridge|relay|integration)|matrix bridge|voice chat|chatkanäle)\b/i },
  tools: { tags: ["server tools"], pattern: /\b(server tools?|server utilities|server logs?|log backups?|world backups?|server backups?|rcon|server monitor(?:ing)?|serverwerkzeuge)\b/i },
  content: { tags: ["server-specific"] },
};

export function parseCategory(value?: string) {
  return categoryKeys.find(key => key === value);
}

export function classifyServerMod(mod: Pick<VintageModSummary, "name" | "summary" | "tags">): CategoryEvidence[] {
  const evidence: CategoryEvidence[] = [];
  const title = mod.name.replace(/([a-z])([A-Z])/g, "$1 $2");
  const tags = mod.tags.map(tag => tag.trim());
  for (const category of categoryKeys) {
    const { tags: accepted, pattern } = rules[category];
    const tag = tags.find(value => accepted.includes(value.toLowerCase()));
    if (tag) {
      evidence.push({ category, source: "Tag", match: tag });
    } else if (pattern) {
      const term = title.match(pattern) ?? mod.summary.match(pattern);
      if (term) evidence.push({ category, source: term.input === title ? "Titel" : "Kurzbeschreibung", match: term[0] });
    }
  }
  return evidence;
}
