# Assignment Manifest — GOAL-BMD-001 (Wave 3 Delegation)

Rollen sind logische Verantwortungen (PT §3); Umsetzung: Lead + 3 parallele
Subagenten (gleicher Provider, kostenlos) mit disjunkten Schreibbereichen.

| Slice | Agent | Schreibbereich (ausschließlich) | Inputs (nur lesend) | Outputs | Status |
|---|---|---|---|---|---|
| Wave 0–2 Foundation | Lead | alles außer Subagent-Slices | PT, Referenzen | Contracts, Fixtures, Services, Mineral-DS, Shells, Public Website | ✅ commit 17b5295 |
| Workspace | Subagent W | `src/app/workspace/**`, `src/ui/domain/workspace/**` | services/workspace, store, catalog, contracts, primitives | 7 Routen mit Builder-Interaktionen | läuft |
| Creator Hub | Subagent S | `src/app/studio/**`, `src/ui/domain/studio/**` | services/studio, store, community, media | 10 Routen mit Editor/Publishing | läuft |
| Admin/Intelligence | Subagent A | `src/app/admin/**`, `src/ui/domain/admin/**` | services/admin, community, store, fixtures | 9 Routen mit Moderation/Intelligence | läuft |
| Konto/Einstellungen | Lead | `src/app/{login,account,settings}/**` | services/account, store, ui | 3 Routen | ✅ |
| Integration/QA | Lead | global | alle | typecheck/build/test, Screenshots, Reports | ausstehend |

## Stop-Regeln je Slice

- Keine Änderungen an shared files (services, contracts, fixtures, i18n,
  primitives, shells, tailwind, package.json). Fehlende Service-Funktionen
  werden gemeldet, nicht selbstgebaut.
- Build-/Typfehler außerhalb des eigenen Bereichs werden gemeldet (Lead fixt).
- Kein Commit; Lead integriert.

## Qualification (unabhängig)

Browser-Checks, Responsive-Screenshots (320→3440), Theme/Dichte/Sprache,
Interaktionsabläufe, 0-EUR-Grenze, keine realen Nebenwirkungen.
