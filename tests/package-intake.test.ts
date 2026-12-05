import { describe, expect, it } from "vitest";
import { MAX_MOD_PACKAGE_BYTES, validateModPackage } from "@/services/package-intake";

describe("local mod package intake validation", () => {
  it("accepts ZIP and DLL files within the local demo size limit", () => {
    expect(validateModPackage("better-lamps.zip", 1024)).toBeNull();
    expect(validateModPackage("BetterLamps.DLL", 1024)).toBeNull();
    expect(validateModPackage("large-mod.zip", MAX_MOD_PACKAGE_BYTES)).toBeNull();
  });

  it("rejects unsupported, empty, and oversized packages", () => {
    expect(validateModPackage("notes.txt", 1024)).toMatch(/\.zip oder \.dll/);
    expect(validateModPackage("empty.zip", 0)).toMatch(/leer/);
    expect(validateModPackage("too-large.dll", MAX_MOD_PACKAGE_BYTES + 1)).toMatch(/100 MB/);
  });
});
