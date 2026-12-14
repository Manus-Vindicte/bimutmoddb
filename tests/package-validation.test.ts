/** Paket-Struktur und Versionserhöhung (PT-BMD-012). */
import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { validateModInfo, validatePackageStructure } from "@/services/package-validation";
import { bumpVersion } from "@/services/version";

function zip(files: Record<string, string>): Uint8Array {
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, content]) => [name, strToU8(content)])));
}

const MODINFO = JSON.stringify({ modid: "dreadmob.alegacy", name: "Alegacy", version: "2.1.0", type: "code" });

describe("ZIP-Strukturvalidierung", () => {
  it("akzeptiert ein Archiv mit gültigem modinfo.json", () => {
    const report = validatePackageStructure(zip({ "modinfo.json": MODINFO, "assets/x.json": "{}" }), "mod.zip");
    expect(report.ok).toBe(true);
    expect(report.fileCount).toBe(2);
    expect(report.modInfo).toEqual({ modid: "dreadmob.alegacy", name: "Alegacy", version: "2.1.0", type: "code" });
  });

  it("akzeptiert modinfo.json in einem Unterordner", () => {
    const report = validatePackageStructure(zip({ "Alegacy/modinfo.json": MODINFO }), "mod.zip");
    expect(report.ok).toBe(true);
    expect(report.modInfo?.modid).toBe("dreadmob.alegacy");
  });

  it("meldet fehlende modinfo.json", () => {
    const report = validatePackageStructure(zip({ "assets/a.txt": "x" }), "mod.zip");
    expect(report.ok).toBe(false);
    expect(report.issues.map((entry) => entry.code)).toContain("MODINFO_MISSING");
  });

  it("meldet ungültiges JSON", () => {
    const report = validatePackageStructure(zip({ "modinfo.json": "{nope" }), "mod.zip");
    expect(report.ok).toBe(false);
    expect(report.issues.map((entry) => entry.code)).toContain("MODINFO_INVALID_JSON");
  });

  it("meldet unsichere Pfade", () => {
    const report = validatePackageStructure(zip({ "../evil.txt": "x", "modinfo.json": MODINFO }), "mod.zip");
    expect(report.issues.map((entry) => entry.code)).toContain("ZIP_UNSAFE_PATH");
    expect(report.ok).toBe(false);
  });

  it("lehnt fehlende Pflichtfelder ab", () => {
    const report = validatePackageStructure(zip({ "modinfo.json": JSON.stringify({ modid: "x" }) }), "mod.zip");
    expect(report.ok).toBe(false);
    expect(report.issues.filter((entry) => entry.code === "MODINFO_FIELD_MISSING").length).toBe(3);
  });

  it("behandelt DLL-Pakete als nicht strukturell prüfbar", () => {
    const report = validatePackageStructure(new Uint8Array([1, 2, 3]), "Mod.dll");
    expect(report.kind).toBe("dll");
    expect(report.ok).toBe(true);
  });

  it("meldet unlesbare Archive", () => {
    const report = validatePackageStructure(new Uint8Array([1, 2, 3, 4]), "kaputt.zip");
    expect(report.ok).toBe(false);
    expect(report.issues[0].code).toBe("ZIP_UNREADABLE");
  });
});

describe("validateModInfo", () => {
  it("warnt bei unbekanntem Typ, ohne zu blockieren", () => {
    const result = validateModInfo({ modid: "a.b", name: "A", version: "1.0.0", type: "weird" });
    expect(result.modInfo?.modid).toBe("a.b");
    expect(result.issues.map((entry) => entry.code)).toContain("MODINFO_TYPE_UNKNOWN");
  });
});

describe("Release-Version erhöhen", () => {
  it("erhöht patch, minor und major", () => {
    expect(bumpVersion("1.2.3", "patch")).toEqual({ ok: true, data: "1.2.4" });
    expect(bumpVersion("1.2.3", "minor")).toEqual({ ok: true, data: "1.3.0" });
    expect(bumpVersion("1.2.3", "major")).toEqual({ ok: true, data: "2.0.0" });
  });

  it("entfernt Vorab-Suffixe", () => {
    expect(bumpVersion("1.2.3-beta.1", "patch")).toEqual({ ok: true, data: "1.2.4" });
  });

  it("lehnt ungültige Versionen ab", () => {
    const result = bumpVersion("v1.2", "patch");
    expect(result.ok).toBe(false);
  });
});
