# custom-native-permission-load-inventory-k238

## Goal
Deliver executable static Mach-O load-command inventory and consuming byte/topology
freeze for all five retained compiled/deployed/instrument binaries.

## Done when
Revalidate k236 and its predecessors with exact original commands. Record every
load command, parsed dependency kind/name/version and loader/rpath/environment
string. Preserve opaque commands and explicitly unresolved dependencies. Freeze
original bytes, source/reference provenance, direct tool roots, aliases and
resolved targets through unchanged k224/k221; exercise missing/changed/late/
unenumerated reads through the consumer, with immutable runnable per-case receipts.
No dependency resolution, full environment, signature trust, current deployment,
metadata completeness, native admission or guest allocation claim. Reconcile
all original k222 conditions in the handoff. k223 retains startup recipe work.

## Context
See tools/load-inventory/LOADS.md under docs/research/custom-permission-row-evidence.
The complete environment work remains k239 with every parent condition retained.

## Decisions (running log)

k236 exact replay passed all 19 source cases and unchanged predecessors. Tier 2
graph generation 2026-09-15T16:58:30Z has no recorded gap for link/signing freeze
sources; source-inventory runner metadata changed, so direct source was read.
Use the existing byte/topology consumer seam and a separate static parser; do not
modify frozen predecessor tools. The first parser control failed against an empty
inventory, then passed after implementation. Consumer controls exposed a JSON
round-trip prototype mismatch; normalizing the returned map fixes that boundary.

The actual development consumer at /tmp/load-k238-development-l91jvt passes all
five pinned binaries. Original compiled/deployed pairs have 71 commands and 52
parsed library/loader declarations; k203 has 69 and 49. The instrument retains
Xcode and .build/out/Products/Debug/PackageFrameworks run paths, so host-path or
original-binary substitution cannot establish its guest resolution. No install
name was probed and no unavailable runtime is inferred. The final runner will
replay all predecessors and retain a separate immutable receipt after review.

The bounded fresh reviewer found one actionable documentation overclaim: ownership
was not checked by the inherited byte/topology freeze. Remove that guarantee and
retain ownership under full metadata in k239. A separate FIFO regression failed
by timing out before the regular-file guard, then passed after the guard. All 41
controls pass. No second reviewer is needed for the directly demonstrated guard
and prose correction. Final source edits are complete before retained generation.

Retained tools/loads-k238 generation and independent exact-command replay both
passed all 41 named controls, all five binaries and unchanged k236/predecessors.
Both launcher commands exited 0 with empty stderr, and every per-binary summary
matched. The external result.json SHA-256 is
`c5882930de4859dd35c37d9c24f79cbbc7d0d0de45aa32e024dc6d1e41733b75`.
The root retains original publication/start times, before/after consumer results,
all output hashes and exact launcher receipts. k237 remains live through k239;
no ancestor closes and all native gates remain closed.
