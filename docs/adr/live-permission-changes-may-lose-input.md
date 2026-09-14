# Live permission changes may lose input

Modaliser does not guarantee ordinary input delivery during a live macOS
permission transition. Observing permission loss suspends capture, discards
stale modal input and revokes future authority. Restoring permission requires
a fresh explicit listing and selection; cancelled actions never resume or replay.
Settled granted, denied and restored input must still arrive without loss or
duplication. The transition exception permits loss, not duplicate delivery or
stale effects, and gives no lost-key count or permission-observation deadline.

The [frozen listen-consent comparison](../research/custom-native-permission-listen-consent.md)
loses the first callback-observed key at the active filter even with independent
Input Monitoring consent granted. Its early-suspension pass covers a different
schedule. Extra consent therefore cannot justify a loss-free transition
guarantee, and this design adds no permission requirement. Accepting this bounded
product limitation lets input acceptance proceed without selecting a broad
capture rewrite. Automatic restart is not a remedy; already outstanding native
work remains owned until its calls actually return.

Reopen the stronger guarantee only with a supported capture design that preserves
modal suppression and demonstrates ordinary delivery in the failing transition
schedule, including independent permission changes if it relies on another
grant. These experiments do not prove that every native design must fail. The
[native editor handoff spec](../specs/vscode-native-editor-transaction.md)
retains the remaining input, retry and source-lifetime acceptance requirements.
