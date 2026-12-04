# BMD-ADR-021: Player Choice and Weighted Discovery

- Status: Accepted for the conceptual frontend
- Date: 2026-12-04
- Scope: local mock experience in `bismut-moddb-web`

## Context

The existing demo had a Player Choice route, but it presented editorial
recommendation groups as a single undifferentiated list. The homepage's public
ranking did not explain how community sentiment and reach relate, and visitors
could not tune that balance for their own discovery.

## Decision

1. Player Choice is a first-class community discovery area. It shows why a
   project is recommended, the aspects players value, reported trade-offs, and
   multiple community views. Editorial selections are identified separately
   from community rankings.
2. The public default remains balanced: 50% community rating and 50% reach.
   Personal discovery may change those weights with Community First (80/20),
   Balanced (50/50), Popular First (20/80), or a custom 5-point slider.
3. Missing ratings are neutral. They do not count as negative feedback; low
   sample sizes move observed sentiment toward neutral and remain visibly
   confidence-limited.
4. Ranking calculations belong in typed services. Components present the
   results, basis, labels, and user controls; they do not own ranking rules.
5. Preferences persist locally in the demo browser. This decision originally
   introduced no real ModDB integration; the read-only public V1 catalog adapter
   is added later by BMD-ADR-022. Accounts, backend writes, downloads, and
   publishing remain outside this decision.
6. Mod, modpack, and collection cards retain a shared visual language while
   using kind-specific semantic accents. Ranking position, rating, and
   recommendation rationale remain distinct signals.

## Consequences

- The homepage can lead with player outcomes and offer direct entry to Player
  Choice and personalized discovery.
- The mock contracts and fixtures need representative positive and negative
  experiences, ranking groups, and clear editorial provenance.
- User weighting is a local presentation preference, not a public vote or a
  change to the 50/50 public default.
- These choices qualify only the conceptual frontend; production policy,
  moderation thresholds, and backend ranking remain unimplemented.

## Qualification

See `docs/QUALIFICATION_REPORT.md` for build, interaction, responsive, and
visual evidence for this decision.
