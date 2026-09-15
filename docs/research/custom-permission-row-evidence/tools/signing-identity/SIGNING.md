# Frozen signing-normalized binary identity

This is k230's bounded executable comparison for the environment consumer k229.
It implements the existing experiment rule from
[native-permission-row-entry](../../../../specs/native-permission-row-entry.md):
exclude the trailing signature payload, zero `LC_CODE_SIGNATURE.datasize` and
`__LINKEDIT.filesize`, and compare every remaining byte. Raw identities for both
files, including their different signature tails, remain frozen.

## Reproduce

From the repository root:

```sh
node --test docs/research/custom-permission-row-evidence/tools/signing-identity/binary.test.mjs docs/research/custom-permission-row-evidence/tools/signing-identity/check.test.mjs
node docs/research/custom-permission-row-evidence/tools/signing-identity/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/signing-k230
```

To produce a separate controls receipt, pass a new output directory:

```sh
node docs/research/custom-permission-row-evidence/tools/signing-identity/controls.mjs /tmp/new-signing-controls
```

Creation is exclusive and preserves partial failures. Verification creates only
disposable synthetic filesystem fixtures. Neither command builds, signs, installs,
launches or otherwise runs a candidate. No guest is created or queried. The original
temporary binary paths must remain readable; missing exact subjects refuse and
cannot be supplied by a compensating native attempt. Native admission and native
qualification remain false, including on a successful consistency result.

## Exact comparison boundary

`binary.mjs` exports `compareBytes(compiledBuffer, deployedBuffer)`. It supports
thin little-endian 64-bit arm64 `MH_EXECUTE` files, as used by the retained
subjects. It validates the load-table extent/count, command alignment and bounds,
segment command/section lengths, unique signature and `__LINKEDIT` commands,
safe integer file ranges, and the nonempty signature tail within `__LINKEDIT`.
Other segments cannot overlap that tail. Unknown commands stay in the compared
prefix. Relevant field offsets and alignment were checked against Apple's
[Mach-O header](https://github.com/apple-oss-distributions/xnu/blob/xnu-12377.1.9/EXTERNAL_HEADERS/mach-o/loader.h);
the code carries that source beside the parsing decision.

The two files must have the same signature offset and the same positions for
both normalized commands. It copies each prefix before zeroing those exact four-
and eight-byte fields, so the supplied buffers remain unchanged. Any other prefix
difference refuses, even if the caller supplies a matching hash for the changed
file. This parser is deliberately narrower than the platform loader; it does not
validate every load command's semantics or the cryptographic signature contents.

**Normalized equality does not verify signature trust.** The result explicitly
reports `signatureTrustVerified:false`. Bundle signing identity, designated
requirements, certificate validity, entitlements, resource seals, xattrs, ACLs
and resource forks remain separate environment obligations. Arbitrary changes
inside the excluded signature payload can compare equal under this rule. That
does not make them valid signatures. After freeze, even that permitted tail
variation refuses because the complete raw hashes are bound.

## Frozen consumer

`createSigningFreeze(specPath, newOutputDirectory)` consumes:

```json
{
  "version": 1,
  "pairs": [
    {
      "name": "rejected-retained-deployment",
      "compiled": { "path": "/absolute/compiled", "sha256": "64 lowercase hex digits" },
      "deployed": { "path": "/absolute/deployed", "sha256": "64 lowercase hex digits" }
    }
  ]
}
```

Names must be unique lowercase slugs; paths must be normalized absolute paths.
The writer discovers all reads from this specification, checks the two complete
raw hashes per pair, compares the binaries, then composes unchanged k224/k221
freezes and independently repeats the inventory. Identical paths shared by pairs
are read and bound once in the file map. The plan includes the specification,
all binary paths, the whole signing tool directory, unchanged link/file freeze
directories and resolved Node executable. Output exclusions are explicitly empty.
This is enumeration of this bounded interface's reads, not environment discovery.

The return is an external anchor `{path, sha256, publishedAtMs}`.
`verifySigningFreeze(receiptPath, trustedSHA256, originalStartupMs, publishedAtMs)`
requires the receipt to precede the original consuming start, checks k224,
re-enumerates every semantic read, and checks k224 again. Every input must be an
explicit root with both its declared path and resolved target, as must every tool
root. Matching resolved bytes alone cannot omit a path's alias topology. No
consumer exclusion is permitted. A self-consistent smaller freeze cannot omit
a binary, the specification, the implementation or a declared alias.

`check.mjs --help` documents the direct create/verify CLI. Exit 0 means bounded
consistency; 1 emits a JSON refusal; 2 is usage. Creation cannot be resumed into
an existing output directory. A retry's current time must not replace the
original start. The external root, clock comparison and quiescent subjects are
trust assumptions. Before/after inventories are not atomic snapshots and cannot
detect a change restored between reads. Files are write-once through the API,
not protected by filesystem immutability flags or authenticated against an actor
who can replace every trusted anchor.

## Actual evidence and controls

The actual runner pins these paths/hashes in frozen source and checks the retained
historical prefix lengths and normalized identities:

| Pair | Evidence |
| --- | --- |
| Rejected reference / retained deployed copy | [Original identity](../../../custom-permission-authority-evidence/candidate-binary-identity.json), 22,722,752 compared prefix bytes. |
| Original repaired reference / retained deployed copy | [Original identity](../../../custom-permission-entry-evidence/candidate-binary-identity.json), 22,793,840 compared prefix bytes. |
| Actual k203 instrument / itself | [Instrument result](../../instrument-result.json); raw identity and supported parsing only, **not deployed identity**. |

These are historical retained files. Reading a file labelled deployed does not
attest to a current guest installation. Full k203 deployed identity is still
required by k231 before later admission.

`controls.mjs` first revalidates unchanged k226, which revalidates k224/k221 and
the lifecycle/composition/instrument predecessors. That earlier interval belongs
to those consumers. It then freezes this tool's inputs before the synthetic test
interval and verifies them afterward. The root retains per-case TAP results,
stdout/stderr, completed launcher status/times, the plan and before/after results.
`result.json` is the external output root retained with the task commit; it hashes
every other output, not itself. Replay checks all output hashes and each named
test outcome, not just totals. Sequential runs use separate directories.

Controls challenge every non-normalized prefix byte and malformed relevant
Mach-O structures. Actual consuming filesystem controls cover changed/missing
binaries, post-publication signature mutation, wrong claimed hashes, prefix drift,
empty/duplicate pair selection, late/start timing, late semantic reads, changed or
unexpected receipts, exclusive publication, links, omitted roots and omitted
aliases. All synthetic subjects are labelled fixtures and never executed.

One bounded fresh-context review found no actionable defects in the parser,
consumer and controls runner under this contract. It did not claim general
Mach-O loader validity, signature trust or environment completeness. Before
that review, a failing consumer regression demonstrated the omitted-alias gap;
the exact-path/root check fixes it without changing k224. The final suite has
46 named cases, including that regression.

## Remaining environment closure

The k229 node stays live through **custom-native-permission-environment-resources-k231**.
Each original k222 requirement remains accounted for:

| Original requirement | Status / remaining owner |
| --- | --- |
| Exact host/build/dependency/toolchain and linker/runtime/dynamic resources | k231; selected direct tool bytes here do not close the environment. |
| Copied rejected source, actual repaired instrument, both builds, six bootstrap files | k226 is revalidated; source/build reconstruction and copied rejected source remain k231. |
| Full guest bundle/Code/companion/fixture/profile/helper/monitor/runtime sys | k231, including retained Code 1.137.0 archive and every deployed resource. |
| Golden bytes and OS build/architecture/display before allocation | k228 revalidated during this session; base OS/boot-cohort limitations remain explicit and k231 must revalidate before use. |
| Original/reference availability and signing normalization | Bounded reference availability and exact binary normalization here; signature trust, bundle/resource/deployed identity remain k231. |
| xattrs, ACLs and resource forks | k231; no metadata closure is claimed by this byte comparator. |
| Protocol/common source/prelude/tools, links and explicit output exclusions | This checker freezes its own complete direct roots with no exclusions; full environment/protocol scope remains k231. |
| Missing/changed/late/unenumerated consumer controls | Exercised here for signing inputs; k231 retains full-environment consuming controls. |
| External completed receipts and before/after digests | Retained here for the bounded tool interval; k231 retains full environment and k223 startup-recipe admission. |
| Concrete missing subject/setup limit to k193/k197 | No native infeasibility is inferred from a session-fit split or a passing synthetic control. All gates remain closed. |

No ancestor closes from this increment. The accepted live-state/no-crash-recovery
scope remains unchanged.
