/**
 * Tag- und Mod-spezifisches Fallback-Cover für Mods ohne eigenes Logo/Bild.
 * Kombiniert unseren typischen Bismut-Kristall mit zum ModDB-Tag passenden
 * Symbolen (z. B. gekreuzte Schwerter bei Combat) und farbigen Mineral-Paletten.
 */
import type { Locale } from "@/contracts/common";

export type FallbackThemeKey =
  | "combat"
  | "crafting"
  | "worldgen"
  | "farming"
  | "magic"
  | "creatures"
  | "server"
  | "utility"
  | "cosmetics"
  | "audio"
  | "transport"
  | "crystal";

export type FallbackVisualMeta = {
  theme: FallbackThemeKey;
  hue: number;
  iridescentHue: number;
  labelDe: string;
  labelEn: string;
};

const THEME_RULES: {
  key: Exclude<FallbackThemeKey, "crystal">;
  hues: readonly [number, number, number];
  shift: number;
  labelDe: string;
  labelEn: string;
  tokens: RegExp;
}[] = [
  {
    key: "combat",
    hues: [348, 6, 18],
    shift: 42,
    labelDe: "Kampf",
    labelEn: "Combat",
    tokens: /\b(combat|weapon|weapons|pvp|armor|armour|sword|swords|bow|shield|damage|defense|duel|war|battle|fight)\b/i,
  },
  {
    key: "magic",
    hues: [266, 284, 248],
    shift: 62,
    labelDe: "Magie & RPG",
    labelEn: "Magic & RPG",
    tokens: /\b(magic|alchemy|ritual|fantasy|lore|classes|rpg|arcane|necromancy|temporal|mana|spell)\b/i,
  },
  {
    key: "crafting",
    hues: [26, 36, 44],
    shift: 46,
    labelDe: "Handwerk",
    labelEn: "Crafting",
    tokens: /\b(crafting|smithing|metallurgy|forging|tools|tool|mechanics|automation|technology|building|blocks|decoration|furniture|woodworking|pottery|masonry)\b/i,
  },
  {
    key: "worldgen",
    hues: [146, 158, 132],
    shift: 50,
    labelDe: "Welt & Natur",
    labelEn: "World & Nature",
    tokens: /\b(worldgen|terrain|biome|biomes|trees|flora|nature|caves|ruins|structures|geology|ores|minerals|world)\b/i,
  },
  {
    key: "farming",
    hues: [78, 94, 54],
    shift: 48,
    labelDe: "Nahrung & Farm",
    labelEn: "Farming & Food",
    tokens: /\b(farming|food|cooking|crops|agriculture|brewing|alcohol|bakery|husbandry|beekeeping|harvest)\b/i,
  },
  {
    key: "creatures",
    hues: [316, 334, 298],
    shift: 52,
    labelDe: "Kreaturen",
    labelEn: "Creatures",
    tokens: /\b(creatures|creature|animals|animal|monsters|monster|entity|fauna|npc|wildlife|hostile|dinosaurs)\b/i,
  },
  {
    key: "server",
    hues: [172, 184, 194],
    shift: 56,
    labelDe: "Server & MP",
    labelEn: "Server & MP",
    tokens: /\b(server|multiplayer|economy|claims|landclaim|permissions|admin|chat|moderation)\b/i,
  },
  {
    key: "audio",
    hues: [164, 180, 196],
    shift: 58,
    labelDe: "Audio",
    labelEn: "Audio",
    tokens: /\b(audio|sound|sounds|music|ambience|voice)\b/i,
  },
  {
    key: "transport",
    hues: [210, 196, 224],
    shift: 44,
    labelDe: "Reisen",
    labelEn: "Transport",
    tokens: /\b(transport|vehicle|vehicles|boat|boats|sailing|airship|mount|mounts|carts|glider)\b/i,
  },
  {
    key: "cosmetics",
    hues: [332, 296, 352],
    shift: 54,
    labelDe: "Stil & Kleidung",
    labelEn: "Cosmetics",
    tokens: /\b(cosmetics|cosmetic|clothing|clothes|hats|avatar|vrm|roleplay|appearance)\b/i,
  },
  {
    key: "utility",
    hues: [204, 218, 232],
    shift: 48,
    labelDe: "Utility & UI",
    labelEn: "Utility & UI",
    tokens: /\b(utility|qol|ui|hud|map|minimap|tweak|tweaks|fix|fixes|library|api|core|dependency|performance|balance|patch)\b/i,
  },
];

const DEFAULT_HUES = [162, 198, 266, 28, 344, 138, 222, 48] as const;

export function resolveModFallbackVisual(mod: {
  id: number;
  tags?: string[];
  name?: string;
  side?: string;
}): FallbackVisualMeta {
  const tagText = (mod.tags ?? []).join(" ");
  const fallbackText = `${mod.name ?? ""} ${mod.side === "server" ? "server" : ""}`;

  for (const source of [tagText, fallbackText]) {
    const normalized = source.replace(/[-_/]/g, " ");
    for (const rule of THEME_RULES) {
      if (rule.tokens.test(normalized)) {
        const hue = rule.hues[Math.abs(mod.id) % rule.hues.length];
        return {
          theme: rule.key,
          hue,
          iridescentHue: (hue + rule.shift + (mod.id % 19)) % 360,
          labelDe: rule.labelDe,
          labelEn: rule.labelEn,
        };
      }
    }
  }

  const baseHue = DEFAULT_HUES[Math.abs(mod.id) % DEFAULT_HUES.length];
  return {
    theme: "crystal",
    hue: baseHue,
    iridescentHue: (baseHue + 52 + (mod.id % 23)) % 360,
    labelDe: "Bismut Index",
    labelEn: "Bismut Index",
  };
}

function ThemeEmblem({ theme }: { theme: FallbackThemeKey }) {
  switch (theme) {
    case "combat":
      // Gekreuzte Schwerter hinter dem Kristall
      return (
        <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.72">
          <path d="M54 66 L106 24 M106 24 L102 31 M106 24 L98 25" />
          <path d="M59 54 L66 61 M51 69 L58 62" />
          <path d="M106 66 L54 24 M54 24 L58 31 M54 24 L62 25" />
          <path d="M101 54 L94 61 M109 69 L102 62" />
        </g>
      );
    case "crafting":
      // Zahnrad & Hammer-Motiv
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.65">
          <circle cx="80" cy="45" r="24" strokeDasharray="5 5" />
          <path d="M52 25 L62 35 M49 29 L57 21" strokeWidth="2.4" />
          <path d="M108 65 L98 55 M103 69 L111 61" strokeWidth="2.4" />
        </g>
      );
    case "worldgen":
      // Berggipfel & Flora
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.68">
          <path d="M40 70 L64 34 L78 54 L94 30 L120 70 Z" />
          <path d="M58 43 L64 47 L70 43" />
          <path d="M88 39 L94 43 L100 39" />
        </g>
      );
    case "farming":
      // Halme & Blattwerk
      return (
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.7">
          <path d="M56 68 C56 48 64 34 72 26" />
          <path d="M58 50 C48 48 45 40 50 36 C55 37 59 42 58 50 Z" />
          <path d="M104 68 C104 48 96 34 88 26" />
          <path d="M102 50 C112 48 115 40 110 36 C105 37 101 42 102 50 Z" />
        </g>
      );
    case "magic":
      // Arkaner Ring & Sterne
      return (
        <g stroke="currentColor" strokeWidth="1.8" fill="none" opacity="0.72">
          <circle cx="80" cy="45" r="25" strokeDasharray="3 4" />
          <circle cx="80" cy="45" r="31" opacity="0.45" />
          <path d="M47 26 L49 31 L54 33 L49 35 L47 40 L45 35 L40 33 L45 31 Z" fill="currentColor" stroke="none" />
          <path d="M113 52 L114.5 56 L118.5 57.5 L114.5 59 L113 63 L111.5 59 L107.5 57.5 L111.5 56 Z" fill="currentColor" stroke="none" />
        </g>
      );
    case "creatures":
      // Gehörntes Wappen / Klauenbogen
      return (
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.7">
          <path d="M52 24 C46 38 48 54 60 66" />
          <path d="M108 24 C114 38 112 54 100 66" />
          <circle cx="57" cy="24" r="2" fill="currentColor" stroke="none" />
          <circle cx="103" cy="24" r="2" fill="currentColor" stroke="none" />
        </g>
      );
    case "server":
      // Hexagonaler Server-Schild & Knoten
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none" opacity="0.68">
          <path d="M80 15 L108 29 L104 59 L80 75 L56 59 L52 29 Z" />
          <circle cx="52" cy="29" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="108" cy="29" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="80" cy="75" r="2.5" fill="currentColor" stroke="none" />
        </g>
      );
    case "audio":
      // Schallwellen
      return (
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.7">
          <path d="M56 32 C49 39 49 51 56 58" />
          <path d="M49 26 C39 36 39 54 49 64" opacity="0.55" />
          <path d="M104 32 C111 39 111 51 104 58" />
          <path d="M111 26 C121 36 121 54 111 64" opacity="0.55" />
        </g>
      );
    case "transport":
      // Steuerrad / Kompassspeichen
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.66">
          <circle cx="80" cy="45" r="25" />
          <path d="M80 15 V23 M80 67 V75 M50 45 H58 M102 45 H110" />
          <path d="M59 24 L64 29 M96 61 L101 66 M101 24 L96 29 M64 61 L59 66" />
        </g>
      );
    case "cosmetics":
      // Facettierte Krone / Diamantbogen
      return (
        <g stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" fill="none" opacity="0.7">
          <path d="M54 34 L63 23 L80 31 L97 23 L106 34" />
          <path d="M54 62 Q80 73 106 62" />
        </g>
      );
    case "utility":
      // Kompass & Regler-Linien
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.68">
          <path d="M46 32 H60 M100 32 H114 M46 58 H60 M100 58 H114" />
          <circle cx="53" cy="32" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="107" cy="58" r="2.2" fill="currentColor" stroke="none" />
          <path d="M80 15 L85 24 M80 75 L75 66" />
        </g>
      );
    case "crystal":
    default:
      // Orbit-Prismen
      return (
        <g stroke="currentColor" strokeWidth="1.6" fill="none" opacity="0.55">
          <polygon points="80,15 106,30 106,60 80,75 54,60 54,30" />
        </g>
      );
  }
}

export function ModFallbackCover({
  mod,
  variant = "card",
  locale = "de",
}: {
  mod: { id: number; tags?: string[]; name?: string; side?: string };
  variant?: "card" | "icon";
  locale?: Locale;
}) {
  const visual = resolveModFallbackVisual(mod);
  const { hue, iridescentHue, theme } = visual;
  const uid = `bismut-fb-${mod.id}-${theme}-${variant}`;
  const tagLabel = locale === "en" ? visual.labelEn : visual.labelDe;
  const isIcon = variant === "icon";

  return (
    <div
      aria-hidden
      className="relative h-full w-full select-none overflow-hidden"
      style={{ color: `hsl(${iridescentHue} 78% 78%)` }}
    >
      <svg
        viewBox="0 0 160 90"
        preserveAspectRatio="xMidYMid slice"
        className="fluid-media-zoom block h-full w-full"
      >
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={`hsl(${hue} 44% 22%)`} />
            <stop offset="55%" stopColor={`hsl(${(hue + 18) % 360} 46% 16%)`} />
            <stop offset="100%" stopColor={`hsl(${(hue + 44) % 360} 50% 11%)`} />
          </linearGradient>
          <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="48%">
            <stop offset="0%" stopColor={`hsl(${iridescentHue} 82% 64%)`} stopOpacity="0.34" />
            <stop offset="100%" stopColor={`hsl(${hue} 40% 15%)`} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-crystal`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={`hsl(${iridescentHue} 86% 74%)`} />
            <stop offset="55%" stopColor={`hsl(${hue} 72% 58%)`} />
            <stop offset="100%" stopColor={`hsl(${(hue + 28) % 360} 64% 40%)`} />
          </linearGradient>
        </defs>

        <rect width="160" height="90" fill={`url(#${uid}-bg)`} />
        <rect width="160" height="90" fill={`url(#${uid}-glow)`} />

        {/* Dezentes Mineral-Raster */}
        <g stroke="white" strokeOpacity="0.06" strokeWidth="1">
          <line x1="0" y1="30" x2="160" y2="30" />
          <line x1="0" y1="60" x2="160" y2="60" />
          <line x1="40" y1="0" x2="40" y2="90" />
          <line x1="80" y1="0" x2="80" y2="90" />
          <line x1="120" y1="0" x2="120" y2="90" />
        </g>

        {/* Tag-Emblem */}
        <ThemeEmblem theme={theme} />

        {/* Bismut-Hopper-Kristall im Zentrum */}
        <g>
          {/* Äußerer Kristallkörper */}
          <polygon
            points="80,21 97,31 97,59 80,69 63,59 63,31"
            fill={`url(#${uid}-crystal)`}
            fillOpacity="0.92"
            stroke="white"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          {/* Gestufte Hopper-Terrasse */}
          <polygon
            points="80,27 91,34 91,56 80,63 69,56 69,34"
            fill={`hsl(${hue} 48% 18%)`}
            fillOpacity="0.58"
            stroke={`hsl(${iridescentHue} 90% 82%)`}
            strokeOpacity="0.65"
            strokeWidth="1"
          />
          {/* Innerer Leucht-Kern */}
          <polygon
            points="80,33 86,38 86,52 80,57 74,52 74,38"
            fill={`hsl(${iridescentHue} 88% 72%)`}
            fillOpacity="0.72"
          />
          {/* Kantenreflex */}
          <polyline
            points="63,31 80,21 97,31"
            fill="none"
            stroke="white"
            strokeOpacity="0.75"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      </svg>

      {!isIcon && (
        <span
          className="pointer-events-none absolute bottom-2 right-2 rounded-sm border px-2 py-row-xs text-fluid-3xs font-semibold uppercase tracking-wider backdrop-blur-sm"
          style={{
            backgroundColor: `hsl(${hue} 42% 14% / 0.78)`,
            borderColor: `hsl(${iridescentHue} 75% 70% / 0.35)`,
            color: `hsl(${iridescentHue} 85% 86%)`,
          }}
        >
          {tagLabel}
        </span>
      )}
    </div>
  );
}
