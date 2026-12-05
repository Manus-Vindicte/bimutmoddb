# BMD-ADR-023: Bismut-native Modpacks and Collections

- Status: Accepted for the conceptual frontend
- Date: 2026-12-05
- Scope: `bismut-moddb-web`; public catalog and local mock workspace flows

## Context

The Vintage Story ModDB API exposes individual project records and a tag named
`Modpack`. A ModDB record with that tag can be a mod, an `other` project, or an
external pack manager. It does not represent a Bismut manifest, lockfile, or
curation contract. Bismut also has separate public routes and workspace flows
for modpacks and collections; those need product semantics owned by Bismut.

## Decision

1. **Bismut Modpacks are reproducible compositions.** A pack references source
   Mods, records selected release/version references and a target Vintage Story
   game version, distinguishes required and optional entries, and exposes
   dependency, conflict, compatibility, validation, manifest and lockfile
   states. The pack's owner is responsible for its choices and maintenance.
2. **Bismut Collections are editorial sets.** A collection may reference Mods
   and Bismut Modpacks. It stores a curator, ordering, rationale or notes,
   audience and visibility. It does not claim that its members are compatible,
   version-locked or installable together.
3. **Vintage ModDB is the source for individual Mods.** Bismut records can
   reference those projects and releases; they do not copy ModDB binaries.
4. **Upstream ModDB entries tagged `Modpack` remain a separate reference.** They
   are discoverable at `/vintage-modpacks`; they are not silently promoted into
   the Bismut `/modpacks` catalog or treated as Bismut manifests.
5. **Current public examples are conceptual fixtures.** The site must label
   them as such. Workspace creation and builder controls remain local mock
   flows until a Bismut backend and publication policy exist.

## Consequences

- `/modpacks` explains and lists Bismut pack concepts, with a direct route to
  the workspace builder.
- `/collections` explains editorial curation and links to the collection
  workspace.
- `/vintage-modpacks` preserves the read-only external ModDB tag discovery with
  explicit source labeling and links to original records.
- The public detail and workspace views should keep manifest/lockfile concepts
  visually distinct from collection notes and ordering.

## Non-goals

- No production backend, user account, publishing, file upload, mod download,
  generated lockfile, compatibility guarantee or installer is introduced by
  this decision.
- No Upstream ModDB tag or title is treated as verified evidence that a set of
  mods is compatible.

## Qualification

See `docs/QUALIFICATION_REPORT.md` for current build, route, interaction and
responsive evidence. Fixture behavior proves only the conceptual mock flow.
