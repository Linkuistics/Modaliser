# Compiler metadata limit before runtime-sys generation

## Outcome

The actual k254 input metadata freeze refused the Swift compiler's resource fork:
68,978,124 bytes exceeds the unchanged k234 reader's 67,108,864-byte (64 MiB)
per-value cap. The source-exact harness compiled successfully, but **generation
never ran**. No complete input metadata freeze, generated sys tree, final freeze,
outer completion or original consuming request was produced. Files named
`completed.json` inside the partial input freeze belong to its inner byte/topology
stages; they do not complete the failed metadata stage or the environment.

This is a reproducible instrument limit, not evidence that native permission
qualification is infeasible. k256 closes only this diagnostic. k257 must supply
a separately identified bounded reader and qualify all runtime-sys generation
and consuming controls. k254, k253 and the environment ancestors remain live;
k255 retains every original full-environment condition. k193/k197 must preserve
this distinction. No guest was allocated, started or admitted; no native slot or
setup/start allowance was spent. The permission criterion and live-state scope
remain unchanged.

## Reproduce the completed diagnostic

From the repository root, using the retained Node environment:

```sh
node docs/research/custom-permission-row-evidence/tools/runtime-sys/verify-limit.mjs --verify docs/research/custom-permission-row-evidence/tools/runtime-sys-limit-k256/confirmed-limit.json
node --test docs/research/custom-permission-row-evidence/tools/runtime-sys/check.test.mjs
shasum -a 256 -c docs/research/custom-permission-row-evidence/tools/runtime-sys-limit-k256/SHA256SUMS
```

The first command reruns both native reader cases and four oracle controls,
checks current identities against the retained receipt, and exits zero only when
all agree. New command times differ; executable, arguments, status, signal,
errors and exact stdout/stderr must agree. The manifest checks every retained diagnostic file and current runtime-sys tool
as ordinary file bytes; it does not claim their copied filesystem metadata. The
receipt is an externally retained byte anchor, not a metadata freeze or authenticated attestation. Keep it and the
manifest in VCS. The verifier refuses to overwrite an existing receipt.

| Check | Observed result |
| --- | --- |
| Actual Swift resource fork, independently read with a separate 128 MiB bound | 68,978,124 bytes; SHA-256 `22e388fd64a70b1750993d66954d350fd5cff0e6c47b3604fe13af1e705f4a11`, unchanged before/after |
| Unchanged k234 native reader on Swift | Completed exit 1, no signal/error, exact resource size and `metadata exceeds 64 MiB: File too large` stderr |
| Actual Clang resource fork below the cap | 47,514,278 bytes; native reader exits 0 and its full digest equals the independent read (`f5692f26bba95c3f06798cad0a3a849885ea2b24f646404409eb74ad4cccb4c9`) |
| Changed exit status, missing-path message, different size and signal | All four rejected as substitutes for the observed limit |
| Tree-consumer unit checks | Three pass: changed contents despite matching fingerprint, literal `__proto__` membership, and link refusal |

The independent resource read uses the actual named resource-fork stream; it does
not truncate or replace the native reader's input. Reader, C source, original
build receipt and compiler data-fork identities are checked before/after, as are
both complete resource-fork digests. This is a bounded finding for these subjects,
not a general guarantee about filesystem races or all compiler metadata.

## Retained attempt

`attempt-before.json` records source/map/request identities before collection.
`attempt-source/` preserves the exact five attempted generator files. Its historical
RUNTIME-SYS.md describes intended success and is superseded by this outcome and
the current runtime-sys/RUNTIME-SYS.md; it is retained only as a hashed subject.
`attempt-build/` preserves concatenated Swift, executable, dependency scan, build
identities, input plan and the incomplete freeze. `attempt-refusal.json` preserves
the compiler journal and metadata refusal. `attempt-validation.json` records a
subsequent byte check of those copies against the before map and build receipt.

The journal contains exactly three successful Swift compiler commands: version,
dependency scan and compilation. The concatenation is the unchanged original
SysSync.swift plus the recorded harness. The original SysSync digest is
`74d235173d04abb45aad3d7f1eeacf28564b73f5f4408b21441ce8cae0cad9a9` and matched all
occurrences in the k203 instrument map and both original candidate maps. These
observations prove a compilation attempt, not full compiler/dependency closure
or successful runtime-sys execution. `runtime-sys-k254/before.json` is the only
output written at the attempted receipt directory; it has no completed request.

`confirmed-limit.json` is the current replayable diagnostic. `limit.json` is an
earlier successful diagnostic made before the verifier gained its replay option;
it records that older verifier digest and is historical evidence only.

## Remaining work

The proposed generator includes actual native cached-fingerprint corruption and
12 complete-tree cases plus five outer-request CLI refusals. **Those controls did
not run in the retained attempt.** A fresh review identified missing independent
mandatory-root checks; changes derive roots, executable/config paths and reader
identity independently. Their actual CLI controls still require execution in k257.
The three unit checks do not substitute for them. No second review was used.

Keep the frozen k234 reader and all original subjects intact. A new reader needs
its own source/build identity, explicit limits, actual oversized positive and
rejecting controls, and full receipts. Do not drop compiler metadata, silently
raise an old reader's cap, renew original consuming times, or reuse partial
completion files. Revalidate k252 with its exact original requests. Once generation
works, k255 still must bind guest deployment, actual guest sys behavior, runtime/
loader/dynamic dependencies, golden and boot cohort, metadata transformations,
signing/trust and both complete environment consumers under every inherited cap.

Read-only golden inspection found no standalone Node at the two common paths,
but the retained guest procedure runs Code with ELECTRON_RUN_AS_NODE=1. That
absence is not a missing-runtime finding. The owned read-only mount was detached;
no guest, Code, Modaliser, monitor or Settings helper was launched. An initial
development collection was interrupted before completion and is excluded.

## Original composition replay

The exact original k252 replay completed with exit 0. All 17 named outcomes match
the retained original result, both predecessor chains revalidated, and the final
before/after original-resource identity checks passed. The retained command is:

```sh
node docs/research/custom-permission-row-evidence/tools/prepared-composition/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/composed-k252
```

`composition-replay/` preserves stdout, the observed launcher exit, both predecessor
journals, requests and before/after records. Its scratch payload remains at the
paths those original requests name; copied records are not substitute payloads.
This replay proves bounded prepared-resource consistency, not full environment,
guest deployment, signature trust or native qualification. Original consuming
times remain unchanged. The final result was checked by named outcome, not count.
