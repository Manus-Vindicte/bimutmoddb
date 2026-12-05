# BMD-ADR-022: Vintage ModDB read-only catalog adapter

- Status: Accepted for the local conceptual website
- Date: 2026-12-04
- Scope: `bismut-moddb-web`; public Vintage Story ModDB API V1

## Context

The first useful real-data function needs to read and normalize public Vintage
ModDB catalog data. The existing `Bismut.Lib.System.Core.Importers.ModDbNetworkImporter`
is a C# batch importer into `CatalogDocument`; it is not a web client contract
and cannot be imported by this Next.js application.

## Decision

1. Use only the official public V1 API over HTTPS and GET requests.
2. Keep network access in a server-side service adapter. Validate responses at
   runtime and map upstream field names to typed local DTOs.
3. Bound query length, result count, response bytes, and request duration; cache
   successful responses for five minutes.
4. Provide live search and read-only mod details. Link users to the upstream
   page for full descriptions and downloads.
5. Strip upstream description markup into a bounded plain-text excerpt. Never
   render upstream HTML or interpret upstream tags as game-version guarantees.
   Keep upstream popularity metrics separate from Bismut community ratings and
   Weighted Discovery.
6. Do not add authentication, writes, publishing, download execution, or
   persistence of upstream records.
7. On API or schema failure, show an explicit unavailable state. Do not replace
   it with fixture results labeled as live.
8. The Vintage ModDB `Modpack` tag is an upstream discovery signal only. Its
   records stay separate from Bismut-native pack manifests and collections;
   the reference list is exposed at `/vintage-modpacks`.

## Reuse

The existing Bismut library importer was inspected read-only. Its bounded ID
batch, response-size checks, provenance, normalization, and fail-safe approach
informed the adapter. The web adapter is an idiomatic TypeScript implementation
because the donor is C# and produces a different catalog document contract.

## Qualification

Automated adapter contract tests and the local build/test results are recorded
in `docs/QUALIFICATION_REPORT.md`.

## Source

- [Official VS Mod DB API V1 documentation](https://github.com/anegostudios/vsmoddb/blob/master/README.md)

## Amendment (2026-12-05): Release download deep links

The owner directed that release downloads be offered with direct links. The
official V1 detail response exposes each release's `mainfile` CDN URL,
`filename`, `fileid` and download count. The adapter therefore maps a bounded
release download link per release.

Rules added on top of the original decision:

1. The release `mainfile` URL is exposed only when it is HTTPS and its hostname
   is on the ModDB allow-list (`moddbcdn.vintagestory.at`,
   `mods.vintagestory.at`). Everything else is dropped.
2. The link is plain navigation (`target="_blank"`). The site hosts, caches,
   proxies, verifies and persists no mod binaries.
3. Installation remains out of scope. Installing a mod requires filesystem and
   game access; that is the Bismut Launcher's role. The website keeps the
   Launcher handoff as a local mock flow.
4. When a release has no trusted `mainfile`, the UI falls back to the ModDB
   project page instead of hiding the entry.
5. Upstream changelog markup is not rendered; any plain-text use stays bounded
   like the description excerpt.
