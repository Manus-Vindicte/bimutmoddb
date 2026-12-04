"use client";
/**
 * Studio-Badges (Client): Zustand-Kennzeichnungen für Drafts, Releases,
 * Validierung, Quittungen, Integrationen und Team-Rollen.
 * Nur Token-Klassen; Labels bevorzugt aus existierenden i18n-Keys ("studio.*").
 */
import type {
  DraftSectionKey, IntegrationState, PublishReceipt, ReleaseState,
  StudioTeamMember, ValidationIssue,
} from "@/contracts/studio";
import { FIXTURE_USERS } from "@/fixtures/registry";
import { useI18n } from "@/i18n/I18nProvider";
import type { StringKey } from "@/i18n/de";
import { Badge, type BadgeTone } from "@/ui/primitives";

/* ---------------- Nutzer-Helfer (Fixtures) ---------------- */

export function userName(id: string) {
  return FIXTURE_USERS.find((u) => u.id === id)?.displayName ?? id;
}
export function userHue(id: string) {
  return FIXTURE_USERS.find((u) => u.id === id)?.avatarHue ?? 0;
}

/* ---------------- Draft ---------------- */

export function DraftStateBadge({ state }: { state: "draft" | "in_review" | "ready" }) {
  const tone: Record<typeof state, BadgeTone> = { draft: "neutral", in_review: "warning", ready: "success" };
  const label: Record<typeof state, string> = { draft: "Entwurf", in_review: "In Prüfung", ready: "Bereit" };
  return <Badge tone={tone[state]}>{label[state]}</Badge>;
}

export function ImportKindBadge({ importKind }: { importKind: "native" | "normalized_import" }) {
  const { t } = useI18n();
  // Import-Routen sind getrennt zu kennzeichnen (PT 3.3).
  return <Badge tone={importKind === "native" ? "neutral" : "info"}>{importKind === "native" ? t("studio.draft.native") : t("studio.draft.import")}</Badge>;
}

const SECTION_KEY: Record<DraftSectionKey, StringKey> = {
  basics: "studio.draft.section.basics",
  description: "studio.draft.section.description",
  media: "studio.draft.section.media",
  releases: "studio.draft.section.releases",
  legal: "studio.draft.section.legal",
};

export function SectionKeyLabel({ sectionKey }: { sectionKey: DraftSectionKey }) {
  const { t } = useI18n();
  return <>{t(SECTION_KEY[sectionKey])}</>;
}

/* ---------------- Release ---------------- */

const RELEASE_TONE: Record<ReleaseState, BadgeTone> = {
  validating: "info", validated: "success", issues: "danger", published: "success", blocked: "warning",
};
const RELEASE_LABEL_KEY: Record<ReleaseState, StringKey> = {
  validating: "studio.release.state.validating",
  validated: "studio.release.state.validated",
  issues: "studio.release.state.issues",
  published: "studio.release.state.published",
  blocked: "studio.release.state.blocked",
};

export function ReleaseStateBadge({ state }: { state: ReleaseState }) {
  const { t } = useI18n();
  return <Badge tone={RELEASE_TONE[state]}>{t(RELEASE_LABEL_KEY[state])}</Badge>;
}

const CHANNEL_TONE = { stable: "neutral", beta: "info", alpha: "warning" } as const;

export function ChannelBadge({ channel }: { channel: "stable" | "beta" | "alpha" }) {
  return <Badge tone={CHANNEL_TONE[channel]}>{channel}</Badge>;
}

const SEVERITY_TONE: Record<ValidationIssue["severity"], BadgeTone> = {
  error: "danger", warning: "warning", info: "info",
};
const SEVERITY_LABEL: Record<ValidationIssue["severity"], string> = {
  error: "Fehler", warning: "Warnung", info: "Info",
};

export function SeverityBadge({ severity }: { severity: ValidationIssue["severity"] }) {
  return <Badge tone={SEVERITY_TONE[severity]}>{SEVERITY_LABEL[severity]}</Badge>;
}

const RECEIPT_TONE: Record<PublishReceipt["state"], BadgeTone> = {
  ok: "success", partial: "warning", error: "danger", unknown: "info",
};
const RECEIPT_LABEL: Record<PublishReceipt["state"], string> = {
  ok: "ok", partial: "partiell", error: "Fehler", unknown: "unbekannt",
};

export function ReceiptStateBadge({ state }: { state: PublishReceipt["state"] }) {
  return <Badge tone={RECEIPT_TONE[state]}>{RECEIPT_LABEL[state]}</Badge>;
}

/* ---------------- Integrationen ---------------- */

const INTEGRATION_TONE: Record<IntegrationState["state"], BadgeTone> = {
  connected: "success", not_connected: "neutral", error: "danger",
};
const INTEGRATION_LABEL: Record<IntegrationState["state"], string> = {
  connected: "Verbunden", not_connected: "Nicht verbunden", error: "Fehler",
};

export function IntegrationStateBadge({ state }: { state: IntegrationState["state"] }) {
  return <Badge tone={INTEGRATION_TONE[state]}>{INTEGRATION_LABEL[state]}</Badge>;
}

/* ---------------- Team ---------------- */

const ROLE_TONE: Record<StudioTeamMember["role"], BadgeTone> = {
  owner: "trust", maintainer: "accent", contributor: "info", invited: "neutral",
};
const ROLE_LABEL: Record<StudioTeamMember["role"], string> = {
  owner: "Owner", maintainer: "Maintainer", contributor: "Contributor", invited: "Eingeladen",
};

export function RoleBadge({ role }: { role: StudioTeamMember["role"] }) {
  return <Badge tone={ROLE_TONE[role]}>{ROLE_LABEL[role]}</Badge>;
}
