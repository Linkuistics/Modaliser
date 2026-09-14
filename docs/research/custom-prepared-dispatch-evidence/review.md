# Prepared-dispatch review

One fresh-context, read-only reviewer inspected the prepared-dispatch candidate,
owner, real-socket fixture, checks and design. Its charter was to disprove the
preparation/claim boundary or the strength of its evidence. No second reviewer
was commissioned.

The reviewer reported one P2 finding: the remote-cancellation check could pass
without remote cancellation. It held preparation, requested peer focus loss,
then accepted peer retirement and local cancellation within the five-second
harness guard. Removing focus loss allowed the one-second socket observation
deadline to cancel locally and satisfy those same assertions.

This was classified **valid and actionable**. The reviewer supplied a source
counterexample; the producer executed it. The retained
[before record](missing-peer-focus-loss-before.json) and
[log](missing-peer-focus-loss-before.log) show both that flawed check and ordinary
row selection passing with focus loss removed. The mutation runner rejected
that false pass. This record predates the correction and is excluded from the
final evidence cohort.

The carrier now observes receipt of a `cancelled` frame only when its key matches
the active invocation. The corrected check requires that observation while
preparation is still held. It then independently verifies hook return, retained
preparation, cancellation and absence of focus. The positive suite passes.
The [missing-stimulus control](missing-peer-focus-loss.json) and
[suppressed-frame control](suppressed-peer-cancellation.json) each fail the
specific frame-observation assertion while ordinary row selection still passes.
Timeout fallback cannot satisfy that assertion.

The correction adds observation and strengthens an executable oracle; it does
not change cancellation authority or introduce another transport operation.
The before/after controls settle the finding at this seam. Actual native
departure remains a separate acceptance condition in image integration.
