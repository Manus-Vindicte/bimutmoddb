"use client";
/**
 * Studio-Übersicht (Creator Hub) – PT-BMD-017.
 *
 * In diesem Checkout gibt es keinen Bismut-Web-Login und keine Datenbank.
 * Deshalb stehen hier keine Demo-Zahlen, Fixture-Teams oder illustrativen
 * Releases mehr: nur ein ehrlicher Leerzustand und der lokal nutzbare Intake.
 */
import Link from "next/link";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { buttonClass, Card } from "@/ui/primitives";

export default function StudioPage() {
  const { t } = useI18n();
  return (
    <SectionShell area="studio" title={t("studio.title")}>
      <Card className="p-pad-md">
        <h2 className="text-fluid-lg font-semibold">Noch keine echten Studio-Daten</h2>
        <p className="mt-row-sm max-w-prose text-fluid-sm text-ink-secondary">
          Für Entwürfe, Releases, Integrationen und Teams braucht es eine Bismut-Web-Anmeldung und
          einen Speicher. Beides ist in diesem Checkout nicht konfiguriert – Demo-Zahlen und
          Fixture-Teams werden hier deshalb nicht angezeigt.
        </p>
        <p className="mt-row-sm max-w-prose text-fluid-sm text-ink-secondary">
          Lokal ohne Konto nutzbar: ein Modpaket einlesen, prüfen und als Entwurf vorbereiten.
        </p>
        <div className="mt-row-lg flex flex-wrap gap-2">
          <Link href="/studio/ingest" className={buttonClass("primary", "sm")}>Mod einreichen →</Link>
          <Link href="/studio/drafts" className={buttonClass("secondary", "sm")}>Entwürfe ansehen</Link>
        </div>
      </Card>
    </SectionShell>
  );
}
