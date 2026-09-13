# Live completion after a connection is lost

An executable carrier now connects the ordered host prototype to the companion's
activation adapter over real temporary Unix sockets. A replacement connection
can obtain the same live activation's actual return after its original reply is
lost. Native work remains independently owned by the host. This is a transport
experiment with inert command and focus adapters; it is not an installed
Modaliser integration or native keyboard acceptance.

The [current handoff design](../specs/vscode-native-editor-transaction.md) retains
that adoption boundary. The [causal image controls](custom-native-validation-control.md)
already support explicit native focus and were not repeated. State follows
[Editor actions use live state](../adr/editor-actions-use-live-state.md).

## The smallest exchange tested

The experiment retains one current invocation in the live companion, including
its returned state until the host releases it. It keeps no collection of old
invocations and writes no protocol state to disk. The server supplies a fresh
key; the host continues to address the saved peer socket and token.

| Exchange | Meaning |
| --- | --- |
| Open → opened | Allocate a current invocation and return its key. No navigation starts. |
| Start on the opening connection | Start the token's activation once, after the host has received the key. |
| Ready → native return | The activation's validated hook requests the host action and awaits its response. |
| Returned | The companion's actual activation promise has settled, including its hook. |
| Drain on a replacement connection | Disable the original connection's further work, cancel the invocation, and observe its retained activation promise. |
| Release → released | Erase that returned invocation. Release is refused while activation is pending. |

These are experimental messages, not extensions to the shipping companion
protocol. The existing connect-per-request server remains unchanged. The
experiment is a separate listener with streaming frames, at most two live
connection records and one current invocation. Its parser and queued writes have small
fixed bounds. Those bounds are instrument limits, not measured production
transport or native traversal budgets. The ping used in the tests is an
observation barrier, not a proposed product operation.

Opening and starting are separate for a specific failure case: losing the
opening reply leaves the host with no key. That runner has never sent start, so
the abandoned opening cannot navigate even if its bytes arrive late. An
unstarted opening is discarded when its connection closes. Once start is
accepted, socket loss does not discard the invocation.

A drain request synchronously seals the invocation and disables the old
connection before reading completion. An old start cannot subsequently create
a command, and a stale key cannot start or release a successor. The replacement
reader is stored in one slot; replacing or losing it does not accumulate waiting
callbacks on the activation promise. A later drain can read a return that was
lost on an earlier socket without replaying navigation or native focus.

An absent-key reply is usable only under this live peer's retention invariant:
started work is removed only after actual return and release. It means no
started work with that key remains in this same live instance. It is not an
inference from EOF, a marker disappearing, a failed lookup in another process,
or a timer. No cross-restart interpretation is proposed.

## Who owns each return

The carrier's cancellation reaches the activation adapter through an added
optional abort signal. Navigation still awaits the existing command promise;
neither cancellation nor a socket event settles that promise. A hook is entered
only after the saved group/slot/name is again current and selected. The hook's
focus-loss subscription unwinds the hook and reports cancellation to the host.
These changes are applied to a scratch copy of the actual adapter by the
[fixture generator](custom-native-completion-evidence/prepare.mjs).

On disconnect, the peer can unwind its remote-action hook. That establishes
only the peer hook's return. A native call already entered in Modaliser still
belongs to Modaliser. The host awaits its native promise independently before
releasing the active slot, even when the peer has already returned. A native
failure consumes the same single dispatch; it does not authorize a retry.

The host uses the [ordered coordinator](custom-native-issuance-contract.md),
with a small scratch extension allowing the carrier to deliver cancellation
to the current scope. Submission still precedes connection, and every editor
selection enters it. A later ordinary editor cancels an earlier image request;
only the latest waiting value survives. Waiting values own no socket or helper.
Native dispatch still enters the injected effect in the synchronous claim's
extent. The experiment supplies no Swift synchronization or native target
revalidation implementation.

The carrier reports retirement separately from action success. In particular,
the existing companion action returns void after a logged refusal or command
error. A returned frame does not assert successful selection, native focus or
keyboard delivery. A lost result can also leave the host ticket cancelled even
when the earlier action took effect.

## Availability and scope

After an invocation connection fails, the host makes one attempt to drain the
same live invocation through a replacement connection. If that attempt fails,
the active invocation remains cancelled and retained. A later explicit editor
selection can retry its retirement; that selection itself remains the latest
waiting value. An in-progress drain is not duplicated. There is no background
retry loop or deadline that declares pending work returned.

If a pending command never returns, or a completion channel cannot deliver an
answer, later work can remain parked. This is an explicit availability limit,
not a completed production refusal experience. A later usable connection can
finish the same live drain; the tests cover a lost drain reply and a lost release
acknowledgement. Real host feedback, focus subscriptions while waiting,
connection/partial-frame observation deadlines and deliberate process-replacement
handling still need the host integration design. Disposal closes dispatch and
drops waiting work while retaining actual calls. No new crash-recovery obligation
is created by an unavailable peer.

## Evidence and remaining work

Run `node docs/research/custom-native-completion-evidence/check.mjs`. The
[tests](custom-native-completion-evidence/carrier.test.ts) use the real socket
carrier, token registry, focus action and scratch-extended activation adapter.
Only the existing native-command services and the host focus effect are inert.
The [verification record](custom-native-completion-evidence/verification.json)
names cases and input identities; the checker also runs the existing activation
cases against that same generated adapter and the existing host cases against
the scratch-extended coordinator. Generated compilation inputs, type declarations,
toolchain and original source subjects are compared before and after the run.
Six isolated mutations must fail their intended behavioral assertion while an
independent control remains green. A timeout is not accepted as a mutation pass.

The first drain control failed with an early returned frame while navigation
was pending. Its observation uses a ping on the same socket: a pong establishes
that the drain request was processed, without inferring it from elapsed time.
The corrected carrier withholds the returned frame until the command actually
settles. An additional control exposed early deletion of an unstarted slot
during drain; explicit sealing now preserves that drain's current record.
The supersession mutation initially stalled a test that awaited the missing
cancellation. The test now asserts synchronous connection cancellation before
waiting for peer return; the mutant fails that assertion instead of timing out.

One fresh-context adversarial reviewer examined the carrier, scratch adapter
changes and their original dependencies, including focused scratch traces. It
reported no violations of the bounded socket contract. The review did not cover
native target binding, Swift synchronization or GUI effects, and it does not
replace review of the eventual live host design. No second reviewer was used.

Graph project discovery and coverage checks failed before startup because an
incompatible generation is active. No graph project, generation or coverage was
established. Source fallback was bounded to the Scheme notification path, async
shell launch, companion activation/actions/registry/server and environment seam,
their inert fixtures, and the retained host and carrier experiments.

The following design must wire synchronous admission into the actual Modaliser
host seam, replace the per-selection helper launch, and bring this completion
behavior into the real companion/native exchange. It must then finish the
duplicate-resource, reordered/nested-group, other-window, replacement,
hidden-status, auxiliary/layout-mismatch and missing/stale-target matrix;
requalify the two-group refusal with fresh terminal input; and measure finite
native limits. Final experiment bytes must repeat hidden/recreated actual-overlay
trusted Space, scroll, zoom and terminal controls in a new owned TestAnyware
clone. This session created no VM and changed no production or installed bytes.
Production planning still follows that work and its earned review. Browser
reading, notebook scope, provider loading and final installation retain their
separate owners.
