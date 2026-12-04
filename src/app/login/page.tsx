"use client";
import type { Metadata } from "next";
import { login } from "@/services/account";
import { useI18n } from "@/i18n/I18nProvider";
import { PublicShell } from "@/ui/shell/shells";
import { Badge, Button, Card, SectionHeading } from "@/ui/primitives";
import { KeyRound, ShieldCheck, User, Wrench } from "lucide-react";
import { useRouter } from "next/navigation";

export const metadata: Metadata = { title: "Anmelden" };

export default function LoginPage() {
  const { t } = useI18n();
  const router = useRouter();

  const personas: { label: string; method: Parameters<typeof login>[0]; note: string; role: string; icon: React.ReactNode }[] = [
    { label: t("login.asPlayer"), method: "password", note: "Spielerin ohne verifizierte Identitäten — Eligibility ungeklärt.", role: "player", icon: <User className="size-5" /> },
    { label: t("login.asCreator"), method: "creator_demo", note: "Creator mit Grants an m1/m9/m4 und verifizierter ModDB-Autor-ID.", role: "creator", icon: <Wrench className="size-5" /> },
    { label: t("login.asModerator"), method: "moderator_demo", note: "Moderations- und Intelligence-Aktionen freigeschaltet.", role: "moderator", icon: <ShieldCheck className="size-5" /> },
    { label: t("login.asVsTicket"), method: "vintage_story_ticket", note: "Simuliertes Spiel-Ticket — verifiziert die VS-Identität.", role: "player", icon: <KeyRound className="size-5" /> },
  ];

  return (
    <PublicShell>
      <SectionHeading title={t("login.title")} sub={t("login.note")} />
      <div className="grid gap-gap-card sm:grid-cols-2">
        {personas.map((p) => (
          <Card key={p.method} className="flex flex-col p-pad-md">
            <div className="mb-row-md flex items-center gap-2">
              <span className="grid size-10 place-items-center rounded-md bg-accent-soft text-accent">{p.icon}</span>
              <Badge tone={p.role === "creator" ? "ore" : p.role === "moderator" ? "trust" : "accent"}>{p.role}</Badge>
            </div>
            <h2 className="text-fluid-base font-semibold">{p.label}</h2>
            <p className="mt-1 flex-1 text-fluid-sm text-ink-secondary">{p.note}</p>
            <div className="mt-row-lg">
              <Button variant="primary" onClick={() => { login(p.method); router.push("/account"); }}>
                {t("account.loginDemo")}
              </Button>
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-gap-card text-fluid-2xs text-ink-muted">
        Keine reale Authentifizierung: Die Personas setzen nur den lokalen Demo-State. Abmelden im Kopfbereich.
      </p>
    </PublicShell>
  );
}
