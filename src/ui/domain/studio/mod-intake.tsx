"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, FileArchive, ShieldCheck, Upload, X } from "lucide-react";
import { createDraft } from "@/services/studio";
import { removeModPackage, storeModPackage, validateModPackage, MAX_MOD_PACKAGE_BYTES } from "@/services/package-intake";
import { validatePackageStructure } from "@/services/package-validation";
import type { LocalPackageAsset, PackageStructureReport } from "@/contracts/studio";
import { Badge, Button, Card, Field, Input } from "@/ui/primitives";

function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function nameFromFile(filename: string): string {
  return filename.replace(/\.(zip|dll)$/i, "").replace(/[._-]+/g, " ").trim();
}

export function ModIntake({ backLabel }: { backLabel: string }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [structure, setStructure] = useState<PackageStructureReport | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [validating, setValidating] = useState(false);
  const [dragging, setDragging] = useState(false);

  const chooseFile = async (candidate?: File) => {
    setError(null);
    setStructure(null);
    if (!candidate) return;
    const invalid = validateModPackage(candidate.name, candidate.size);
    if (invalid) { setFile(null); setError(invalid); return; }
    setValidating(true);
    try {
      const report = validatePackageStructure(new Uint8Array(await candidate.arrayBuffer()), candidate.name);
      setFile(candidate);
      setStructure(report);
      setName((current) => current || report.modInfo?.name || nameFromFile(candidate.name));
    } catch {
      setFile(null);
      setError("Das Modpaket konnte nicht gelesen werden.");
    } finally {
      setValidating(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!name.trim()) { setError("Bitte einen Modnamen eingeben."); return; }
    if (!file) { setError("Bitte zuerst ein Modpaket auswählen."); return; }
    if (structure && !structure.ok) { setError("Das Modpaket hat Strukturfehler. Bitte beheben und erneut auswählen."); return; }

    setBusy(true);
    let asset: LocalPackageAsset | null = null;
    try {
      asset = await storeModPackage(file);
      const result = createDraft(name, "mod", "normalized_import", asset);
      if (!result.ok) {
        await removeModPackage(asset.id);
        setError(result.error.message);
        return;
      }
      router.push(`/studio/drafts/${result.data.id}`);
    } catch (reason) {
      if (asset) await removeModPackage(asset.id).catch(() => undefined);
      setError(reason instanceof Error ? reason.message : "Das Modpaket konnte nicht eingelesen werden.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-gap-card">
      <div className="flex flex-wrap items-center justify-between gap-row-md">
        <p className="max-w-prose text-fluid-sm text-ink-secondary">Paket auswählen, lokal prüfen und als bearbeitbaren Mod-Entwurf übernehmen.</p>
        <Link href="/studio/drafts" className="inline-flex items-center gap-1 text-fluid-xs text-accent underline-offset-2 hover:underline"><ArrowLeft className="size-3.5" aria-hidden />{backLabel}</Link>
      </div>

      <Card className="p-pad-md sm:p-pad-lg">
        <form className="space-y-row-lg" onSubmit={submit}>
          <div>
            <h2 className="text-fluid-lg font-semibold">Modpaket einreichen</h2>
            <p className="mt-row-sm text-fluid-sm text-ink-secondary">Die Datei wird ausschließlich in diesem Browser gespeichert. Es findet kein Upload zu einem Server oder zur Vintage Story ModDB statt.</p>
          </div>

          <Field label="Modname" required>
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="z. B. Grubenlampe Plus" maxLength={100} />
          </Field>

          <div
            onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
            onDrop={onDrop}
            className={`rounded-xl border border-dashed p-pad-md transition-colors sm:p-pad-lg ${dragging ? "border-accent bg-accent/10" : "border-border bg-surface-raised/60"}`}
          >
            <input ref={fileInput} className="sr-only" type="file" accept=".zip,.dll,application/zip,application/x-zip-compressed" onChange={(event) => chooseFile(event.currentTarget.files?.[0])} aria-label="Vintage Story Modpaket auswählen" />
            {!file ? (
              <div className="flex flex-col items-center text-center">
                <span className="mb-row-md inline-flex size-12 items-center justify-center rounded-full bg-accent/15 text-accent"><Upload className="size-5" aria-hidden /></span>
                <p className="font-medium">Modpaket hier ablegen</p>
                <p className="mt-row-sm text-fluid-xs text-ink-muted">ZIP-Archiv oder DLL · bis {formatBytes(MAX_MOD_PACKAGE_BYTES)}</p>
                <Button type="button" className="mt-row-md" onClick={() => fileInput.current?.click()}>Datei auswählen</Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-row-md">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent"><FileArchive className="size-5" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-fluid-sm font-medium" title={file.name}>{file.name}</p>
                  <p className="text-fluid-xs text-ink-muted">{formatBytes(file.size)} · {validating ? "wird geprüft…" : "wird beim Einreichen lokal abgelegt"}</p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => { setFile(null); setStructure(null); if (fileInput.current) fileInput.current.value = ""; }} aria-label="Ausgewählte Datei entfernen"><X className="size-4" aria-hidden /></Button>
              </div>
            )}
          </div>

          {structure && (
            <div className="rounded-lg border border-border bg-surface-raised/60 p-pad-sm">
              <div className="flex flex-wrap items-center gap-2 text-fluid-xs">
                <Badge tone={structure.ok ? "success" : "danger"}>{structure.ok ? "Struktur bestanden" : "Struktur mit Fehlern"}</Badge>
                <span className="text-ink-muted">{structure.fileCount} Dateien · {formatBytes(structure.uncompressedBytes)} entpackt</span>
                {structure.modInfo && (
                  <span className="font-mono text-ink-secondary">{structure.modInfo.modid} · v{structure.modInfo.version} · {structure.modInfo.type}</span>
                )}
              </div>
              {structure.issues.length > 0 && (
                <ul className="mt-row-sm flex flex-col gap-1 text-fluid-2xs">
                  {structure.issues.map((entry, index) => (
                    <li key={`${entry.code}-${index}`} className={entry.severity === "error" ? "text-danger" : entry.severity === "warning" ? "text-ink-secondary" : "text-ink-muted"}>
                      {entry.severity === "error" ? "Fehler" : entry.severity === "warning" ? "Hinweis" : "Info"}: {entry.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex gap-row-md rounded-lg border border-border bg-surface-raised/60 p-pad-sm text-fluid-xs text-ink-secondary">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
            <p>Beim Einreichen werden Dateityp, Größe und SHA‑256-Prüfsumme im Browser erfasst. Der Dateiinhalt bleibt in IndexedDB auf diesem Gerät und wird nicht veröffentlicht.</p>
          </div>

          {error && <p className="text-fluid-sm text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-row-md border-t border-border pt-row-lg">
            <p className="inline-flex items-center gap-1.5 text-fluid-xs text-ink-muted"><CheckCircle2 className="size-3.5 text-accent" aria-hidden />Erstellt einen lokalen Entwurf, keinen öffentlichen Eintrag</p>
            <Button type="submit" variant="primary" disabled={busy || validating}>{validating ? "Paket wird geprüft…" : busy ? "Paket wird eingelesen…" : "Mod-Entwurf erstellen"}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
