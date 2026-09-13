# In-flight evidence review

One fresh-context reviewer inspected the comparison fixtures and checker with
the measurement contract, without the producer's conclusion. The reviewer
replayed the eleven complete original/exposure/observation trials available at
that point. This was a source-and-data review, not another GUI run or a review
of the later controls. The code graph could not start; project, generation and
coverage remained unknown. Exact source was the fallback.

Two concrete counterexamples were accepted and fixed:

- Deleting both before/after execution-context IDs still satisfied equality;
  an undefined ID could also satisfy a later inequality used for recreation.
  The checker now requires nonempty target and context IDs. Negative controls
  remove each kind from both snapshots and require rejection.
- The manifest could omit selected controls and recreation pairs or duplicate
  an original trial. The checker now independently names all required trials,
  arm/initial-state assignments and recreation pairs, rejects duplicates, and
  checks actual chronological order. Four malformed-matrix controls require
  rejection. Coverage is no longer whatever the input manifest happens to list.

The review also identified an accepted causal limit: observation includes
another public-layout validation round trip and keeps the marker/worker alive
longer than exposure alone. The result cannot isolate native tree reads as the
cause of focus. The report and current design carry that limit forward.

These checker fixes are covered by executable counterexamples. No second
reviewer or production-design approval is claimed.
