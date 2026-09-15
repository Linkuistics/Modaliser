# custom-native-permission-golden-inventory-k228

## Goal
Deliver a read-only pre-allocation golden disk/config/NVRAM and OS inventory,
with an executable consumer, rejecting controls and retained actual receipts.

## Done when
Stream the full disk into a digest, enumerate exact golden directory membership,
check stopped state before/after, bind config architecture/display and NVRAM.
Read the unique System volume SystemVersion.plist through an owned read-only
attachment, retain raw command completions and detach only that attachment.
Bind tools and receipts with unchanged k224; require external post-publication
anchors. Consumer refuses changed/missing/added files, identity/topology mismatch,
missing OS evidence, writable attachment, missing detach and late receipt.
Revalidate k226 and preserve predecessors. No guest allocation or native admission.

## Implementation plan
Use Node built-ins and macOS hdiutil/diskutil/plutil CLI receipts. Add
`tools/golden-inventory/check.mjs` for streaming inventory and evidence consumption,
`capture.mjs` for read-only collection and `check.test.mjs` for synthetic filesystem
and raw-receipt controls. Retain the actual root separately under tools/golden-k228.
Test rejecting consumers first, implement, run synthetic controls, capture actual
bytes after edits, then revalidate without rewriting that root. Full environment
and host filesystem metadata/signing remain with k229; this check must never
claim native execution, full closure or authenticated boot state.

## Decisions (running log)

The first owned read-only capture refused because diskutil uses Writable,
WritableMedia, WritableVolume and VolumeUUID, rather than the assumed ReadOnly
keys. Its raw refusal and successful detach remain in /tmp/golden-k228-development.
Controls now use the actual false-valued writable fields and fail on missing fields.
This instrument correction is not evidence that the golden was writable.

The one fresh review identified two actionable issues: stopped-state evidence
was tied only to the directory basename, and a failed receipt write after attach
could precede ownership assignment. Bind the native root to Tart's resolved
subject and move ownership acquisition before receipt persistence; prove both
corrections through executable controls before retaining a final capture.

Both review corrections passed their executable regression controls. All 28
synthetic controls pass. Final read-only capture identifies macOS 26.5/25F71,
arm64 and 1024x768; before/after golden file inventories agree, and its owned
attachment was detached successfully. Preserve the initial schema refusal as
historical instrument evidence, not a native subject failure. No native slot
was reserved; full environment and ancestor conditions remain with k229.

Final retained replay passed all 28 named controls and the unchanged k226
predecessor chain; the actual current disk/config/NVRAM identities match both
capture inventories. The external result inventories every retained output.
k227 remains live through k229, so no parent-chain closure is claimed.
