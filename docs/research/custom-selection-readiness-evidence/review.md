# Focused readiness review

One fresh-context, read-only reviewer inspected the admission/feedback delta in
`pre-review/FocusExperiment.swift` against the explicit-retry contract. It also
checked the early and image trial oracles. This was one aimed reader, not an
independent whole-design review. The reviewer made no edits and drove no GUI.

1. **P2: unavailable feedback can outlive every departure observer.** Keep the
   actual overlay open, let acquisition return and watching stop, then select its
   row. Admission writes unavailable feedback after revocation cleared it. No
   observer remains to dismiss the floating panel when the originating app/window
   changes. The reviewer proposed cancellation while acquisition runs, actual
   worker return, then the real row and app departure as a discriminator.

   **Classification: valid and actionable.** `review-late-red.json` reproduces the
   stranded notice. The final candidate retains one existing origin watcher
   across acquisition failure without readiness or a source worker. `native-late`
   and `native-dispose` exercise the late row after actual worker return and
   establish feedback/watcher retirement on departure and disposal. The early
   app/window controls establish retirement while acquisition is still running.

2. **P2: unchanged tabs and stdin cannot detect a focus-only change.** Moving
   focus from the terminal to the already-selected editor changes neither. The
   reviewer proposed fresh terminal input after refusal and after readiness.

   **Classification: valid and actionable.** `early-focus.mjs` now sends fresh
   marker/Down directly after each notice without refocusing. Both fresh native
   source controls pass. `focus-contrast.json` supplies the real counterexample:
   F9 moves focus without changing tabs or stdin, Down misses the terminal, and
   F8 restores fresh input. The faster cancellation-only controls intentionally
   omit the additional input so departure can occur before readiness.

The reviewer also identified the inherited image trial's summary-only
post-Space metrics. The offline verifier asserts the underlying terminal,
trusted-key, scrolling, zoom and actual-return evidence rather than trusting
that summary. Deliberate corruptions exercise those assertions.

Separate pixel inspection found that WebView presentation could initially be
blank despite the journal. The archived `webview-feedback` revision preserves
that counterevidence. The final experiment uses fixed native labels, and actual
first-use screenshots plus positive keyboard controls verify its presentation.

No second reader was materialized: the concrete fixes received executable
controls. Full lifetime, availability, layout and final design review remain
live tasks. This review does not establish those broader properties or a bound
on physical OS/framework resources.
