# Golden snapshot observation

This receipt records a read-only observation of the stopped original golden.
The collector completed twelve commands, including unmounting its named snapshot
and detaching its owned backing image. Full disk/config/NVRAM inventories agree
before and after. The original k228 request and consuming time remain unchanged.

The mounted System snapshot is `9D9EAE53-A76C-431A-8A16-FC862603E7A9`, transaction
378, in System volume `71F6118B-C902-457B-93E5-A59D21027111` and volume group
`F4C066A9-8DF2-44AA-9B00-36E0117AFFB8`. Its SystemVersion and the base volume
both report macOS 26.5 build 25F71. Golden configuration remains arm64, 1024×768.
These are observed identities, not a selected-boot or signature-trust result.

## Commands and controls

From the repository root:

```sh
node --test docs/research/custom-permission-row-evidence/tools/golden-snapshot/receipt.test.mjs
node docs/research/custom-permission-row-evidence/tools/golden-snapshot/capture.mjs --verify docs/research/custom-permission-row-evidence/tools/golden-snapshot-k258/request.json
node docs/research/custom-permission-row-evidence/tools/runtime-sys-generation/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/runtime-sys-generation-k257-final
node docs/research/custom-permission-row-evidence/tools/prepared-composition/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/composed-k252
```

`controls.tap` retains 41 passing synthetic controls with zero failures,
cancellations or skips. They exercise the observation interface and the complete
bounded receipt consumer, including self-consistent omissions and contradictions.
`initial-red.tap` and `review-red.tap` retain the expected failing controls;
`review-green.txt` records the correction. These controls are not native evidence.

`capture/` retains native command receipts, before/after golden inventories and
the completed tool/output freeze. `create.stdout` supplies the external anchor;
`request.json` supplies its original consuming time. `observed-identity.json` is
a derived documentary result. The independent replay exited zero and uses that request unchanged. Every returned
identity and golden digest matches the captured subject. The final attachment
listing contains no owned golden image.
The native source and controls were final before capture started; every source
file, the original request, inherited consumers and direct native tool bytes are
in `capture/plan.json` and its link/byte freeze. No source was edited during the
capture or replay. Frozen outputs exclude completed.json itself; its digest is
external. This does not freeze all filesystem metadata or dynamic dependencies.

The exact qualified runtime-sys replay exited zero. Its full parsed output equals
the original result, including twelve tree/cache outcomes, five pre-native CLI
refusals and resource identities. `runtime-replay.stdout` and stderr retain it.
Its host generation limits and original consuming intervals remain unchanged.

The exact original k252 composition replay exited zero. All seventeen cases
match the retained original result, including both predecessor chains and the
original resource checks. `composition-replay.stdout` and its empty stderr retain
the result; `composition-replay/` retains the raw predecessor commands, before/after
inventories and consuming requests. Original anchors and consuming times were
not rewritten. This result does not establish a complete environment.

## Review disposition and limits

The single fresh source review found one actionable defect: internally consistent
output hashing accepted missing or contradictory standalone raw journals. Four
new controls first reproduced it. The consumer now requires every raw command
and before/after file and compares each with its embedded counterpart; all four
then pass. No other concrete issue was found, and no second review ran.

Exploratory read-only inspection preceded this measured capture. It found that
`diskutil info` does not identify the manually mounted snapshot and that
`bless --info` supplies no selected snapshot identity here. The exploration's
mount and image were cleaned up before the final collector ran. Those exploratory
queries are not part of the qualified command cohort and establish no boot policy.

The collector is intentionally bounded to the observed one-snapshot topology.
It does not verify a boot seal, local policy, chosen boot snapshot or actual guest.
All boot-selection, booted-guest, complete-environment and native-admission flags
remain false. Quiescence and trusted external anchors are assumptions; sequential
hashes cannot detect a restored intervening mutation. Neither snapshot count nor
matching OS version can replace boot-selection evidence.

k259 consumes this result and retains EVERY k255/k253 condition, including actual
runtime/loader/rpath/shared-cache/system-command and dynamic-resource resolution,
complete build/toolchain/source closure, metadata/signing and guest transformations,
intended boot cohort, both full environment gates and their controls. It must
consume the actual k252 resources and qualified k257 runtime-sys subject. k223
retains startup wiring; k193/k197 retain all criteria and caps. No guest, native
slot, setup/start allowance, host app or permission change occurred. No native
infeasibility or environment ancestor closure is inferred. No crash recovery was
introduced. See ../golden-snapshot/SNAPSHOT.md for the original-condition crosswalk.
