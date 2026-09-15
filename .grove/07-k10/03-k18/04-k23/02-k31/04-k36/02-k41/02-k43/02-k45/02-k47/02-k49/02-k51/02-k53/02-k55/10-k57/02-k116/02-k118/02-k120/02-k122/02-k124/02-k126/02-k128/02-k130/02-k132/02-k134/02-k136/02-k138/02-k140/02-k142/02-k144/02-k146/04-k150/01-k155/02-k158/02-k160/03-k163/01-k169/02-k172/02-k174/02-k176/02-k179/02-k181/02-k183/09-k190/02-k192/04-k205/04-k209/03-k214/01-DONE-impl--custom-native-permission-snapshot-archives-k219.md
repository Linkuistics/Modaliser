# custom-native-permission-snapshot-archives-k219

## Goal
Deliver immutable compressed phase archives with an independently runnable reader,
complete-worker checks and executable positive/rejecting controls.

## Done when
Adapt the retained independent snapshot seam in a new tools/archive directory.
Store compressed and decoded lengths/digests, exclusive references and one writer
per setup/measurement/cleanup output. Preserve valid prefixes on write failure;
never resume an existing phase. Check both bounded 512-row streams for continuous
coverage and identical overlap. Enforce raw pendingAtEnd=false and every native
delivery's matching raw finish and causal return even after a qualifying pair.
An incomplete cap stays incomplete; no trimming, extension or cleanup stitching.
Preserve and revalidate the exact k203 controls and unchanged strict oracle.
Publish executable controls, immutable receipts and dependency inventory. No guest.

## Implementation plan
Use Node built-ins and the existing .mjs convention. Adapt snapshot.mjs to retain
both encodings' identities. Add archive.mjs for exclusive phase creation, ordered
snapshot references and immutable sealing; add read.mjs for offline checking.
Copy the strict witness and causal oracles unchanged and bind their provenance.
Write rejecting controls first for decoded identity, ownership, duplicate/missing
references, overlap/gaps, occupied/unmatched/skewed tails, and phase/cap mixing.
Retain coherent synthetic archives and receipts in a new output root, verify
all inputs after controls, then document exact commands and limitations.

## Result

Implemented the archive slice in tools/archive/ beneath
docs/research/custom-permission-row-evidence. ARCHIVES.md documents the writer,
reader, unchanged oracle boundary and exact replay commands. The immutable
tools/archive-k219/result.json binds 18 archived controls, 11 passing tests,
source/dependency identities and successful k203 revalidation. Decoded identity
and the review's missing worker-result lower bound both had failing-then-passing
regressions. The single reviewer finding is actionable and fixed; no second
review was used. Predecessor artifacts remain unchanged.

Graph Tier 2 generation 2026-09-15T13:44:28Z has matching predecessor coverage;
new archive paths were not tracked, so exact authored source and executable
receipt verification supply their evidence. No guest or native slot was used.
The lifecycle monitor and complete k214 reconciliation remain with k220.
