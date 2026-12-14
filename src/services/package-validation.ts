/**
 * ZIP-Strukturvalidierung für Vintage-Story-Modpakete (PT-BMD-012).
 *
 * Der Launcher prüft das Paket vor dem Import; die Web-ModDB prüft bisher nur
 * Endung, Größe und SHA-256. Hier kommt die minimale, belegbare Strukturprüfung
 * dazu: lesbare ZIP-Struktur, sichere Pfade, genau ein modinfo.json und dessen
 * Pflichtfelder. Es wird nichts auf Platte entpackt.
 */
import { unzipSync } from "fflate";
import type { ModInfoSummary, PackageStructureReport, ValidationIssue } from "@/contracts/studio";

const REQUIRED_FIELDS = ["modid", "name", "version", "type"] as const;
const KNOWN_TYPES = new Set(["code", "content", "theme", "game"]);

function issue(code: string, severity: ValidationIssue["severity"], message: string): ValidationIssue {
  return { code, severity, message, part: "releases" };
}

/** modinfo.json gegen die dokumentierte Pflichtfeld-Teilmenge prüfen. */
export function validateModInfo(json: unknown): { modInfo: ModInfoSummary | null; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return { modInfo: null, issues: [issue("MODINFO_NOT_OBJECT", "error", "modinfo.json ist kein JSON-Objekt.")] };
  }
  const record = json as Record<string, unknown>;
  for (const field of REQUIRED_FIELDS) {
    if (typeof record[field] !== "string" || !(record[field] as string).trim()) {
      issues.push(issue("MODINFO_FIELD_MISSING", "error", `Pflichtfeld "${field}" fehlt oder ist leer.`));
    }
  }
  const modid = typeof record.modid === "string" ? record.modid.trim() : "";
  if (modid && !/^[a-z0-9][a-z0-9._-]*$/i.test(modid)) {
    issues.push(issue("MODINFO_MODID_FORMAT", "warning", `modid "${modid}" entspricht nicht der üblichen VS-Konvention (a-z, 0-9, ., _, -).`));
  }
  const version = typeof record.version === "string" ? record.version.trim() : "";
  if (version && !/^\d+\.\d+\.\d+/.test(version)) {
    issues.push(issue("MODINFO_VERSION_FORMAT", "warning", `Version "${version}" ist nicht semver-artig.`));
  }
  const type = typeof record.type === "string" ? record.type.trim() : "";
  if (type && !KNOWN_TYPES.has(type.toLowerCase())) {
    issues.push(issue("MODINFO_TYPE_UNKNOWN", "info", `Unbekannter Modtyp "${type}" (bekannt: ${[...KNOWN_TYPES].join(", ")}).`));
  }

  const hasError = issues.some((entry) => entry.severity === "error");
  const modInfo = !hasError && modid && version
    ? { modid, name: String(record.name).trim(), version, type }
    : null;
  return { modInfo, issues };
}

export function validatePackageStructure(bytes: Uint8Array, filename: string): PackageStructureReport {
  if (filename.toLowerCase().endsWith(".dll")) {
    return {
      kind: "dll",
      fileCount: 1,
      uncompressedBytes: bytes.byteLength,
      modInfo: null,
      ok: true,
      issues: [issue("DLL_NO_ZIP_STRUCTURE", "info", "DLL-Paket: keine ZIP-Struktur prüfbar; Metadaten kommen aus dem Entwurf.")],
    };
  }

  // filter sammelt alle Pfade, entpackt aber nur modinfo.json.
  const names: string[] = [];
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes, {
      filter: (entry) => {
        names.push(entry.name);
        return entry.name.toLowerCase().endsWith("modinfo.json");
      },
    });
  } catch {
    return {
      kind: "zip",
      fileCount: 0,
      uncompressedBytes: 0,
      modInfo: null,
      ok: false,
      issues: [issue("ZIP_UNREADABLE", "error", "Das ZIP-Archiv konnte nicht gelesen werden.")],
    };
  }

  const files = names.filter((name) => !name.endsWith("/"));
  const issues: ValidationIssue[] = [];
  if (files.length === 0) issues.push(issue("ZIP_EMPTY", "error", "Das ZIP-Archiv enthält keine Dateien."));

  const unsafe = files.filter((name) => name.startsWith("/") || name.split("/").includes(".."));
  if (unsafe.length > 0) {
    issues.push(issue("ZIP_UNSAFE_PATH", "error", `Unsicherer Pfad im Archiv: ${unsafe.slice(0, 3).join(", ")}.`));
  }

  const modinfoPaths = Object.keys(entries);
  if (modinfoPaths.length === 0) issues.push(issue("MODINFO_MISSING", "error", "Keine modinfo.json im Archiv gefunden."));
  if (modinfoPaths.length > 1) issues.push(issue("MODINFO_MULTIPLE", "warning", `Mehrere modinfo.json gefunden (${modinfoPaths.length}); die erste wird geprüft.`));

  let modInfo: ModInfoSummary | null = null;
  const firstPath = modinfoPaths[0];
  if (firstPath) {
    try {
      const parsed: unknown = JSON.parse(new TextDecoder().decode(entries[firstPath]));
      const result = validateModInfo(parsed);
      modInfo = result.modInfo;
      issues.push(...result.issues);
    } catch {
      issues.push(issue("MODINFO_INVALID_JSON", "error", "modinfo.json ist kein gültiges JSON."));
    }
  }

  const uncompressedBytes = Object.values(entries).reduce((sum, data) => sum + data.byteLength, 0);
  return {
    kind: "zip",
    fileCount: files.length,
    uncompressedBytes,
    modInfo,
    issues,
    ok: !issues.some((entry) => entry.severity === "error"),
  };
}
