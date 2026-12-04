"use client";
/** Admin: Taxonomie — Kategorien/Tags, Zustand umschalten, neue Einträge. */
import { useState } from "react";
import type { TaxonomyEntry } from "@/contracts/admin";
import { useI18n } from "@/i18n/I18nProvider";
import { SectionShell } from "@/ui/shell/shells";
import { useDemoState } from "@/services/store";
import { addTaxonomyEntry, deprecateTaxonomy } from "@/services/admin";
import { Button, Card, EmptyState, Field, Input, Select } from "@/ui/primitives";
import { ActionError, RoleHint, TaxonomyKindBadge, TaxonomyStateBadge } from "@/ui/domain/admin";

export default function AdminTaxonomyPage() {
  const { t } = useI18n();
  const state = useDemoState();
  const [error, setError] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<TaxonomyEntry["kind"]>("tag");

  const toggle = (entryId: string) => {
    const res = deprecateTaxonomy(entryId);
    setError(res.ok ? null : res.error.message);
  };

  const add = () => {
    const res = addTaxonomyEntry(kind, label);
    if (res.ok) { setLabel(""); setError(null); }
    else setError(res.error.message);
  };

  return (
    <SectionShell area="admin" title={t("admin.taxonomy")}>
      <div className="space-y-gap-card">
        <RoleHint />
        <ActionError error={error} onDismiss={() => setError(null)} />

        <Card className="p-pad-md">
          <h2 className="mb-row-lg text-fluid-lg font-semibold">{t("admin.taxonomy.add")}</h2>
          <div className="grid gap-row-md sm:grid-cols-[2fr_1fr_auto] sm:items-end">
            <Field label="Label" required>
              <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="z. B. Wetter & Klima" />
            </Field>
            <Field label="Art">
              <Select value={kind} onChange={(e) => setKind(e.target.value as TaxonomyEntry["kind"])}>
                <option value="tag">Tag</option>
                <option value="category">Kategorie</option>
              </Select>
            </Field>
            <Button variant="primary" onClick={add}>{t("admin.taxonomy.add")}</Button>
          </div>
        </Card>

        {state.taxonomy.length === 0 ? (
          <EmptyState title="Keine Taxonomie-Einträge vorhanden." />
        ) : (
          <ul className="space-y-row-md">
            {state.taxonomy.map((e) => (
              <Card as="li" key={e.id} className={e.state === "deprecated" ? "p-pad-sm opacity-75" : "p-pad-sm"}>
                <div className="flex flex-wrap items-center gap-2 text-fluid-2xs text-ink-muted">
                  <span className="font-mono">{e.id}</span>
                  <TaxonomyKindBadge kind={e.kind} />
                  <TaxonomyStateBadge state={e.state} />
                  <span className="ml-auto">{e.usageCount} Nutzung(en)</span>
                </div>
                <p className="mt-row-sm text-fluid-sm font-semibold">{e.label}</p>
                <p className="text-fluid-2xs text-ink-muted">slug: {e.slug}</p>
                <div className="mt-row-md">
                  <Button size="sm" variant="secondary" onClick={() => toggle(e.id)}>
                    {t("admin.taxonomy.deprecate")}
                  </Button>
                </div>
              </Card>
            ))}
          </ul>
        )}
      </div>
    </SectionShell>
  );
}
