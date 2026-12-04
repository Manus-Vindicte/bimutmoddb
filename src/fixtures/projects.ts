/**
 * Projekt-Fixtures (Mods, Modpacks, Collections) — ausschließlich fiktiv.
 * Deterministisch: keine Zufallswerte; Cover-Hue aus Slug (D-006).
 */
import type {
  ProjectDetail, ProjectKind, ProjectSummary, DependencyRef, GalleryItem,
  ProjectVersion, SourceLink, ExternalLink, Capability, IntelligenceSummary,
} from "@/contracts/project";
import type { CommunityNote, Review } from "@/contracts/review";
import { FIXTURE_USERS, hueFromSlug } from "./people";
import { computePopularity } from "./ranking";
import { FIXTURE_CATEGORIES, TAXONOMY_LABEL } from "./taxonomy";

const MAX_DOWNLOADS = 240000;
const MIN_REVIEWS = 8;

interface ModSeed {
  id: string; slug: string; name: string; summary: string; ownerId: string; teamId?: string;
  categories: string[]; tags?: string[]; loaders?: string[]; gameVersions?: string[];
  downloads: number; reviewCount: number; positiveRate: number | null;
  createdAt: string; updatedAt: string; license?: string;
  description: string[];
  versions: Array<Pick<ProjectVersion, "version" | "channel" | "changelog"> & { at: string; size?: string; loader?: string; gv?: string[] }>;
  deps: DependencyRef[];
  gallery?: GalleryItem[];
  sources?: SourceLink[];
  capabilities?: Capability[];
  intelligence?: IntelligenceSummary;
  external?: ExternalLink[];
  status?: ProjectSummary["status"];
  readmeMissing?: boolean;
}

function versionsOf(m: ModSeed, id: string): ProjectVersion[] {
  return m.versions.map((v, i) => ({
    id: `${id}-v${i + 1}`,
    projectId: id,
    version: v.version,
    channel: v.channel,
    changelog: v.changelog,
    loader: v.loader,
    gameVersions: v.gv ?? ["1.21.5", "1.21.4"],
    downloadSize: v.size ?? "1,2 MB",
    createdAt: v.at,
    revision: m.versions.length - i,
    updatedAt: v.at,
  }));
}

function reviewHue(rating: number): number { return rating >= 4 ? 140 : rating === 3 ? 45 : 8; }

function buildMod(seed: ModSeed): ProjectDetail {
  const versions = versionsOf(seed, seed.id);
  const deps = seed.deps;
  const gallery: GalleryItem[] = seed.gallery ?? [
    { id: `${seed.id}-g1`, caption: "Ingame-Aufnahme (Demo-Rendite)" },
    { id: `${seed.id}-g2`, caption: "Objektdetail" },
  ];
  const sources: SourceLink[] = seed.sources ?? [
    { id: `${seed.id}-s1`, label: "Quellcode (Demo-Verweis)", kind: "github", url: "https://example.invalid/fixture", verified: true },
  ];
  const capabilities: Capability[] = seed.capabilities ?? [
    { key: "server_side", state: "available" },
    { key: "client_side", state: "available" },
    { key: "multiplayer", state: "available" },
  ];
  const intelligence: IntelligenceSummary = seed.intelligence ?? {
    level: 1, state: "done", assessedAt: seed.updatedAt,
    notes: ["Metadaten-Konsistenz geprüft (L1)."], illustrative: true,
  };
  const external: ExternalLink[] = seed.external ?? [
    { label: "Handbuch", kind: "wiki", state: "available" },
    { label: "Fehlermeldungen", kind: "issues", state: "available" },
  ];
  if (seed.readmeMissing) external.push({ label: "Readme/Handbuch", kind: "wiki", state: "missing" });

  const reviews = REVIEW_FIXTURES.filter((r) => r.projectId === seed.id);
  const notes = NOTE_FIXTURES.filter((n) => n.projectId === seed.id);
  const pop = computePopularity({
    downloads: seed.downloads, reviewCount: seed.reviewCount,
    positiveRate: seed.positiveRate, minReviews: MIN_REVIEWS, maxDownloads: MAX_DOWNLOADS,
  });

  const summary: ProjectSummary = {
    id: seed.id, slug: seed.slug, kind: "mod", name: seed.name, summary: seed.summary,
    ownerId: seed.ownerId, teamId: seed.teamId,
    categories: seed.categories, tags: seed.tags ?? [], loaders: seed.loaders ?? ["Vanilla", "Bismut Loader"],
    gameVersions: seed.gameVersions ?? ["1.21.5", "1.21.4", "1.20.12"],
    downloads: seed.downloads, reviewCount: seed.reviewCount, positiveRate: seed.positiveRate,
    popularity: pop.popularity, popularityNote: pop.note,
    createdAt: seed.createdAt, updatedAt: seed.updatedAt,
    coverHue: hueFromSlug(seed.slug),
    status: seed.status ?? "published", license: seed.license ?? "MIT (Demo-Angabe)",
  };

  return {
    ...summary, revision: versions.length, updatedAt: seed.updatedAt,
    description: seed.description,
    versions, dependencies: deps, gallery, sources, capabilities, intelligence,
    externalLinks: external, reviewThread: reviews, notes,
    readmeState: seed.readmeMissing ? "missing" : "available",
  };
}

/* ------------------------------------------------------------------ */
/* Reviews & Notes (vorne definiert, damit Detail-Build sie einbindet) */

export const REVIEW_FIXTURES: Review[] = [
  { id: "rv1", projectId: "m1", authorId: "u2", createdAt: "2026-09-14", rating: 5, reasons: ["works", "quality"], body: "Lichtdauer und Hackerl sind endlich sinnvoll. Läuft stabil auf dem Server.", revision: 1, edits: 0, plusOnes: 12 },
  { id: "rv2", projectId: "m1", authorId: "u11", createdAt: "2026-10-02", rating: 4, reasons: ["works"], body: "Toll, aber das Rezept ist teuer.", revision: 2, edits: 1, plusOnes: 5, creatorReply: { body: "Rezept-Balance prüfen wir im nächsten Release.", createdAt: "2026-10-03" } },
  { id: "rv3", projectId: "m1", authorId: "u12", createdAt: "2026-11-10", rating: 2, reasons: ["docs"], body: "Handbuch fehlt für die Glühmodi.", revision: 1, edits: 0, plusOnes: 3 },
  { id: "rv4", projectId: "m2", authorId: "u8", createdAt: "2026-08-20", rating: 5, reasons: ["quality", "support"], body: "Ackerfee antwortet innerhalb eines Tages. Fruchterträge sind fair.", revision: 1, edits: 0, plusOnes: 9 },
  { id: "rv5", projectId: "m2", authorId: "u6", createdAt: "2026-09-30", rating: 3, reasons: ["performance"], body: "Große Felder können FPS kosten.", revision: 1, edits: 0, plusOnes: 2 },
  { id: "rv6", projectId: "m4", authorId: "u10", createdAt: "2026-10-15", rating: 5, reasons: ["works", "docs"], body: "Tiefenadern machen Minenbau wieder spannend.", revision: 1, edits: 0, plusOnes: 7 },
  { id: "rv7", projectId: "m5", authorId: "u2", createdAt: "2026-07-11", rating: 4, reasons: ["works"], revision: 1, edits: 0, plusOnes: 4 },
  { id: "rv8", projectId: "m6", authorId: "u3", createdAt: "2026-11-05", rating: 5, reasons: ["quality"], body: "Wetter sieht fantastisch aus.", revision: 1, edits: 0, plusOnes: 6 },
  { id: "rv9", projectId: "m7", authorId: "u1", createdAt: "2026-09-01", rating: 3, reasons: ["fair_terms"], body: "Nutzungsbedingungen sind okay, aber Debug-Logging ist laut.", revision: 1, edits: 0, plusOnes: 1 },
  { id: "rv10", projectId: "m9", authorId: "u11", createdAt: "2026-10-28", rating: 5, reasons: ["quality", "support"], body: "Ruinen sind handgebaut, fühlbar.", revision: 1, edits: 0, plusOnes: 8 },
  { id: "rv11", projectId: "m12", authorId: "u2", createdAt: "2026-11-18", rating: 4, reasons: ["works"], revision: 1, edits: 0, plusOnes: 3 },
  { id: "rv12", projectId: "m13", authorId: "u12", createdAt: "2026-11-22", rating: 1, reasons: ["works", "support"], body: "Quests blockieren bei mir die Story-Kapitel.", revision: 1, edits: 0, plusOnes: 2 },
  { id: "rv13", projectId: "p1", authorId: "u6", createdAt: "2026-10-10", rating: 5, reasons: ["works", "docs"], body: "Stimmiges Überlebenspaket, Lockfile nachvollziehbar.", revision: 1, edits: 0, plusOnes: 10 },
  { id: "rv14", projectId: "p2", authorId: "u9", createdAt: "2026-10-25", rating: 4, reasons: ["quality"], revision: 1, edits: 0, plusOnes: 4 },
  { id: "rv15", projectId: "p3", authorId: "u2", createdAt: "2026-11-30", rating: 2, reasons: ["performance"], body: "Zu viel Maschinenpark für alte Rechner.", revision: 1, edits: 0, plusOnes: 1 },
  { id: "rv16", projectId: "c1", authorId: "u3", createdAt: "2026-11-12", rating: 5, reasons: ["quality"], body: "Gute Kuratierung, sinnvolle Reihenfolge.", revision: 1, edits: 0, plusOnes: 5 },
  { id: "rv17", projectId: "m16", authorId: "u9", createdAt: "2026-09-21", rating: 4, reasons: ["works"], revision: 1, edits: 0, plusOnes: 2 },
  { id: "rv18", projectId: "m17", authorId: "u12", createdAt: "2026-10-05", rating: 4, reasons: ["works", "fair_terms"], body: "Balance-Beschreibung hält, was sie verspricht.", revision: 1, edits: 0, plusOnes: 6 },
];

export const NOTE_FIXTURES: CommunityNote[] = [
  { id: "cn1", projectId: "m1", authorId: "u3", createdAt: "2026-10-20", kind: "compatibility", body: "Läuft mit Wetterwerk 0.9 ohne Konflikt; gemeinsam getestet.", status: "visible", helpful: 4 },
  { id: "cn2", projectId: "m1", authorId: "u2", createdAt: "2026-11-01", kind: "heads_up", body: "Ab 1.21.4 ändert sich der Lampenschirm-Rezept-Slot.", status: "visible", helpful: 7 },
  { id: "cn3", projectId: "m2", authorId: "u12", createdAt: "2026-11-15", kind: "correction", body: "Im Changelog 1.4 heißt es 'Erbsen', gemeint sind 'Bohnen'.", status: "visible", helpful: 2 },
  { id: "cn4", projectId: "m4", authorId: "u6", createdAt: "2026-11-19", kind: "compatibility", body: "Bohrer der Werkzeugwerkstatt bricht Erzadern nicht ab — gewollt.", status: "visible", helpful: 5 },
  { id: "cn5", projectId: "m7", authorId: "u11", createdAt: "2026-10-30", kind: "heads_up", body: "Bohrer dröhnt im Mehrspielermodus für Nachbarn hörbar.", status: "flagged", helpful: 1 },
  { id: "cn6", projectId: "m13", authorId: "u8", createdAt: "2026-11-25", kind: "correction", body: "Kapitel 3 benötigt Ruinen & Relikte ab 0.7.", status: "visible", helpful: 6 },
  { id: "cn7", projectId: "p1", authorId: "u9", createdAt: "2026-11-08", kind: "compatibility", body: "Lockfile 1.2.0 mit Bismut Launcher 0.9 getestet.", status: "visible", helpful: 3 },
  { id: "cn8", projectId: "m18", authorId: "u7", createdAt: "2026-11-28", kind: "heads_up", body: "Minimap deaktiviert sich bewusst in Dungeons.", status: "visible", helpful: 2 },
  { id: "cn9", projectId: "m5", authorId: "u1", createdAt: "2026-11-02", kind: "compatibility", body: "Karawanen-Wegfindung mit Erzvielfalt ungetestet.", status: "withdrawn", helpful: 0 },
];

/* ------------------------------------------------------------------ */
/* Mods                                                                */

const MOD_SEEDS: ModSeed[] = [
  {
    id: "m1", slug: "grubenlampe-plus", name: "Grubenlampe Plus",
    summary: "Wiederaufladbare Grubenlampen mit Hackerl und Lichtmodi.",
    ownerId: "u1", teamId: "t1",
    categories: ["cat-lighting", "cat-qol"], tags: ["tag-coop"],
    downloads: 184300, reviewCount: 41, positiveRate: 0.87,
    createdAt: "2025-03-15", updatedAt: "2026-11-19",
    description: [
      "Grubenlampe Plus ergänzt tragbare Lichtquellen mit nachvollziehbarer Energiebalance: Die Lampe wird an der Werkbank aufgeladen, verbraucht im Dunkeln Ladung und dimmt sanft ab.",
      "Ein Hackerl lässt die Lampe an Wänden platzieren; drei Lichtmodi (Sparsam, Normal, Flutlicht) decken Bergwerk, Hof und Nachtwache ab.",
      "Konzipiert für Server: Alle Zustände sind serverautorisativ, Client schätzt nur.",
    ],
    versions: [
      { version: "1.6.0", channel: "stable", changelog: "Lichtmodi, Hackerl-Platzierung, Ladesound leiser.", at: "2026-11-19" },
      { version: "1.5.2", channel: "stable", changelog: "Fix: Lampe erlischt bei Weltwechsel.", at: "2026-09-30" },
      { version: "1.5.0", channel: "beta", changelog: "Neue Flutlicht-Optik.", at: "2026-08-14" },
    ],
    deps: [
      { name: "Wetterwerk", kind: "optional", projectId: "m6", versionRange: "≥ 0.9", note: "Regen dämpft Flutlicht" },
      { name: "Bismut Loader", kind: "required", versionRange: "≥ 0.8" },
    ],
    sources: [
      { id: "m1-s1", label: "GitHub (Demo-Verweis)", kind: "github", url: "https://example.invalid/grubenlampe", verified: true },
      { id: "m1-s2", label: "Diskussionsforum", kind: "forum", url: "https://example.invalid/forum/grubenlampe", verified: false },
    ],
    intelligence: { level: 3, state: "done", assessedAt: "2026-11-20", notes: ["L1 Metadaten ok.", "L2 Netzwerkpfade: keine.", "L3 Freigaben konsistent."], illustrative: true },
  },
  {
    id: "m2", slug: "erweiterte-landwirtschaft", name: "Erweiterte Landwirtschaft",
    summary: "Fruchtfolgen, Gewächshäuser und saisonale Erträge.",
    ownerId: "u4", teamId: "t2",
    categories: ["cat-farming"], tags: ["tag-coop", "tag-server"],
    downloads: 96700, reviewCount: 18, positiveRate: 0.78,
    createdAt: "2025-02-01", updatedAt: "2026-10-27",
    description: [
      "Erweiterte Landwirtschaft führt Fruchtfolgen ein: Monokultur erschöpft Böden, Mischkultur baut sie auf.",
      "Gewächshäuser verlängern die Saison; der Kalender zeigt Aussaattage je Klima.",
    ],
    versions: [
      { version: "1.4.1", channel: "stable", changelog: "Bohnen-Korrektur im Changelog.", at: "2026-10-27" },
      { version: "1.4.0", channel: "stable", changelog: "Gewächshäuser.", at: "2026-08-02" },
    ],
    deps: [{ name: "Bienen & Brut", kind: "optional", projectId: "m8", note: "Bestäubung" }],
    capabilities: [{ key: "server_side", state: "available" }, { key: "client_side", state: "missing", note: "kein Client-Teil nötig" }],
  },
  {
    id: "m3", slug: "voxelplattformen", name: "Voxelplattformen",
    summary: "Formbare Plattformen und Kanten für Bauten.",
    ownerId: "u9",
    categories: ["cat-building"], tags: ["tag-client"],
    loaders: ["Vanilla"],
    downloads: 41200, reviewCount: 6, positiveRate: null,
    createdAt: "2025-08-11", updatedAt: "2026-09-17",
    description: ["Voxelplattformen erlaubt halbfreie Plattformformen mit sauberen Kanten.", "Client-only, serverseitig nicht erforderlich."],
    versions: [{ version: "0.9.3", channel: "stable", changelog: "Kanten-Fix an Sockeln.", at: "2026-09-17" }],
    deps: [],
    capabilities: [{ key: "server_side", state: "missing" }, { key: "client_side", state: "available" }],
  },
  {
    id: "m4", slug: "erzvielfalt-tiefenadern", name: "Erzvielfalt: Tiefenadern",
    summary: "Adernförmige Erzlager in der Tiefe mit Erkundungsreiz.",
    ownerId: "u10", teamId: "t1",
    categories: ["cat-worldgen", "cat-lib"], tags: ["tag-server"],
    downloads: 74800, reviewCount: 12, positiveRate: 0.92,
    createdAt: "2025-09-20", updatedAt: "2026-11-21",
    description: ["Tiefenadern ersetzt Zufallsadern durch geologisch plausible Adernzüge.", "Enthält eine kleine Bibliothek für Weltgen-Adern, die andere Projekte nutzen können."],
    versions: [
      { version: "0.7.1", channel: "stable", changelog: "Adern in Schieferlagern korrigiert.", at: "2026-11-21" },
      { version: "0.7.0", channel: "stable", changelog: "Neue Tiefenschicht.", at: "2026-10-01" },
    ],
    deps: [],
    intelligence: { level: 2, state: "partial", assessedAt: "2026-11-22", notes: ["L2 abgeschlossen; L3 wegen Weltgen-Menge noch offen."], illustrative: true },
  },
  {
    id: "m5", slug: "karawanen", name: "Karawanen",
    summary: "Wanderhändler mit Routen, Lagerplätzen und Tausch.",
    ownerId: "u6", teamId: "t3",
    categories: ["cat-economy", "cat-adventure"], tags: ["tag-server"],
    downloads: 58900, reviewCount: 9, positiveRate: 0.66,
    createdAt: "2025-07-04", updatedAt: "2026-11-02",
    description: ["Karawanen bringen periodische Wanderhändler mit Routenplan.", "Lagerplätze sind konfigurierbar; Tauschpreise serverseitig autorisiert."],
    versions: [
      { version: "0.9.0", channel: "stable", changelog: "Routenplan-UI.", at: "2026-11-02" },
      { version: "0.8.4", channel: "beta", changelog: "Wegfindungs-Fix.", at: "2026-10-11" },
    ],
    deps: [{ name: "Erzvielfalt: Tiefenadern", kind: "optional", projectId: "m4", note: "Adern-Routen ungetestet" }],
  },
  {
    id: "m6", slug: "wetterwerk", name: "Wetterwerk",
    summary: "Wetterfronten, Wind und saisonale Stürme.",
    ownerId: "u4", teamId: "t2",
    categories: ["cat-worldgen"], tags: ["tag-client", "tag-server"],
    downloads: 132500, reviewCount: 27, positiveRate: 0.85,
    createdAt: "2025-04-18", updatedAt: "2026-11-27",
    description: ["Wetterwerk zieht Wetterfronten über die Karte mit Windrichtung und Intensität.", "Serverautorisativ, Optik clientseitig."],
    versions: [
      { version: "0.9.0", channel: "stable", changelog: "Windrichtung kompassgenau.", at: "2026-11-27" },
      { version: "0.8.2", channel: "stable", changelog: "Sturmschaden gedämpft.", at: "2026-09-12" },
    ],
    deps: [],
  },
  {
    id: "m7", slug: "bergbau-bohrer", name: "Bergbau-Bohrer",
    summary: "Motorisierter Tunnelbohrer mit Lärm- und Verschleißbalance.",
    ownerId: "u6", teamId: "t3",
    categories: ["cat-machinery"], tags: ["tag-server"],
    downloads: 51200, reviewCount: 14, positiveRate: 0.71,
    createdAt: "2025-06-30", updatedAt: "2026-10-20",
    description: ["Der Bohrer frisst sich in Schichten, verbraucht Verschleißteile und dröhnt hörbar.", "Nicht kompatibel mit Adern-Erzblöcken (bewusst)."],
    versions: [
      { version: "1.2.0", channel: "stable", changelog: "Verschleißkurve.", at: "2026-10-20" },
      { version: "1.1.5", channel: "alpha", changelog: "Lärmdämpfung experimentell.", at: "2026-09-04" },
    ],
    deps: [{ name: "Werkbank-Automatik", kind: "required", projectId: "m14", versionRange: "≥ 0.5" }],
    capabilities: [{ key: "server_side", state: "available" }, { key: "client_side", state: "missing" }, { key: "multiplayer", state: "pending", note: "Lärmsync in Arbeit" }],
  },
  {
    id: "m8", slug: "bienen-brut", name: "Bienen & Brut",
    summary: "Völker, Brutstadien und Honigsorten nach Biomen.",
    ownerId: "u8", teamId: "t2",
    categories: ["cat-farming"], tags: [],
    downloads: 63400, reviewCount: 11, positiveRate: 0.82,
    createdAt: "2025-07-12", updatedAt: "2026-11-05",
    description: ["Bienen & Brut modelliert Völker mit Brutstadien und Biom-Honigsorten.", "Schwarmzeit und Rauchverhalten sind beobachtbar."],
    versions: [{ version: "1.1.2", channel: "stable", changelog: "Schwarmzeit-Kalender.", at: "2026-11-05" }],
    deps: [{ name: "Erweiterte Landwirtschaft", kind: "optional", projectId: "m2", note: "Bestäubungsbonus" }],
  },
  {
    id: "m9", slug: "ruinen-relikte", name: "Ruinen & Relikte",
    summary: "Handgebaute Ruinen mit Lore-Fragmenten.",
    ownerId: "u3", teamId: "t1",
    categories: ["cat-worldgen", "cat-adventure"], tags: ["tag-story", "tag-server"],
    downloads: 88900, reviewCount: 16, positiveRate: 0.94,
    createdAt: "2025-05-05", updatedAt: "2026-11-14",
    description: ["Ruinen & Relikte setzt handgebaute Ruinen in Weltgen, erzählt über Relikte.", "Deutsche und englische Lore-Texte inklusive."],
    versions: [
      { version: "0.7.0", channel: "stable", changelog: "Kapitel 3 Lore.", at: "2026-11-14" },
      { version: "0.6.4", channel: "stable", changelog: "Dungeon-Einstieg sichtbarer.", at: "2026-10-09" },
    ],
    deps: [{ name: "Steinschrift", kind: "optional", projectId: "m13", note: "Quest-Anker" }],
    intelligence: { level: 1, state: "done", assessedAt: "2026-11-15", notes: ["L1 Metadaten ok."], illustrative: true },
  },
  {
    id: "m10", slug: "sattlerei", name: "Sattlerei",
    summary: "Reittier-Ausrüstung, Sättel und Packsäcke.",
    ownerId: "u9",
    categories: ["cat-economy"], loaders: ["Vanilla", "Stonebridge"],
    downloads: 22400, reviewCount: 3, positiveRate: null,
    createdAt: "2025-10-15", updatedAt: "2026-08-30",
    description: ["Die Sattlerei erweitert Reittiere um Ausrüstungslätze.", "Cold-Start-Projekt: erst drei Reviews."],
    versions: [{ version: "0.3.1", channel: "beta", changelog: "Packsack-Rezept.", at: "2026-08-30" }],
    deps: [],
    capabilities: [{ key: "server_side", state: "available" }, { key: "multiplayer", state: "missing", note: "Sync ungetestet" }],
    intelligence: { level: 0, state: "not_assessed", notes: ["Noch nicht im Analyseplan."], illustrative: true },
  },
  {
    id: "m11", slug: "karts-karren", name: "Karts & Karren",
    summary: "Fahrbarer Untersatz: Karren, Schienen-Karts, Antrieb.",
    ownerId: "u6", teamId: "t3",
    categories: ["cat-machinery", "cat-qol"],
    downloads: 33100, reviewCount: 5, positiveRate: 0.6,
    createdAt: "2025-09-02", updatedAt: "2026-10-02",
    description: ["Karts & Karren fügt ziehbare Karren und Schienen-Karts hinzu.", "Antrieb über Kurbel oder Bohrermotor."],
    versions: [{ version: "0.5.0", channel: "stable", changelog: "Kurbelantrieb.", at: "2026-10-02" }],
    deps: [{ name: "Bergbau-Bohrer", kind: "optional", projectId: "m7" }],
  },
  {
    id: "m12", slug: "flussfischerei", name: "Flussfischerei",
    summary: "Flussbewohnende Fische, Köder und Fangjournale.",
    ownerId: "u7",
    categories: ["cat-adventure"],
    downloads: 27800, reviewCount: 4, positiveRate: 0.75,
    createdAt: "2025-11-08", updatedAt: "2026-11-18",
    description: ["Flussfischerei bringt strömungsbewusste Fische mit Journal.", "Köder je Jahreszeit."],
    versions: [{ version: "0.4.2", channel: "stable", changelog: "Journal-Seiten.", at: "2026-11-18" }],
    deps: [],
  },
  {
    id: "m13", slug: "steinschrift", name: "Steinschrift",
    summary: "Quest- und Story-Anker mit steingegrabenen Texten.",
    ownerId: "u3",
    categories: ["cat-adventure"], tags: ["tag-story"],
    downloads: 45600, reviewCount: 10, positiveRate: 0.5,
    createdAt: "2025-04-25", updatedAt: "2026-11-25",
    description: ["Steinschrift verankert Kapitel-Storys in Weltobjekten.", "Benötigt ab Kapitel 3 Ruinen & Relikte 0.7 (siehe Community-Note)."],
    versions: [
      { version: "1.3.0", channel: "stable", changelog: "Kapitel 4-Anker.", at: "2026-11-25" },
      { version: "1.2.7", channel: "stable", changelog: "Kapitelblockade bei fehlender Abhängigkeit behoben.", at: "2026-11-26" },
    ],
    deps: [{ name: "Ruinen & Relikte", kind: "required", projectId: "m9", versionRange: "≥ 0.7" }],
  },
  {
    id: "m14", slug: "werkbank-automatik", name: "Werkbank-Automatik",
    summary: "Rezept-Serienfertigung an Werkbänken, sanft automatisiert.",
    ownerId: "u6", teamId: "t3",
    categories: ["cat-machinery", "cat-lib"], tags: ["tag-performance"],
    downloads: 71200, reviewCount: 19, positiveRate: 0.79,
    createdAt: "2025-06-15", updatedAt: "2026-11-09",
    description: ["Werkbank-Automatik kettet Rezepte ohne Vollautomatisierung.", "Auch als Bibliothek für Maschinen-Projekte in Nutzung."],
    versions: [{ version: "0.5.4", channel: "stable", changelog: "Serienfertigung-Stapelgrenze.", at: "2026-11-09" }],
    deps: [],
  },
  {
    id: "m15", slug: "glasblaserei", name: "Glasbläserei",
    summary: "Geblasene Gläser, Ornamente und Farböfen.",
    ownerId: "u9",
    categories: ["cat-building"],
    downloads: 19800, reviewCount: 2, positiveRate: null,
    createdAt: "2025-12-01", updatedAt: "2026-10-14",
    description: ["Glasbläserei ergänzt handgeblasene Glasformen.", "Cold-Start: zwei Reviews."],
    versions: [{ version: "0.2.0", channel: "alpha", changelog: "Farböfen.", at: "2026-10-14" }],
    deps: [],
    intelligence: { level: 0, state: "not_assessed", notes: [], illustrative: true },
  },
  {
    id: "m16", slug: "treppenbaukasten", name: "Treppenbaukasten",
    summary: "Treppen, Podeste und Geländer aus allen Holzarten.",
    ownerId: "u9",
    categories: ["cat-building"],
    downloads: 36900, reviewCount: 7, positiveRate: 0.86,
    createdAt: "2025-08-20", updatedAt: "2026-09-21",
    description: ["Treppenbaukasten zerlegt Treppen in Bausteine.", "Geländer folgen Geländeverlauf."],
    versions: [{ version: "1.0.2", channel: "stable", changelog: "Geländer-Ecken.", at: "2026-09-21" }],
    deps: [],
  },
  {
    id: "m17", slug: "nachtwache", name: "Nachtwache",
    summary: "Nachtaktive Kreaturen mit einstellbarer Balance.",
    ownerId: "u3", teamId: "t1",
    categories: ["cat-adventure"], tags: ["tag-server", "tag-hardcore"],
    downloads: 61700, reviewCount: 13, positiveRate: 0.69,
    createdAt: "2025-03-28", updatedAt: "2026-10-05",
    description: ["Nachtwache zieht nächtliche Aktivität hoch — konfigurierbar von sparsam bis brutal.", "Balance-Versprechen sind dokumentiert (siehe Reviews)."],
    versions: [{ version: "0.8.1", channel: "stable", changelog: "Balance-Preset 'Sparsam'.", at: "2026-10-05" }],
    deps: [{ name: "Wetterwerk", kind: "optional", projectId: "m6" }],
  },
  {
    id: "m18", slug: "landkarten-werkstatt", name: "Landkarten-Werkstatt",
    summary: "Handgezeichnete Karten mit Markern und Routen.",
    ownerId: "u7",
    categories: ["cat-qol"], tags: ["tag-client"],
    downloads: 29400, reviewCount: 6, positiveRate: 0.83,
    createdAt: "2025-10-30", updatedAt: "2026-11-28",
    description: ["Die Werkstatt zeichnet Karten aus Erkundungsdaten.", "Dungeon-Kartierung ist bewusst deaktiviert."],
    versions: [{ version: "0.6.0", channel: "stable", changelog: "Marker-Routen.", at: "2026-11-28" }],
    deps: [],
    capabilities: [{ key: "server_side", state: "missing" }, { key: "client_side", state: "available" }],
  },
];

/* ------------------------------------------------------------------ */
/* Modpacks                                                            */

const PACK_SEEDS = [
  { id: "p1", slug: "neuanfang-ueberlebenspaket", name: "Neuanfang: Überlebenspaket", ownerId: "u11", projectIds: ["m1", "m2", "m6", "m16"], downloads: 54200, reviewCount: 8, positiveRate: 0.88, createdAt: "2026-01-12", updatedAt: "2026-11-08", summary: "Geballtes Überleben: Licht, Acker, Wetter, Treppen.", description: ["Ein sanfter Einstieg mit kuratierten Basismods.", "Lockfile getestet mit Bismut Launcher 0.9."] },
  { id: "p2", slug: "baumeister-sortiment", name: "Baumeister-Sortiment", ownerId: "u9", projectIds: ["m3", "m16", "m15"], downloads: 31700, reviewCount: 5, positiveRate: 0.8, createdAt: "2026-02-20", updatedAt: "2026-10-25", summary: "Alles für Bauwerke: Formen, Treppen, Glas.", description: ["Baukasten ohne Maschinenlast.", "Client-freundlich."] },
  { id: "p3", slug: "industrie-schmelzpunkt", name: "Industrie: Schmelzpunkt", ownerId: "u6", projectIds: ["m7", "m14", "m11"], downloads: 26400, reviewCount: 6, positiveRate: 0.55, createdAt: "2026-03-05", updatedAt: "2026-11-30", summary: "Maschinenpark für Schmieden und Tunnelbau.", description: ["Bohrer, Automatik, Karren.", "Rechenintensiv — siehe Review."] },
  { id: "p4", slug: "hartwickelt-challenge", name: "Hartwickelt: Challenge", ownerId: "u10", projectIds: ["m17", "m4", "m13"], downloads: 18200, reviewCount: 4, positiveRate: 0.75, createdAt: "2026-04-18", updatedAt: "2026-11-14", summary: "Harte Nächte, tiefe Adern, gebundene Story.", description: ["Für erfahrene Gruppen.", "Hardcore-Tag."] },
  { id: "p5", slug: "geschichten-spielkiste", name: "Geschichten-Spielkiste", ownerId: "u3", projectIds: ["m9", "m13", "m12"], downloads: 21900, reviewCount: 3, positiveRate: 0.67, createdAt: "2026-05-30", updatedAt: "2026-11-12", summary: "Story-Zyklus in einem Paket.", description: ["Ruinen, Steinschrift, Fischerei.", "Deutsche Lore."] },
  { id: "p6", slug: "kooperative-karawane", name: "Kooperative Karawane", ownerId: "u4", projectIds: ["m5", "m6", "m10"], downloads: 14600, reviewCount: 2, positiveRate: null, createdAt: "2026-07-22", updatedAt: "2026-11-02", summary: "Handel, Wetter und Reittiere für Gruppen.", description: ["Koop-orientiert.", "Cold-Start-Paket."] },
];

/* ------------------------------------------------------------------ */
/* Collections (kuratiert)                                             */

const COLLECTION_SEEDS = [
  { id: "c1", slug: "beleuchtung-stimmung", name: "Beleuchtung & Stimmung", curatorId: "u3", projectIds: ["m1", "m6", "m9"], downloads: 41800, reviewCount: 4, positiveRate: 0.9, createdAt: "2026-02-11", updatedAt: "2026-11-12", summary: "Kuratiert: Lichtquellen, Wetter und Orte zum Verweilen." },
  { id: "c2", slug: "maschinenpark", name: "Maschinenpark", curatorId: "u6", projectIds: ["m7", "m14", "m11", "m5"], downloads: 23300, reviewCount: 3, positiveRate: 0.6, createdAt: "2026-03-14", updatedAt: "2026-10-20", summary: "Von der Kurbel zum Bohrer — Technik-Bausteine." },
  { id: "c3", slug: "weltbau-werkzeug", name: "Weltbau-Werkzeug", curatorId: "u10", projectIds: ["m4", "m9", "m3"], downloads: 29100, reviewCount: 2, positiveRate: 0.85, createdAt: "2026-04-02", updatedAt: "2026-11-21", summary: "Adern, Ruinen, Plattformen: Weltgestaltung." },
  { id: "c4", slug: "familienspielabend", name: "Familienspielabend", curatorId: "u11", projectIds: ["m2", "m12", "m16", "m15"], downloads: 15600, reviewCount: 1, positiveRate: null, createdAt: "2026-06-20", updatedAt: "2026-11-08", summary: "Ruhige Mods für gemeinsame Abende." },
  { id: "c5", slug: "performance-stabilitaet", name: "Performance & Stabilität", curatorId: "u11", projectIds: ["m14", "m3", "m18"], downloads: 19900, reviewCount: 2, positiveRate: 0.7, createdAt: "2026-08-08", updatedAt: "2026-11-09", summary: "Leichtgewichtige Projekte mit Fokus Stabilität." },
];

/* ------------------------------------------------------------------ */
/* Build                                                               */

interface KindSeed {
  id: string; slug: string; name: string; summary: string; ownerId: string;
  curatorId?: string; downloads: number; reviewCount: number; positiveRate: number | null;
  createdAt: string; updatedAt: string; projectIds?: string[];
}

function buildKindProject(
  kind: ProjectKind, seed: KindSeed, description: string[],
): ProjectDetail {
  const pop = computePopularity({ downloads: seed.downloads, reviewCount: seed.reviewCount, positiveRate: seed.positiveRate, minReviews: MIN_REVIEWS, maxDownloads: MAX_DOWNLOADS });
  const owner = kind === "collection" ? seed.curatorId ?? seed.ownerId : seed.ownerId;
  const reviews = REVIEW_FIXTURES.filter((r) => r.projectId === seed.id);
  const notes = NOTE_FIXTURES.filter((n) => n.projectId === seed.id);
  return {
    id: seed.id, slug: seed.slug, kind, name: seed.name, summary: seed.summary,
    ownerId: owner,
    categories: kind === "modpack" ? ["cat-qol"] : ["cat-adventure"],
    tags: kind === "modpack" ? ["tag-coop"] : [],
    loaders: kind === "modpack" ? ["Bismut Loader"] : ["Vanilla"],
    gameVersions: ["1.21.5", "1.21.4"],
    downloads: seed.downloads, reviewCount: seed.reviewCount, positiveRate: seed.positiveRate,
    popularity: pop.popularity, popularityNote: pop.note,
    createdAt: seed.createdAt, updatedAt: seed.updatedAt,
    coverHue: hueFromSlug(seed.slug), status: "published", license: "CC-BY-4.0 (Demo-Angabe)",
    revision: 3, description,
    versions: [{
      id: `${seed.id}-v1`, projectId: seed.id, version: kind === "modpack" ? "1.2.0" : "Set 2026-11",
      channel: "stable", changelog: "Mitgliedsprojekte aktualisiert (Demo).",
      gameVersions: ["1.21.5", "1.21.4"], downloadSize: "—",
      createdAt: seed.updatedAt, revision: 1, updatedAt: seed.updatedAt,
    }],
    dependencies: [],
    gallery: [{ id: `${seed.id}-g1`, caption: "Kuratier-Notiz" }],
    sources: [{ id: `${seed.id}-s1`, label: "Kuratierungsliste (Demo)", kind: "other", url: "https://example.invalid/fixture", verified: true }],
    capabilities: [{ key: "manifest", state: "available", note: "Mitgliederliste im Manifest" }],
    intelligence: { level: 1, state: "done", assessedAt: seed.updatedAt, notes: ["Metadaten geprüft."], illustrative: true },
    externalLinks: [],
    reviewThread: reviews, notes,
    readmeState: "available",
  } as ProjectDetail;
}

export const FIXTURE_PROJECTS: ProjectDetail[] = [
  ...MOD_SEEDS.map(buildMod),
  ...PACK_SEEDS.map((p) => buildKindProject("modpack", p, p.description)),
  ...COLLECTION_SEEDS.map((c) => buildKindProject("collection", { ...c, ownerId: c.curatorId ?? "" }, [c.summary, "Kuratierte Sammlung: Zusammensetzung und Reihenfolge sind von der Kuratorin/Kuratorin gepflegt."])),
];

/** Lockfile-ähnliche Mitgliedschaften für Modpacks/Collections (Demo). */
export const FIXTURE_MEMBERSHIP: Record<string, string[]> = Object.fromEntries([
  ...PACK_SEEDS.map((p) => [p.id, p.projectIds] as const),
  ...COLLECTION_SEEDS.map((c) => [c.id, c.projectIds] as const),
]);

export { MAX_DOWNLOADS, MIN_REVIEWS, reviewHue };
export function categoryLabel(id: string): string { return TAXONOMY_LABEL[id] ?? id; }
export function categoryBySlug(slug: string) { return FIXTURE_CATEGORIES.find((c) => c.slug === slug); }
