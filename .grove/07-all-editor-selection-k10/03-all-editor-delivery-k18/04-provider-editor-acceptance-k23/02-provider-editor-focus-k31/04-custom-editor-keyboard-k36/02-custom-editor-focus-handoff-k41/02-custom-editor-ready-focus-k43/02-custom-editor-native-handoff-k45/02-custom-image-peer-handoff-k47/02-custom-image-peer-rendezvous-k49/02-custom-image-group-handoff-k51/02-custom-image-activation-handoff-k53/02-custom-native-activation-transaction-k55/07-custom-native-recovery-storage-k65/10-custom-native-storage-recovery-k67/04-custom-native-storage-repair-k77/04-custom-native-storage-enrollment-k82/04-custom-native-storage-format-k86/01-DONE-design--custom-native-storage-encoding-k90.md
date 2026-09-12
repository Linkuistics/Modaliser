# custom-native-storage-encoding-k90


## Goal
Specify and exercise a complete byte format for the bounded obligation image,
its exact singleton SQLite schema and its transaction identity/receipt projection.



## Context
Consume the k86 charter and the current storage/transaction candidates. The
existing commit model uses short symbolic identities and opaque detail; it is
not a decoder for a deployable format. Native completion and publication
authority remain separate contracts.

## Done when
- Define exact schema, versions, byte bounds, identities, evidence tags and
  phase/role/receipt combinations, with structural validation distinguished
  from authority to assert native evidence.
- Exercise real temporary databases, unknown schema/versions, malformed and
  noncanonical identities/receipts, allocation-before-decode bounds and
  explicit 4096-byte creation/validation, including a valid 1-KiB rejection.
- Reconcile durable specs and experimental scope; retain reproducible evidence
  and discriminating controls. Cut a same-stem review before allocation consumes
  this format. No production enrollment, host GUI or implementation planning.

## Notes
Peak journal and native SQLite allocation accounting belongs to the following
allocation child. The k86 node remains live until both reviewed designs satisfy
its original charter; k87 cannot publish based on this encoding slice alone.

## Decisions (running log)

- Keep the existing complete-image interface and compare a closed JSON image
  with fixed-size binary slots. Choose 16 fixed 512-byte slots: predictable
  extent, bounded field access before decoding and canonical zero padding;
  JSON remains the framed receipt projection. This costs a small fixed image
  and requires versioned format changes. The ownership model stays a separate
  abstraction, with its symbolic fixture explicitly identified as such.
- Native evidence tags record which disposition the owner has established;
  parsing them supplies no certificate. Separate preparation and focus cells
  retain each write's captured process and no-issue/accounted disposition, so a
  terminal receipt cannot erase preparation history. k62 must still establish
  the real issuance/completion predicates before any runtime uses these tags.
- The fixed schema uses a separate application ID, BLOB identities/digest/image
  and an exact STRICT declaration. It refuses the symbolic commit fixture,
  unknown declarations and versions; there is no implicit migration. Receipt
  equality is the complete typed tuple/outcome, independent of JSON member
  order/whitespace, with duplicate fields rejected. Both byte round-trip
  directions are exercised against manually packed records.
- The valid wrong-page fixture independently passes byte-extent and integrity
  checks. Disabling both page-size observations therefore fails for accepting
  that format, rather than merely constructing a corrupt fixture. Native heap
  and journal bounds remain k91's; SQLite LENGTH/cache settings supply no total
  allocator proof. The fixed codec does not change the ownership abstractions.
- Final verification passes 119 named cases and six mutations at their exact
  expected assertion lines; baseline and each private mutant retain unchanged
  measured subjects. Ruff formatting/checks at 100 columns, strict Pyright and
  local-link checks on the six affected documents pass. Temporary bytecode from
  the initial red control was removed; no host GUI, installation or runtime
  storage was touched. The older executable instruments/reports are unchanged.
- Use Grove's scheduled review as the doubt instrument: k92 reviews this
  producer before k91, without a competing in-session reviewer. k86 remains a
  live node retaining every peak-bound requirement; k82/k87 publication and all
  native/recovery/runtime boundaries remain live. The unadopted format does not
  earn a storage ADR or implementation planning.
