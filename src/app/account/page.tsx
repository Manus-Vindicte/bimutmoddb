"use client";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { PublicShell } from "@/ui/shell/shells";
import { Badge, Button, Card, EmptyState, Input, SectionHeading } from "@/ui/primitives";
import {
  claimModdbAuthor, logout, requestGrant, setCommunityEligibility,
  verifyModdbOwnership, verifyVsLicense,
} from "@/services/account";
import { useDemoState } from "@/services/store";
import { COMMUNITY_ELIGIBILITY_VARIANTS, FIXTURE_PROJECTS } from "@/fixtures/registry";
import { ToggleChip } from "@/ui/interactive";
import { BadgeCheck, CircleHelp, IdCard, KeyRound, ShieldQuestion, User } from "lucide-react";
import { ProfileTypeChoice } from "@/ui/domain/profile-type-choice";
import { getProjectDetail } from "@/services/catalog";

export default function AccountPage() {
  const { t } = useI18n();
  const state = useDemoState();
  const id = state.identity;
  const [authorInput, setAuthorInput] = useState("AD-1180");
  const [grantProject, setGrantProject] = useState("m1");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!id.signedIn) {
    return (
      <PublicShell>
        <SectionHeading as="h1" title={t("account.title")} />
        <EmptyState title="Nicht angemeldet" hint="Es ist kein Auth-Provider konfiguriert. Der Vintage-Story-Login ist davon getrennt und dient nur dem opt-in Publishing."
          action={<Link href="/login" className="inline-flex items-center rounded-md bg-accent px-3.5 py-2 text-fluid-sm font-medium text-accent-ink">{t("nav.login")}</Link>} />
      </PublicShell>
    );
  }

  const stateBadge = (s?: string) => (
    <Badge tone={s === "verified" ? "success" : s === "claimed" ? "warning" : s === "unverified" ? "warning" : s === "linked" ? "success" : "neutral"}>
      {s === "verified" ? t("account.state.verified") : s === "claimed" ? t("account.state.claimed") : s === "unverified" ? t("account.state.unverified") : t("account.state.missing")}
    </Badge>
  );

  return (
    <PublicShell>
      <SectionHeading as="h1" title={t("account.title")} sub="Identitäten sind getrennt modelliert (PT Wave 3.1): Bismut, lizenzierte VS-Identität, ModDB-Autor-ID, Grants." />

      <div className="mb-gap-card flex flex-wrap items-center gap-row-md">
        <Badge tone={id.role === "creator" ? "ore" : "accent"}>{id.role}</Badge>
        <span className="text-fluid-sm text-ink-secondary">{id.bismutIdentity?.displayName} (@{id.bismutIdentity?.handle})</span>
        <Button size="sm" variant="ghost" onClick={() => logout()}>{t("nav.logout")}</Button>
      </div>

      {msg && <p className={msg.ok ? "mb-gap-card text-fluid-sm text-success" : "mb-gap-card text-fluid-sm text-danger"} role="alert">{msg.text}</p>}

      <Card className="mb-gap-card border-warning/40 p-pad-sm">
        <p className="text-fluid-2xs leading-relaxed text-ink-secondary">
          <strong>Demo-Identität:</strong> Diese Persona ist lokal simuliert – in diesem Checkout gibt es keinen Bismut-Web-Login.
          Der Vintage-Story-Login ist davon getrennt und dient nur dem opt-in Publishing.
        </p>
      </Card>

      <div className="grid gap-gap-card lg:grid-cols-2">
        {/* Profil-Onboarding (PT-BMD-010): getrennt von Rolle und Grants */}
        <Card className="p-pad-md">
          <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><User className="size-5" /> Profiltyp</h2>
          <ProfileTypeChoice />
        </Card>

        {/* Bismut-Identität */}
        <Card className="p-pad-md">
          <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><IdCard className="size-5" /> {t("account.bismut")}</h2>
          <p className="text-fluid-sm text-ink-secondary">Handle: <strong>{id.bismutIdentity?.handle}</strong></p>
          <p className="mt-row-md text-fluid-2xs text-ink-muted">Simuliertes Konto — lokal, ohne Server.</p>
        </Card>

        {/* VS-Lizenz */}
        <Card className="p-pad-md">
          <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><KeyRound className="size-5" /> {t("account.vs")}</h2>
          <div className="flex flex-wrap items-center gap-2 text-fluid-sm">
            <span>{id.vsLicense?.accountName ?? "—"}</span>
            {stateBadge(id.vsLicense?.state ?? "missing")}
          </div>
          {id.vsLicense?.note && <p className="mt-1 text-fluid-2xs text-ink-muted">{id.vsLicense.note}</p>}
          <div className="mt-row-lg">
            <Button size="sm" variant={id.vsLicense?.state === "verified" ? "secondary" : "primary"} disabled={id.vsLicense?.state === "verified"}
              onClick={() => { const r = verifyVsLicense(); setMsg(r.ok ? { ok: true, text: "VS-Identität verifiziert (Simulation)." } : { ok: false, text: r.error.message }); }}>
              {t("account.vs.verify")}
            </Button>
          </div>
        </Card>

        {/* ModDB-Autor-ID */}
        <Card className="p-pad-md">
          <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><IdCard className="size-5" /> {t("account.moddb")}</h2>
          <div className="flex flex-wrap items-center gap-2 text-fluid-sm">
            <span className="font-mono text-fluid-xs">{id.moddbAuthorId?.id || "—"}</span>
            {stateBadge(id.moddbAuthorId?.state ?? "missing")}
          </div>
          {id.moddbAuthorId?.proofNote && <p className="mt-1 text-fluid-2xs text-ink-muted">{id.moddbAuthorId.proofNote}</p>}
          <div className="mt-row-lg flex flex-wrap gap-2">
            <div className="flex flex-wrap gap-2">
              <Input value={authorInput} onChange={(e) => setAuthorInput(e.target.value)} aria-label={t("account.moddb.claim")} className="w-40 font-mono" />
              <Button size="sm" variant="secondary" onClick={() => { const r = claimModdbAuthor(authorInput); setMsg(r.ok ? { ok: true, text: "Autor-ID beansprucht — Ownership-Nachweis offen." } : { ok: false, text: r.error.message }); }}>
                {t("account.moddb.claim")}
              </Button>
              <Button size="sm" variant="primary" disabled={id.moddbAuthorId?.state !== "claimed"}
                onClick={() => { const r = verifyModdbOwnership(); setMsg(r.ok ? { ok: true, text: "Ownership bestätigt (illustrativ)." } : { ok: false, text: r.error.message }); }}>
                {t("account.moddb.verify")}
              </Button>
            </div>
            <p className="text-fluid-2xs text-ink-muted">Ablauf: beanspruchen → Nachweis → verifiziert (getrennt von der VS-Identität).</p>
          </div>
        </Card>

        {/* Grants */}
        <Card className="p-pad-md">
          <h2 className="mb-row-md text-fluid-lg font-semibold">{t("account.grants")}</h2>
          {id.grants.length === 0 ? (
            <p className="text-fluid-sm text-ink-muted">Keine Grants.</p>
          ) : (
            <ul className="space-y-1 text-fluid-sm">
              {id.grants.map((g) => {
                const p = getProjectDetail(FIXTURE_PROJECTS.find((x) => x.id === g.projectId)?.slug ?? "");
                return (
                  <li key={g.projectId} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-1.5">
                    <Link href={`/mods/${p.ok ? p.data.slug : ""}`} className="hover:text-accent">{p.ok ? p.data.name : g.projectId}</Link>
                    <Badge tone={g.role === "owner" ? "accent" : g.role === "maintainer" ? "info" : "neutral"}>{g.role}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-row-lg flex flex-wrap gap-2">
            <select value={grantProject} onChange={(e) => setGrantProject(e.target.value)} aria-label="Projekt" className="rounded-md border border-border-strong bg-surface px-2 py-1.5 text-fluid-sm">
              {FIXTURE_PROJECTS.slice(0, 8).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <Button size="sm" variant="secondary" onClick={() => { const r = requestGrant(grantProject, "contributor"); setMsg(r.ok ? { ok: true, text: "Grant angefragt (Simulation)." } : { ok: false, text: r.error.message }); }}>
              {t("account.grants.request")}
            </Button>
          </div>
        </Card>

        {/* Eligibility — offene Policy */}
        <Card className="p-pad-md lg:col-span-2">
          <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><ShieldQuestion className="size-5" /> {t("account.eligibility")}</h2>
          <p className="mb-row-md flex items-start gap-2 text-fluid-sm text-ink-secondary">
            <CircleHelp className="mt-0.5 size-4 shrink-0 text-ink-muted" />
            {t("account.eligibility.open")}
          </p>
          <div className="flex flex-wrap gap-2">
            {COMMUNITY_ELIGIBILITY_VARIANTS.map((v) => (
              <ToggleChip key={v.key} label={v.label} active={id.communityEligibility === v.key}
                onClick={() => setCommunityEligibility(v.key as never)} />
            ))}
          </div>
          <p className="mt-row-md text-fluid-2xs text-ink-muted">
            Aktive Variante: {COMMUNITY_ELIGIBILITY_VARIANTS.find((v) => v.key === id.communityEligibility)?.note}
          </p>
        </Card>

        <Card className="p-pad-md lg:col-span-2">
          <h2 className="mb-row-md flex items-center gap-2 text-fluid-lg font-semibold"><BadgeCheck className="size-5" /> Demo-Persona</h2>
          <p className="text-fluid-sm text-ink-secondary">Wechsle zwischen Spielerin und Creatorin. Moderationszugänge werden nicht als Demo-Persona simuliert und benötigen eine Freigabe durch die Plattform.</p>
          <div className="mt-row-lg flex flex-wrap gap-2">
            <Link href="/login" className="inline-flex items-center rounded-md border border-border-strong px-3.5 py-2 text-fluid-sm font-medium hover:bg-surface-raised">{t("account.loginAs")}…</Link>
          </div>
        </Card>
      </div>
    </PublicShell>
  );
}
