# custom-native-permission-link-freeze-k224

## Goal
Deliver recursive link-aware filesystem freezing composed with unchanged k221.

## Done when
Record every encountered link, literal target and resolved target (including
intermediate/ancestor aliases), resolved regular files and directory contents.
Refuse dangling/cyclic links, unsupported types and changed topology. Preserve
external completion anchors, original-start timing, exclusive outputs, explicit
initially empty output exclusions and partial failures. Refuse self-reference
through aliases. Re-enumerate at consumption to catch new/deleted files and
changed/missing targets or links. Exercise the actual consuming API with coherent
framework-style links and rejecting filesystem/timing/receipt controls. Retain
runnable receipts over predecessor tools and a real linked host input, verifying
before/after and revalidating k221 unchanged. Document limits; allocate no guest
and claim no native admission or complete dependency/environment discovery.

## Decisions (running log)

Compose rather than modify k221: freeze every resolved regular file and a separate
topology inventory, then require re-enumeration AND k221 reader at consumption.
Following links without topology misses retargeting and directory additions;
copying the writer would duplicate its integrity contract.


The dot-dot control failed on Node 26.8.2: readFileSync followed the actual link,
while ordinary realpathSync tried a lexically normalized wrong target. A minimal
three-way control confirms realpathSync.native matches the kernel read. Use that
API for new canonical checks, cite its versioned official documentation beside
the call, and retain component-wise topology recording. k221 receives already
resolved regular paths and remains unchanged.

The single adversarial review found that an external intermediate alias target's
directory mode and unrelated sibling bytes could change undetected. The mode gap
is actionable: the consuming regression failed, then passed after link records
bound resolved target kind/mode. The sibling concern was contract ambiguity:
ancestor resolution freezes the reached suffix plus alias metadata, not unrelated
siblings (otherwise /tmp would imply the entire temporary tree). Document this
scope and pin it with a positive sibling-change control. Final directory-link
entries remain fully recursive. The executable seam covers the correction; no
second reviewer is needed or commissioned.

The retained tools/link-freeze-k224 root generates and revalidates all 32 named
controls, with unchanged k221 prerequisite replay. Direct CLI consumption reports
31 topology entries, 27 frozen files and one real Node link, with native admission
and qualification false. The temporary control root also replays successfully.
The scoped input corpus is fully checked before/after its filesystem controls;
complete environment closure remains k225, so k222/k215 stay live.

## Implementation plan

1. Write link-freeze.test.mjs with framework-style link and changed-target cases;
   observe RED through the real API.
2. Implement link-freeze.mjs enumeration and unchanged k221 writer/reader
   composition with external receipts, explicit exclusions and alias refusal.
3. Add chain/cycle, missing/extra entry, metadata, self-reference, late-freeze
   and corruption controls; verify GREEN.
4. Add controls.mjs and LINK-FREEZE.md. Freeze complete control inputs before
   measuring, verify afterward, retain exact commands and per-case replay results.
5. Review the topology/receipt contract, retire this child and seal the focused
   jj change including decomposition. k225 remains live.
