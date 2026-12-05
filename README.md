# Bismut ModDB — Conceptual Frontend (V0.1)

Eigenständige, lokal ausführbare konzeptuelle Website der Bismut-Modding-Plattform
(Vintage-Story-Mods, Modpacks, Collections). **Alles hier ist eine Demo: alle
Daten, Accounts, Trust-Werte, Analysen und Publishing-Ergebnisse sind
fiktiv generierte Fixtures. Keine echten Nutzer, keine echten Downloads,
keine echten Nebeneffekte.**

Auftrag: GOAL-BMD-001 / PT-BMD-001-CONCEPTUAL-FRONTEND-FOUNDATION-V1.
Q20-Quellpaket war lokal nicht auffindbar; Entwicklung erfolgt eigenständig
auf Basis des PT-Dokuments und der Read-only-Referenz-Repositories
(Begründung: `docs/DECISION_LOG.md`, D-001).

## Stack (gepinnt)

- Next.js 15.5.29 (App Router) · React 19.3.1 · TypeScript 5.9.3
- Tailwind CSS 3.4.19 · Mineral-Design-Tokens als CSS-Variablen
- zod 3.25.76 (Runtime-Validierung der Contracts) · lucide-react 1.87.0
- Vitest 3.2.7 (Unit/Contract-Tests) · Playwright 1.65.2 (Browser-Qualifikation)

## Lokal starten

```bash
pnpm install
pnpm dev        # http://localhost:20019 (registrierter Workspace-Port)
pnpm build      # Produktions-Build (lokal)
pnpm start:local # Produktions-Build am registrierten Workspace-Port 20019
pnpm test       # Vitest-Suite
pnpm typecheck  # tsc --noEmit
pnpm qualify:routes # alle gebauten Routen gegen lokalen Server prüfen
```

## Production host

This is a Node.js server application, not a static export. Deploy with Node.js
20 or newer and pnpm: `pnpm install --frozen-lockfile`, `pnpm build`, then
`pnpm start`. The start script respects the host-provided `PORT` environment
variable. No application secrets or environment variables are required. The
Vintage ModDB catalog is fetched server-side from its public API; hosting must
allow outbound HTTPS to `mods.vintagestory.at`. Other account, publishing,
workspace, and moderation behavior remains simulated in local demo state.

Use the platform's preview/staging environment first. This repository does not
configure or trigger a public deployment.

Playwright-Browser einmalig installieren (kostenlos, lokal):
`npx playwright install chromium`
Screenshot-Qualifikation: `node tools/qualify-screenshots.mjs` (Ergebnisse in `evidence/`).

## Architektur

```
src/
  contracts/    TypeScript-Verträge + zod-Schemas (Konzept, vorläufig)
  fixtures/     Deterministische, fiktive Demo-Daten + Registry
  services/     Typisierter Mock-Service-Layer (Adapterschnittstelle),
                isolierter State mit Reset; spätere Live-Adapter nutzen
                exakt dieselbe Schnittstelle
  ui/           Mineral-Tokens, Primitives, Domain-Komponenten, Layouts
  i18n/         DE/EN-Seed (DE default)
  app/          Next.js App Router – alle Routen laut Route Registry
docs/           Decision Log, Route Registry, Reports, Assignment Manifest
tests/          Vitest-Suite (Contracts, Fixtures, Services)
tools/          Qualifikations-Skripte (Screenshots)
```

## Grenzen (Hard Boundaries)

Kein produktives Backend, keine echten Auth-/Publishing-/Download-Operationen,
kein öffentliches Deployment, keine Kosten. Alle produktiven Integrationen sind
als typisierte Mock-Adapter simuliert. Demo-Banner auf allen Seiten.
