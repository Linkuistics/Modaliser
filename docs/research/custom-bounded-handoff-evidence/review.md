# Evidence review

One fresh-context, read-only adversarial review examined the control helper,
bridge, sampler and offline verifier against the keyboard-delivery contract.
The reviewer reproduced three material qualification gaps; each was classified
as valid and actionable after reading the affected verifier branches.

- A failed launcher could be paired with an old successful completion file.
  The verifier now binds child start/return to the named launch/download interval
  and requires the observation timestamps to fall within that child's lifetime.
  A one-second host/guest clock allowance concerns evidence correlation only.
  The actual child status remains mandatory even when the outer launcher times out.
- New pending companion work appended after the before capture was ignored.
  The companion log must now remain unchanged through the Space measurement,
  as must native output.
- A miss accepted page events without identifying their live workbench.
  The verifier now requires one main workbench context with the expected origin,
  URL and frame relationship, retains its target/context identity from the fresh
  terminal input through measurement, and reads miss events only from that page.

Mutation controls cover the reviewer's stale completion, appended pending work
and removed workbench identities, plus observations outside the child's lifetime
and a foreign page URL. The reviewer's reproductions established that the old
branches accepted the bad records. The final executable checks must reject all
of them while retaining the qualified captures. These are corrections at the
evidence seam; they introduce no new native or protocol behavior requiring a
second design review.

The review did not validate production ordering, cancellation, wider layouts or
readiness budgets. Those remain outside this serial comparison.
