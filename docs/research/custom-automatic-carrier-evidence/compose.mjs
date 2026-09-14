// Experimental composition only. Retained predecessors remain immutable.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const here = 'docs/research/custom-automatic-carrier-evidence';
mkdirSync(here, { recursive: true });
function replace(source, from, to) {
  assert.equal(source.split(from).length, 2, `one patch site: ${from}`);
  return source.replace(from, to);
}
let source = readFileSync('docs/research/custom-source-binding-evidence/FocusExperiment.swift', 'utf8');
source = source.replaceAll('k133', 'k135');
for (const line of [
  '    private let queue = DispatchQueue(label: "modaliser.focus-event-experiment.worker")\n',
  '    private var nativeMode = false\n', '    private var paused = false\n',
  '    private var queued: (() -> Void)?\n', '    private var release: DispatchSemaphore?\n',
  '    private var staleScope: HostAdmission.Scope?\n',
]) source = replace(source, line, '');
source = replace(source, '(ready, disposed, retained, queued != nil)', '(ready, disposed, retained)');
source = replace(source, '            value["queued"] = status.3\n', '');
source = replace(source, 'define(Procedure("focus-event-experiment-admit", admit))',
  'define(Procedure("focus-event-experiment-admit", admit))\n        define(Procedure("focus-event-experiment-prepare", prepare))');
source = replace(source, '    private func admit(_ peer: Expr, _ token: Expr) throws -> Expr {',
  `    private func prepare(_ peer: Expr) throws -> Expr {
        experiment.prepare(try peer.asString())
        return .void
    }
    private func admit(_ peer: Expr, _ token: Expr) throws -> Expr {`);
source = replace(source, '    private var bindingWanted = false',
  '    private var pendingPeer: String?\n    private var autoEnabled = true\n    private var bindingWanted = false');
const ownerStart = source.indexOf('    private lazy var owner = HostAdmission(');
const ownerEnd = source.indexOf('    private func state<T>', ownerStart);
assert(ownerStart > 0 && ownerEnd > ownerStart);
source = source.slice(0, ownerStart) + `    private lazy var carrier = SwiftCarrier(
        observe: { [weak self] name, token in
            guard let self else { return }
            self.journal.add(name, ["token": token])
            if name.hasPrefix("result-") { self.state { self.retained -= 1 } }
        },
        effect: { _ in throw BindingRefusal.refused("image-effect-not-in-this-experiment") }
    )

    // Called under Scheme evaluation: bounded memory only. The timer consumes
    // one latest peer; repeated listings never enqueue source setup jobs.
    func prepare(_ peer: String) {
        precondition(Thread.isMainThread)
        if state({ boundPeer != nil && boundPeer != peer }) { revokeSource("different-preparation") }
        state {
            guard !disposed && autoEnabled else { return }
            if peer == boundPeer && (ready || bindingRunning && bindingWanted) { return }
            pendingPeer = peer
        }
        journal.add("prepare-request", ["peer": peer])
    }

    private func preparePending() {
        let peer = state { () -> String? in
            guard retained == 0 && !bindingRunning && !disposed else { return nil }
            let peer = pendingPeer
            pendingPeer = nil
            return peer
        }
        guard let peer else { return }
        if !workspaceObservers.isEmpty { stopWatching() }
        boundPeer = peer
        state {
            closing = false
            bindingWanted = true
        }
        journal.add("automatic-bind", ["peer": peer])
        startWatching()
    }

` + source.slice(ownerEnd);
source = replace(source, `        owner.submit(.init(peer: peer, token: token)) { [weak self] outcome in
            guard let self else { return }
            self.journal.add("result-\\(outcome)", ["token": token])
            self.state { self.retained -= 1 }
        }`, '        carrier.submit(peer, token)');
source = replace(source, '            journal.add("refused-unavailable", ["token": token])',
  '            journal.add("refused-unavailable", ["token": token])\n            carrier.retryRetirement()');
// The controlled runner is replaced completely by the retained real carrier.
const runStart = source.indexOf('    private func schedule(_ job:');
const runEnd = source.indexOf('    func beginControls()', runStart);
assert(runStart > 0 && runEnd > runStart);
source = source.slice(0, runStart) + source.slice(runEnd);
source = replace(source, '        do {\n            let url = URL(fileURLWithPath: "/tmp/k135-command.json")',
  '        do {\n            preparePending()\n            let url = URL(fileURLWithPath: "/tmp/k135-command.json")');
const controlStart = source.indexOf('        case "bind":');
const controlEnd = source.indexOf('        case "stale-event":', controlStart);
source = source.slice(0, controlStart) + `        case "prepare":
            if let peer = command["peer"] as? String { prepare(peer) }
        case "auto-off": state { autoEnabled = false }
        case "auto-on": state { autoEnabled = true }
        case "revoke": invalidateSource("explicit-control")
` + source.slice(controlEnd);
const controlsA = source.indexOf('        case "release":');
const controlsB = source.indexOf('        case "dispose":', controlsA);
source = source.slice(0, controlsA) + source.slice(controlsB);
const staleStart = source.indexOf('        case "stale-scope":');
const staleEnd = source.indexOf('        case "snapshot":', staleStart);
source = source.slice(0, staleStart) + source.slice(staleEnd);
source = source.replaceAll('owner.dispose()', 'carrier.dispose()').replaceAll('owner.focusLost()', 'carrier.focusLost()');
source = source.replaceAll('CarrierWire', 'SourceWire').replaceAll('CarrierFrame', 'SourceFrame');
writeFileSync(`${here}/FocusExperiment.swift`, source);

let wire = readFileSync('docs/research/custom-source-binding-evidence/BindingWire.swift', 'utf8');
wire = wire.replaceAll('CarrierWire', 'SourceWire').replaceAll('CarrierFrame', 'SourceFrame').replaceAll('CarrierError', 'SourceError');
writeFileSync(`${here}/SourceWire.swift`, wire);
let carrier = readFileSync('docs/research/custom-swift-carrier-evidence/SwiftCarrier.swift', 'utf8');
carrier = replace(carrier, 'CarrierWire(target.peer)', 'CarrierWire(target.peer + ".c")');
carrier = replace(carrier, 'CarrierWire(invocation.target.peer)', 'CarrierWire(invocation.target.peer + ".c")');
carrier = replace(carrier, '        // Retry belongs to the retained active invocation, never to the waiting',
  '        retryRetirement()\n    }\n\n    // A refused explicit selection may request cleanup without admitting work.\n    func retryRetirement() {\n        // Retry belongs to the retained active invocation, never to the waiting');
writeFileSync(`${here}/SwiftCarrier.swift`, carrier);

let config = readFileSync('docs/research/custom-source-binding-evidence/config.scm', 'utf8').replaceAll('k133', 'k135');
config = replace(config, '(focus-event-experiment-start)', `(define k135-original-query (code:current-vscode-query-runner))
(code:current-vscode-query-runner
  (lambda (peer method params)
    (let ((reply (k135-original-query peer method params)))
      (if (and (string? peer) (string=? method "parts") reply)
          (focus-event-experiment-prepare peer))
      reply)))
(focus-event-experiment-start)`);
writeFileSync(`${here}/config.scm`, config);
console.log('Generated the source/real-carrier composition from immutable predecessors.');
