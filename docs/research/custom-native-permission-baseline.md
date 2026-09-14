# Native image selection: Accessibility denial baseline

The inherited [supported-layout candidate](custom-native-supported-layouts.md) refuses silently when actual Accessibility denial prevents source watcher registration. Re-enabling the same toggle and making a fresh image selection succeeds in the same processes. No native, companion or production behavior changed here.

This closes `custom-native-permission-baseline-k157`, the first child of `custom-native-permission-availability-k155`. The repair and revocation during outstanding work belong to `custom-native-permission-retry-k158`; the enclosing availability/limits work and final adoption remain open.

## Subject and evidence boundary

The owned `custom-permission-k155` TestAnyware clone ran macOS 26.5 (25F71), arm64, at 1920 × 1080. The fixture reported VS Code 1.137.0. Modaliser PID 886 and Code PID 783 remained the same through denial and restored-permission success. All installation, permissions and GUI input occurred in that guest. See its [environment](custom-permission-availability-evidence/environment.json) and [stop confirmation](custom-permission-availability-evidence/vm-stop.json).

The [subject manifest](custom-permission-availability-evidence/subject.json) ties the inherited binary and companion to the original k149 build records and five archive/executable hashes. There was no rebuild. The predecessor build inventory identifies ten injected Swift files. All 40 emitted companion files match both the installed extension and bundled copy. The [binary comparison](custom-permission-availability-evidence/baseline-binary-identity.json) matches 22,632,912 bytes before the trailing signature, normalizing only the two signature-length fields. The guest ad hoc signature differs as expected.

The [before](custom-permission-availability-evidence/baseline-before-identity.txt) and [after](custom-permission-availability-evidence/baseline-after-identity.txt) inventories match all 3,263 declared guest files: both apps, extensions, all 93 runtime `sys` files, configuration and listed fixtures/settings. The [host measurement manifest](custom-permission-availability-evidence/measurement-before.json) covers 25 unchanged driver/configuration/fixture inputs. The verifier also checks the earlier [predecessor inventory](custom-permission-availability-evidence/predecessor-inputs.json). Mutable journals and editor state are observations, not frozen inputs.

The fixture image is `/tmp/k141-one/focus.svg`, 400 × 2400, token 2 in live group reference 1, column 1, slot 0. The terminal is token 1; `alpha.txt` is token 3. A guest scrollbar drag established scroll zero at 100% zoom. This is one visible image with keyboard focus starting in the terminal; it adds no hidden-image or layout qualification to k149.

## Results

| Stimulus | Observation | Supported conclusion |
| --- | --- | --- |
| Targeted `tccutil reset Accessibility dev.antony.Modaliser` | Settings entry disappeared, but a later fresh initial AX read succeeded with trust true, and image token 2 completed native focus. | Reset success alone did not establish live denial on this subject. |
| Actual Settings toggle off, then Code frontmost and F6 | `AXObserverAddNotification` returned `-25211`; no binding worker started. | Actual native acquisition denial. |
| h from the painted editor list | Image token 2 refused; no admission/native focus; ready false, retained zero, watcher false, feedback null. | The no-origin refusal grants no authority and provides no actionable notice. |
| Toggle restored, return to Code, idle observation | Ready and worker remained false; no admission, readiness publication or native focus. | This restoration did not replay the refused row. |
| Fresh terminal input, F6 → h, then Space | One native claim and return; image scroll 0 → 441 at 100% zoom; one trusted unmodified Space in the focused image; terminal bytes unchanged. | Explicit retry succeeds without restarting either app. |

The accepted denial starts with fresh `BASELINE_DENIED` and Down bytes **before** permission changes. The driver then opens Settings, changes the previously inspected toggle, returns to Code and sends F6/h. The [overlay](custom-permission-availability-evidence/baseline-denied-overlay.png), [toggle-off screenshot](custom-permission-availability-evidence/baseline-denied-toggle-off.png), [refused state](custom-permission-availability-evidence/baseline-denied-refused-state.json) and [screen after refusal](custom-permission-availability-evidence/baseline-denied-refused.png) cover those boundaries. Events 56–60 show acquisition, native error and refusal. Terminal bytes and image identity/scroll remain unchanged.

The [restored idle record](custom-permission-availability-evidence/restored-idle.json) precedes the new listing. The [successful trial](custom-permission-availability-evidence/baseline-restored.json) includes fresh terminal input, a [new overlay](custom-permission-availability-evidence/baseline-restored-overlay.png), passive runtime samples before/after trusted Space, and screenshots. Native image observation used 2,038 reads in approximately 0.1305 seconds. This single warm measurement sets no product limit or deadline on an entered native call. The source worker's later elapsed duration includes ready idle time; it is not acquisition latency.

Explicit disposal after measurement left ready false, retained zero, binding worker false and watchers removed. The [journal](custom-permission-availability-evidence/disposed.json) records source worker return before watcher removal. This ordinary cleanup does not qualify held work or permission-first cancellation.

## Failure mechanism and design obligations

The inherited [controller](custom-supported-layouts-evidence/FocusExperiment.swift) installs workspace departure observers and sets `originWanted` only after AX registration and the initial focused-window read succeed. Registration failure returns earlier. Admission then records refusal with no origin; `renderFeedback()` suppresses presentation without that origin. The journal and screenshot agree without assuming native image lookup ran.

`initialFocus.trusted` is historical: failed registration never reaches the code that refreshes it. Its retained true value is **not** a current permission observation. The denial evidence is the actual AX error. Apple's [AX error reference](https://developer.apple.com/documentation/applicationservices/axerror) describes `apiDisabled` as assistive applications not being enabled. [AXIsProcessTrusted](https://developer.apple.com/documentation/applicationservices/1460720-axisprocesstrusted) reports the calling process's trust when called; this experiment added no call at the failed registration boundary.

The existing [startup gate](../../Sources/Modaliser/LifecycleLibrary.swift) enters `PermissionOnboardingWindow.runModal()` and its completion relaunches the process before Scheme starts. It cannot simply serve as the live remedy, which must preserve outstanding work and permit explicit retry. The [permission helper](../../Sources/Modaliser/RequiredPermission.swift) supplies a prompt-less check; its existence does not demonstrate live revocation detection or a safe notice lifetime.

The spec therefore requires actionable refusal even without an AX window. k158 must demonstrate a bounded notice lifetime that does not turn an application identity into image focus authority. Establishing application departure observation before AX setup is a candidate to evaluate, not an adopted repair. Rendering remains deferred native text outside Scheme's memory-only admission.

k158 must also observe actual loss during owned work, distinguish fresh trust checks, AX errors and actual call/wrapper return, cancel future authority when loss is observed, and retain source/native work and subscriptions through return. A Settings visit may cause application departure before revocation; that is not permission-first cancellation. Expiry, stale callbacks, held returns, parked cleanup and the no-origin repair remain unqualified.

The broader k156 work still owns marker/acquisition failures, peer/process replacement and measured numerical policies, including the one-second transport/five-second preparation mismatch. k151 retains final adversarial acceptance. This baseline establishes no production plan, automatic retry, restart remedy, crash recovery or notebook focus fallback. It is consistent with the live-state ADR and creates no new architecture decision.

## Verification and exclusions

Run the retained evidence verifier without a VM:

```sh
node docs/research/custom-permission-availability-evidence/verify-baseline.mjs
```

Its [result](custom-permission-availability-evidence/verification.json) checks denial, refused token, absence of focus authority, input/image state, explicit retry, process continuity and frozen inventories. It confirms the actionable-feedback requirement still fails. Counter-controls are rejected when the native error is removed, a native focus entry is inserted, terminal input changes or stale readiness is granted. These challenge the evidence oracle; they are not runtime repair variants.

Task-directed graph discovery was followed by exact source reads. The [coverage record](custom-permission-availability-evidence/coverage.json), generation `2026-09-14T14:59:01Z`, reports matching metadata and no recorded gaps for relied-on paths, a best-effort signal rather than a completeness proof. Earlier traces resolving duplicate research methods to other copies were not used as candidate evidence.

The [action log](custom-permission-availability-evidence/actions.jsonl) retains failed commands and setup. Exclusions are explicit:

- `inherited-permission-idle.json`, `excluded-reset-image.*` and `excluded-reset-wrong-token.*` are reset controls. Token 1 was a mistaken terminal selection; the later correct image token 2 succeeded after reset.
- `inherited-real-denial.json`, `inherited-toggle-acquisition.json` and early screenshots are exploratory. An ad hoc capture used the wrong response shape and did not finish a cohort. Accepted files are separate.
- `excluded-input-baseline-denied*` lacks a fresh terminal marker and new host events. It cannot establish denial or keyboard transfer. Additional post-revocation key/type controls were inconsistent; their cause was not assigned to the app or driver. Accepted fresh input precedes revocation and is checked again after restoration.
- `excluded-first-restored-*`, `restored-top-setup*`, `excluded-denied-input-control.png` and `denied-key-selection.png` are diagnostic/setup observations. The exploratory host manifest remains separate from the accepted before/after pair.
- Semantic press returned HTTP 400, so Settings actions used inspected VNC coordinates. Invalid `vnc` subcommands and unsuccessful picker navigation supplied no permission evidence.

Scripts pin the owned VM name for provenance. The guest is stopped; a later session must create and pin its own clone. The immutable baseline is the failing subject, not a repaired candidate.
