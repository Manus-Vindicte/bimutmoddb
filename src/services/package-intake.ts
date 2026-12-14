import type { LocalPackageAsset } from "@/contracts/studio";
import { validatePackageStructure } from "@/services/package-validation";

export const MAX_MOD_PACKAGE_BYTES = 100 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".zip", ".dll"]);

export function validateModPackage(name: string, size: number): string | null {
  const extension = name.slice(name.lastIndexOf(".")).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(extension)) return "Bitte ein Vintage-Story-Modpaket als .zip oder .dll auswählen.";
  if (!Number.isFinite(size) || size <= 0) return "Die ausgewählte Datei ist leer.";
  if (size > MAX_MOD_PACKAGE_BYTES) return "Das Modpaket ist größer als das Demo-Limit von 100 MB.";
  return null;
}

interface StoredPackage {
  id: string;
  blob: Blob;
  filename: string;
  size: number;
  mediaType: string;
  sha256: string;
  addedAt: string;
}

function openPackageDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("Lokaler Paketspeicher ist in diesem Browser nicht verfügbar."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("bismut-moddb-local-packages", 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("packages")) request.result.createObjectStore("packages", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Lokaler Paketspeicher konnte nicht geöffnet werden."));
  });
}

export async function storeModPackage(file: File): Promise<LocalPackageAsset> {
  const invalid = validateModPackage(file.name, file.size);
  if (invalid) throw new Error(invalid);
  if (!globalThis.crypto?.subtle) throw new Error("SHA-256-Prüfung wird von diesem Browser nicht unterstützt.");

  const bytes = await file.arrayBuffer();
  const structure = validatePackageStructure(new Uint8Array(bytes), file.name);
  if (!structure.ok) {
    const firstError = structure.issues.find((entry) => entry.severity === "error");
    throw new Error(firstError?.message ?? "Das Modpaket ist strukturell ungültig.");
  }
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const sha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const id = `pkg-${crypto.randomUUID()}`;
  const addedAt = new Date().toISOString();
  const mediaType = file.type || "application/octet-stream";
  const db = await openPackageDb();

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("packages", "readwrite");
    transaction.objectStore("packages").add({
      id, blob: file, filename: file.name, size: file.size, mediaType, sha256, addedAt,
    } satisfies StoredPackage);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Paket konnte lokal nicht gespeichert werden."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Lokales Speichern des Pakets wurde abgebrochen."));
  }).finally(() => db.close());

  return { id, filename: file.name, size: file.size, mediaType, sha256, storage: "browser-local", addedAt };
}

export async function removeModPackage(id: string): Promise<void> {
  const db = await openPackageDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("packages", "readwrite");
    transaction.objectStore("packages").delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Lokales Paket konnte nicht entfernt werden."));
  }).finally(() => db.close());
}
