# Link-aware filesystem freeze

k224 composes recursive link/topology enumeration with the unchanged k221
`createFreeze` / `verifyFreeze` implementation. k225 must still enumerate the
complete actual host/build/toolchain/linker/runtime and guest/golden environment.
This tool discovers the filesystem contents reachable from declared roots; it
does not discover imports, dynamically loaded resources, libraries or frameworks.
No guest is allocated and every result keeps native admission false.

## Commands

From the repository root:

```sh
node --test docs/research/custom-permission-row-evidence/tools/link-freeze/link-freeze.test.mjs
node docs/research/custom-permission-row-evidence/tools/link-freeze/controls.mjs /tmp/new-link-controls /opt/homebrew/bin/node
node docs/research/custom-permission-row-evidence/tools/link-freeze/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/link-freeze-k224
```

Generation requires a new output directory and an actual link to the running Node
executable. It revalidates k221 first, which checks its retained lifecycle and
composition predecessors. That prerequisite replay precedes the new measured
filesystem-test interval; its transitive validation remains with k221. The new
interval freezes this complete tool directory, the original freeze tools and
retained k221 root, the linked Node executable, and the exact generated plan.
It compares all those inputs before and after running the synthetic filesystem
tests. Private scratch fixtures are the deliberately mutable control subjects.
Revalidation compares named test outcomes, not just totals, and checks the exact
recorded output hashes. Logs and completed launcher status are retained separately.

## Consumer interface

`createLinkFreeze(planPath, newOutputDirectory)` returns an external anchor
`{path, sha256, publishedAtMs}`. Persist the entire anchor outside its receipt.
The plan uses k221's shape: `{version:1, roots:[absolutePaths], exclusions:[]}`.
Roots may be files, recursive directories or symbolic links. Overlapping resolved
roots refuse. Output parent directories must already exist. Creation is exclusive;
failure preserves partial files and never authorizes overwriting them.

`verifyLinkFreeze(receiptPath, trustedSHA256, originalStartupMs, publishedAtMs)`
re-enumerates topology, calls the unchanged k221 reader, then enumerates again.
Missing/changed bytes, added/removed directory entries, changed modes, literal
link targets, intermediate aliases and resolved targets refuse. Supply the actual
original start and post-publication timestamp, never the time of a later retry.
The outer receipt anchors the inner completion receipt and topology digest; the
inner receipt freezes every reached regular file, the topology and generated plan.
Both receipts must precede the supplied start. The receipt directories admit only
their declared files. This is integrity under a trusted external anchor, not
authentication against someone who can replace that anchor.

Each link records its literal target, native resolved path, target type and mode. Resolution records
all intermediate and ancestor link hops, preserving filesystem ordering of `..`.
Directory links encountered as input entries recursively include their contents;
ancestor aliases include the reached suffix, not unrelated siblings under an
ancestor such as `/tmp`. Repeated aliases share the resolved file inventory.
Directory cycles, dangling links, unsupported filesystem types and resolution
over 40 link hops refuse. That conservative bound is not a platform guarantee.

The bounded adversarial review found that an external intermediate alias's target
directory mode could change undetected. A consuming regression reproduced this;
link records now bind the target type and mode too. Unrelated sibling contents
under an intermediate ancestor remain outside the declared file's scope: the
same control permits a sibling-content change but refuses a target-directory
mode change. A declared directory root or final directory-link target still
includes every descendant. The review's broader sibling-content concern was a
contract ambiguity, resolved by this explicit scope, not a completeness claim.

The dot-dot control exposed a Node 26.8.2 difference: its ordinary JavaScript
`realpathSync` attempted a normalized wrong target while `readFileSync` reached
the actual file. The new resolver uses the documented native
[`realpath(3)` API](https://nodejs.org/docs/v26.8.2/api/fs.html#fsrealpathsyncnativepath-options)
and records component-wise topology alongside it. k221 receives resolved regular
paths and is unchanged. The retained receipt pins the exact Node executable.

Exclusions are canonical, explicit subtrees strictly below a declared root.
They must initially be absent or empty directories. New output inside them is
allowed; a link that makes such output an input refuses. Receipt storage must be
external to every reached input tree, including trees outside declared roots
reached through directory links. No implicit ignore, extension filter or silent
link omission exists.

## Limits and handoff

Quiescent inputs and trusted comparable wall-clock timestamps remain assumptions.
These sequential inventories are not an atomic snapshot and cannot detect a
change restored between reads. They bind file bytes, POSIX modes, directory names
and link topology, not xattrs, ACLs, resource forks, mount identity or signing
metadata. The supported environment is the current POSIX macOS host; other
filesystem/path semantics need separate qualification.

k225 owns every remaining original k222 requirement: complete dependency
enumeration, linker/runtime resources, golden immutable identity and OS build,
Code archive, both candidate references/builds, repaired instrument, bootstrap,
protocol/prelude, guest bundle/companion/fixtures/profile/runtime sys, and signing
normalization. A selected corpus or passing synthetic fixture does not discharge
any of those obligations. k223 owns startup recipe and native admission evidence.
The application live-state ADR remains unchanged; these are offline experiment
artifacts, not application crash recovery.
