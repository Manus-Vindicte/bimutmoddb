/**
 * Release-Version erhöhen (PT-BMD-012), analog zum Release-Management des Launchers.
 * Vorab-Suffixe (z. B. "-beta.1") fallen bei einer Erhöhung weg.
 */
import { err, ok, type Result } from "@/contracts/common";

export type VersionPart = "patch" | "minor" | "major";

const VERSION = /^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/;

export function bumpVersion(version: string, part: VersionPart): Result<string> {
  const match = version.trim().match(VERSION);
  if (!match) return err("validation", `Version "${version}" ist nicht im Format major.minor.patch.`);
  let major = Number(match[1]);
  let minor = Number(match[2]);
  let patch = Number(match[3]);
  if (part === "major") { major += 1; minor = 0; patch = 0; }
  else if (part === "minor") { minor += 1; patch = 0; }
  else patch += 1;
  return ok(`${major}.${minor}.${patch}`);
}
