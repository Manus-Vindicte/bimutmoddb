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
- The Vintage Story ModDB catalog makes bounded server-side HTTPS GET requests
  to `mods.vintagestory.at`. The host must allow outbound HTTPS to that host.
- Creator package intake stores ZIP/DLL files in browser IndexedDB only; it
  does not upload, publish, or expose them to the public catalog.

## Product boundary

This is a conceptual preview, not a production modding platform. Login,
accounts, reviews, libraries, publishing, creator tools, moderation, analytics,
and workspace changes use illustrative fixtures or browser-local demo state.
Only Vintage ModDB catalog search and detail reads use the real upstream API;
the site does not write to ModDB or perform downloads. Do not collect real user
data or expose demo credentials as production authentication.

## Qualification evidence

Update this section after each final candidate build. A local production build
and route/interaction checks do not equal an approved public release.

| Check | Result | Evidence |
|---|---|---|
| Frozen install | PASS | `pnpm install --frozen-lockfile`; exit 0; lockfile unchanged |
| Typecheck and unit/contract tests | PASS | `pnpm typecheck`; `pnpm test`, 52/52 |
| Production build | PASS | `pnpm build`, 49 routes; 7 existing lint warnings in unchanged files |
| Production start honors `PORT` | PASS | `pnpm start` with `PORT=20020`; server ready |
| Route and interaction smoke | PASS | 49/49 routes; 17/17 core interactions |
| Creator package intake | PASS | ZIP validated, SHA-256 shown, IndexedDB blob and draft persist after reload; desktop/mobile screenshots in `evidence/creator-mod-intake/` |
| Responsive display qualification | PASS | 230 screenshots, 9 viewports, Light/Dark; 0 overflow and browser-error findings |
| Player Choice flows | PASS | 24 screenshots; 7/7 interactions |
| Keyboard/focus | PASS | Skip link first; 10 focus stops; visible focus indicator |
| External preview/deployment | Not performed | No host target or public release authorization in scope |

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
