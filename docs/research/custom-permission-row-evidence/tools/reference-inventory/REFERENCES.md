# Reference and bootstrap inventory

This is k226's bounded pre-allocation input check. It consumes the unchanged
k224 link-aware freeze and k221 file freeze. It checks three retained executable
identities, exact original/copied build receipts, replacement-source bytes and
six unchanged bootstrap files. It always returns `completeEnvironment:false`,
`nativeAdmission:false` and `nativeQualification:false` on successful consumption.
No guest, permission operation, build, installation or application launch occurs.

## Reproduce

From the repository root:

```sh
node --test docs/research/custom-permission-row-evidence/tools/reference-inventory/check.test.mjs
node docs/research/custom-permission-row-evidence/tools/reference-inventory/controls.mjs /tmp/new-reference-controls
node docs/research/custom-permission-row-evidence/tools/reference-inventory/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/reference-inventory-k226
```

Generation requires a new directory and preserves partial failures. Revalidation
compares every named test outcome and every retained output digest, checks actual
subject bytes and original freeze timing, and revalidates k224 (including its
k221/lifecycle/composition/instrument predecessors). It runs only synthetic
filesystem tests in disposable private directories. All actual candidate binaries
are read, never executed. Original receipt paths must remain available; missing
bytes refuse and cannot be supplied by allocating a guest.

The exact expected subjects are:

| Role | Retained executable SHA-256 |
| --- | --- |
| Rejected reference | `a813743c621a8485b1151e4e9836b117c019810a554100c5c40cf51b08adb615` |
| Original repaired reference | `02de70cc65c0b4c3bbd702b99cafd1030adb7de6f659c2eb62bdf3e8cc620754` |
| Actual k203 instrument | `79797c0cfbca39a99c3385b37f7608e5e308d3178ebd2afd4471effaae2862ba` |

The specification written by `controls.mjs` records absolute original and copied
receipt paths. Both copies must match their original receipt byte for byte.
The instrument result and build result must agree on the executable path/digest
and ordered bootstrap identities. The six current bootstrap files match BOTH
original before/during maps and the instrument before/during maps. A bootstrap
entry in the source replacement map or engine replacement refuses even if its
bytes would match. Every declared replacement source is read and hashed too.
This consumes build claims; it does not independently reconstruct compilation.

## Interface and trust boundary

`createReferenceFreeze(specPath, newOutputDirectory)` returns an external anchor
`{path, sha256, publishedAtMs}`. Persist all three fields outside `completed.json`.
The version-1 JSON spec names normalized absolute `repo`, `rejectedReceipt`,
`repairedReceipt`, `rejectedCopy`, `repairedCopy`, `instrumentResult`,
`instrumentBuild`, `instrumentBefore`, `instrumentDuring` and `replacements`.
Its `expected` object carries trusted `rejected`, `repaired` and `instrumented`
SHA-256 identities. The generic API supports separate synthetic fixtures; the
actual controls runner pins the protocol's exact three hashes above.

Creation enumerates the semantic reads, freezes them, then compares a second
inventory. Its explicit plan includes these tools, unchanged link-freeze/freeze
tools, the resolved Node executable, all semantic-read files and the input spec.
The plan has an explicit empty exclusion list. It grants no output exclusions
inside any subject. k224 pins aliases, directory membership and resolved bytes.

`verifyReferenceFreeze(receiptPath, trustedSHA256, originalStartupMs, publishedAtMs)`
checks the outer digest and publication time, verifies k224, independently
re-enumerates semantic inputs and requires each one in the verified topology,
then verifies k224 again. A self-consistent smaller freeze cannot omit a required
bootstrap file. Pass the original startup time, never a retry's current time.
The CLI exposes these same two operations; `check.mjs --help` gives examples and
exit codes. Failures produce a nonzero exit and a JSON reason with native
admission false. A refusal is evidence to retain, not native acceptance.

The controls root freezes inputs before its synthetic-test interval and checks
them afterward. Test stdout/stderr and completed launcher status are separate
outputs. Predecessor replay occurs before that interval; predecessor checkers own
their transitive input validation. The external root binds outputs without
hashing itself. Integrity assumes a trusted retained root and comparable clocks;
these are write-once APIs and digest checks, not filesystem immutability flags or
authentication against replacement of every anchor. Inputs must remain quiescent;
sequential reads do not detect changes restored between observations.

## Remaining environment work

k225 remains live through k227, which retains every original k222 condition:

| Original environment requirement | This increment / remaining owner |
| --- | --- |
| Actual repaired instrument, both original references/build receipts, six bootstrap identities | Checked here with actual bytes and copied build receipts; full build-input reconstruction remains k227. |
| Copied rejected source and complete host/build/dependency/toolchain inputs | Copied rejected build receipt only here; full copied source and transitive enumeration remain k227. |
| Linker/runtime/dynamic resources, metadata and signing normalization | k227; no xattr/ACL/resource-fork or signing identity claim here. |
| Guest bundle/Code/companion/fixture/profile/helper/monitor/runtime sys | k227; no guest exists for this increment. |
| Immutable golden identity, actual OS build/architecture/display and Code resources before allocation | k227; a TestAnyware golden-name listing does not establish these. |
| Protocol/common source/prelude/tools and explicit output boundary | k227 owns complete protocol/environment scope; this bounded tool's explicit roots/exclusions are frozen here. |
| Missing/changed/late/unenumerated dependency controls through the consumer | Runnable controls here cover reference/bootstrap reads only; k227 owes full-environment controls. |
| Completed external receipts and before/after digests | Retained root below; k227 must bind its complete environment and k223 its startup recipe. |
| Concrete subject/setup limits to k193/k197; no compensating attempt | Any refusal closes this check. No concrete native infeasibility was established by a session-fit split; all native gates stay closed. |

In particular, file hashes do not establish signing normalization, runtime-loaded
libraries, the guest's responsible observer process, startup branches or native
callback feasibility. k223 still owns recipe admission. These experiment receipts
add no application persistence or crash recovery.

## Review correction

The bounded review identified one actionable omission: a subject-only freeze
could omit the implementation and Node roots while passing consumption. The
regression reproduced acceptance of that smaller freeze before the fix. The
consumer now requires every implementation directory and the running resolved
Node executable as explicit roots and refuses any exclusion. k224 then checks
the full recursive contents of those roots. The retained controls include that
rejection as well as omission of an individual bootstrap input. This correction
is covered at the actual consuming interface; no second review was commissioned.
