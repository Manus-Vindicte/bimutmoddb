# Deployment readiness — Bismut ModDB conceptual preview

## Runtime shape

- Next.js 15 App Router with server rendering and server-side API reads. Host as
  a Node.js service; static export is not supported by this application.
- Supported runtime: Node.js `>=18.18.0`, `>=19.8.0`, or `>=20.0.0` as declared
  by the pinned Next.js package. Qualification in this workspace uses Node.js
  24.17.0 and pnpm 12.14.0.
- Build command: `pnpm install --frozen-lockfile && pnpm build`.
- Runtime command: `pnpm start`. Next.js reads the host-provided `PORT`;
  `pnpm start:local` explicitly binds the registered local preview port 20019.
- No application secrets or required environment variables are currently used.
- The homepage, `/mods`, `/vintage-mods`, and `/vintage-modpacks` make bounded
  server-side HTTPS GET requests to `mods.vintagestory.at`; mod logos load from
  `moddbcdn.vintagestory.at`. Successful API responses use a bounded, five-
  minute process-local cache because the official full-list payload exceeds
  Next.js Data Cache's 2 MB limit. The host must allow outbound HTTPS to these
  hosts.
- Creator package intake stores ZIP/DLL files in browser IndexedDB only; it
  does not upload, publish, or expose them to the public catalog.

## Product boundary

This is a conceptual preview, not a production modding platform. Login,
accounts, reviews, libraries, publishing, creator tools, moderation, analytics,
and workspace changes use illustrative fixtures or browser-local demo state.
The homepage and live mod catalog/search/detail reads use actual upstream
Vintage ModDB records. `/vintage-modpacks` is a separate read-only reference of
upstream projects with the official `Modpack` tag. Bismut Modpacks and
Collections are native Bismut concepts; their current public entries, reviews,
profiles, publishing, workspace state and analytics use illustrative demo
data. The site does not write to ModDB or perform downloads. Do not collect
real user data or expose demo credentials as production authentication.

## Qualification evidence

Update this section after each final candidate build. A local production build
and route/interaction checks do not equal an approved public release.

| Check | Result | Evidence |
|---|---|---|
| Frozen install | PASS | `pnpm install --frozen-lockfile`; exit 0; lockfile unchanged |
| Typecheck and unit/contract tests | PASS | `pnpm typecheck`; `pnpm test`, 56/56 |
| Production build | PASS | `pnpm build`, 49 routes; 7 existing lint warnings in unchanged files |
| Production start honors `PORT` | PASS | `pnpm start` with `PORT=20020`; server ready |
| Route and interaction smoke | PASS | 49/49 routes; 17/17 core interactions |
| Native Modpack and Collection concepts | PASS | Public routes explain Bismut manifests/lockfiles versus editorial collections; workspace draft/create flows stay in Bismut areas; conceptual fixtures are labeled |
| Vintage Modpack-tag reference | PASS | `pnpm qualify:live-catalog -- http://localhost:20020`; 13 upstream `Modpack`-tag entries (12 per page), scoped search and live detail, explicit separation; desktop/mobile screenshots |
| Creator package intake | PASS | ZIP validated, SHA-256 shown, IndexedDB blob and draft persist after reload; desktop/mobile screenshots in `evidence/creator-mod-intake/` |
| Responsive display qualification | PASS | 230 screenshots, 9 viewports, Light/Dark; 0 overflow and browser-error findings |
| Player Choice flows | PASS | 24 screenshots; 7/7 interactions |
| Keyboard/focus | PASS | Skip link first; 10 focus stops; visible focus indicator |
| External preview/deployment | PARTIAL | Protected Preview deployment `bismut/bismut-moddb-preview` at `https://bismut-moddb-preview-9w3de455e-bismut.vercel.app`, built from `90f1eb05d85df4b77f13b0f94757bd7021490692`; Vercel Authentication is enabled. Authenticated CLI requests returned HTTP 200 for `/`, `/vintage-mods`, and `/vintage-mods/1745` (live ModDB record “ImGui”). Interactive browser login and post-login route checks remain unverified. |

## Local production preview

```powershell
pnpm install --frozen-lockfile
pnpm build
$env:PORT = "20020"
pnpm start
```

The workspace port block is registered as `bismut-moddb-web` (`20018` CDP,
`20019` dev, `20020` localhost). Run the workspace port-registry preflight
before starting or stopping a local server.
