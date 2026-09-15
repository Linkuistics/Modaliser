// Exact read, worker, gate, tap and canonical-cleanup methods; controlled OS and
// evaluator boundaries. These traces test the instrument, not macOS permission.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyWitness } from './witness-oracle.mjs';
import { verifyCausal } from './causal-oracle.mjs';
const root = new URL('.', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
function method(source, signature) {
  const start = source.indexOf(signature); assert(start >= 0);
  let end = source.indexOf('{', start), depth = 1;
  for (end++; depth; end++) {
    if (source[end] === '{') depth++; if (source[end] === '}') depth--;
    assert(end < source.length);
  }
  return source.slice(start,end).replace('private func', 'func');
}
const native = read('NativePermissionProbe.swift');
const nativeBody = native.slice(native.indexOf('    func read('),native.lastIndexOf('}'))
  .replaceAll('AXIsProcessTrusted()', 'controlledTrust()')
  .replaceAll('AXUIElementCreateApplication(pid)', 'controlledApplication(pid)')
  .replaceAll('AXUIElementCopyAttributeValue(', 'controlledRead(');
assert(!nativeBody.includes('AXIsProcessTrusted(') && !nativeBody.includes('AXUIElementCopyAttributeValue('));
const swift = `import Foundation
import AppKit
import ApplicationServices
typealias CFMachPort = Int
enum Control {
  static var error = AXError.success
  static var hold = false
  static let entered = DispatchSemaphore(value: 0)
  static let release = DispatchSemaphore(value: 0)
  static var tap = true
  static var trust = true
  static var beforeNative: (() -> Void)?
}
func controlledTrust() -> Bool { Control.trust }
func controlledApplication(_ pid: pid_t) -> pid_t { pid }
func controlledRead(_ pid: pid_t, _ attr: CFString, _ value: inout CFTypeRef?) -> AXError {
  precondition(!Thread.isMainThread && pid == 42 && attr as String == "AXRole")
  if Control.hold {
    Control.entered.signal()
    precondition(Control.release.wait(timeout: .now()+5) == .success)
  }
  Control.beforeNative?(); Control.beforeNative = nil
  value = Control.error == .success ? "AXApplication" as NSString : nil
  return Control.error
}
func tapTrust() -> Bool { true }
func CGPreflightListenEventAccess() -> Bool { false }
extension CGEvent {
  static func tapEnable(tap: Int, enable: Bool) { Control.tap = enable }
  static func tapIsEnabled(tap: Int) -> Bool { Control.tap }
}
enum LifetimeProbe {
  static let shared = Counter()
  final class Counter { func count(_ value: String) {} }
}
final class ProbeSeam {
  private let lock = NSLock()
  private var targetPID: pid_t
  init(_ pid: pid_t) { targetPID = pid }
  NATIVE
}
final class KeyboardCapture: PermissionLossRecipient {
  let permissionGate: KeyboardPermissionGate
  let onPermissionLost: () -> Void
  init(_ gate: KeyboardPermissionGate, _ cleanup: @escaping () -> Void) {
    permissionGate = gate; onPermissionLost = cleanup
  }
  REVISION
  LOSS
  TAP
}
enum Expr { case null; case error(String) }
final class Machine { func apply(_ handler: Expr, to: Expr) throws -> Expr { .null } }
final class Evaluator { func execute(_ body: (Machine) throws -> Expr) -> Expr { try! body(Machine()) } }
final class Context {
  let evaluator: Evaluator? = Evaluator()
  func withEvalLockNonBlocking(_ body: () -> Void) { precondition(Thread.isMainThread); body() }
}
final class Registry { func discardTransientCapture() {} }
final class LibrarySeam {
  let context = Context(), handlerRegistry = Registry()
  let permissionGate: KeyboardPermissionGate
  var permissionRecovery: Expr? = .null
  init(_ gate: KeyboardPermissionGate) { permissionGate = gate }
  CLEANUP
}
func pump(_ condition: () -> Bool) {
  let end = Date().addingTimeInterval(5)
  while !condition() {
    precondition(Date() < end, "controlled schedule did not finish")
    _ = RunLoop.main.run(mode: .default, before: Date().addingTimeInterval(0.001))
  }
}
func tapCheck(_ capture: KeyboardCapture) {
  let done = DispatchSemaphore(value: 0)
  DispatchQueue.global().async { _ = capture.checkPermission(1); done.signal() }
  pump { done.wait(timeout: .now()) == .success }
}
final class Journal { func add(_ name: String, _ fields: [String: Any] = [:]) {} }
final class Carrier { func focusLost() {} }
final class Source: PermissionLossRecipient {
  enum Feedback { case permission, finishing, unavailable }
  let admissionLock = NSRecursiveLock(), lock = NSLock(), journal = Journal(), carrier = Carrier()
  var ready = true, disposed = false, permissionDenied = false, permissionNoticePending = false
  var originWanted = true, closing = false, bindingWanted = true, bindingRunning = true
  var retained = 0, denialGeneration = 1, denialGenerationTransition = false
  var pendingPeer: String?, boundPeer: String? = "peer", feedback: Feedback?
  var nativeSource: Int? = 1
  var stopAfterPending = false
  // Inert scheduling boundary: emulate the retained stopWatching state write
  // immediately after the pending mutation releases the state mutex.
  func state<T>(_ body: () -> T) -> T {
    lock.lock()
    let value = body()
    lock.unlock()
    if stopAfterPending && permissionDenied {
      stopAfterPending = false
      lock.lock(); ready = false; bindingWanted = false; lock.unlock()
    }
    return value
  }
  SOURCE_LOSS
  SOURCE_RECORDED
  SOURCE_STATE
  SOURCE_ORIGIN
  SOURCE_REVOKE
}
@main enum Check {
  static func main() {
    let mode = CommandLine.arguments[1]
    let gate = KeyboardPermissionGate(), library: LibrarySeam
    library = LibrarySeam(gate)
    let capture = KeyboardCapture(gate) { library.permissionLost() }
    PermissionLossRoute.shared.installCapture(capture)
    let probe = ProbeSeam(42)
    let source = Source()
    PermissionLossRoute.shared.install(source)
    if mode == "pending-only" {
      source.ready = false; source.bindingWanted = false; source.bindingRunning = false
      source.boundPeer = nil; source.pendingPeer = "peer"
    }
    if mode == "disposed" { source.disposed = true }
    if mode == "changed-peer" { Control.beforeNative = { source.boundPeer = "other" } }
    WORKER_ADAPTER
    let replacement = Source()
    if mode == "changed-source" { Control.beforeNative = { PermissionLossRoute.shared.install(replacement) } }
    if mode == "generation-transition" { source.denialGenerationTransition = true }
    if mode == "intervening-stop" { source.stopAfterPending = true }
    if mode == "changed-generation" { Control.beforeNative = { source.denialGeneration += 1 } }
    if mode == "stale-revision" { Control.beforeNative = { _ = gate.suspend() } }
    if mode == "unrelated-departure" { _ = source.revokeSource("app-departure") }
    if mode == "false-trust-prior-loss" {
      Control.trust = false
      worker.request(); pump { !worker.pending }
      Control.trust = true
    }
    do {
      Control.error = .apiDisabled
      worker.request(); pump { !worker.pending }
      precondition(gate.ticket() == nil)
      tapCheck(capture)
      pump { InputProbe.snapshot()["events"].map { ($0 as! [[String:Any]]).contains { $0["stage"] as? String == "permission-cleaned" } } == true }
      precondition(!Control.tap && gate.ticket() == nil)
      Control.error = .success
      worker.request(); pump { !worker.pending }
      tapCheck(capture)
      precondition(Control.tap && gate.ticket() != nil)
    }
    if mode == "stopped" || mode == "two-denials" {
      Control.error = .apiDisabled
      if mode == "stopped" { Control.hold = true }
      else { source.ready = true; source.bindingWanted = true; source.permissionDenied = false }
      worker.request()
      if Control.hold {
        pump { Control.entered.wait(timeout: .now()) == .success }
        worker.stop(); precondition(worker.pending)
        Control.release.signal()
      }
      pump { !worker.pending }
    }
    worker.stop()
    if mode == "causal-overflow" {
      for _ in 0..<600 { DenialDeliveryWitness.add("source-delivery", ["observation": NSNull(), "cause": "padding"]) }
    }
    let data = try! JSONSerialization.data(withJSONObject: InputProbe.snapshot(), options: [.sortedKeys])
    print(String(decoding: data, as: UTF8.self))
  }
}
`.replace('WORKER_ADAPTER', (() => {
  const capture = read('KeyboardCapture.swift');
  const start = capture.indexOf('    private lazy var accessWorker =');
  const end = capture.indexOf('\n    init(', start);
  assert(start >= 0 && end > start, 'exact capture adapter unavailable');
  return capture.slice(start, end).replace('private lazy var accessWorker', 'let worker')
    .replace('gate: permissionGate', 'gate: gate').replace('[probe = nativeProbe]', '[probe]');
})())
  .replace('NATIVE',nativeBody)
  .replace('REVISION',method(read('KeyboardCapture.swift'),'    func permissionRevision('))
  .replace('SOURCE_LOSS',method(read('FocusExperiment.swift'),'    func permissionLost('))
  .replace('SOURCE_RECORDED',method(read('FocusExperiment.swift'),'    func recordedPermissionLoss('))
  .replace('SOURCE_STATE',method(read('FocusExperiment.swift'),'    private func denialSourceState('))
  .replace('SOURCE_ORIGIN',method(read('FocusExperiment.swift'),'    func denialOrigin('))
  .replace('SOURCE_REVOKE','@discardableResult '+method(read('FocusExperiment.swift'),'    private func revokeSource('))
  .replace('LOSS',method(read('KeyboardCapture.swift'),'    func permissionLost('))
  .replace('TAP',method(read('KeyboardCapture.swift'),'    private func checkPermission(').replaceAll('AXIsProcessTrusted()', 'tapTrust()'))
  .replace('CLEANUP',method(read('KeyboardLibrary.swift'),'    private func permissionLost('));
function rejection(snapshots, expected) {
  assert.equal(typeof expected, 'string', 'missing expected reason');
  let failure;
  assert.throws(() => verifyCausal(snapshots), error => {
    failure = error.message;
    assert.equal(failure.split('\n')[0], expected);
    return true;
  });
  return failure;
}
const directory = mkdtempSync(join(tmpdir(), 'k201-causal-'));
try {
  writeFileSync(join(directory, 'Check.swift'), swift);
  const binary = join(directory, 'check');
  const sources = ['KeyboardPermissionGate.swift', 'PermissionAccessWorker.swift', 'PermissionLossRoute.swift', 'InputProbe.swift'];
  const build = spawnSync('swiftc', [...sources.map(name => new URL(name, root).pathname),
    join(directory, 'Check.swift'), '-o', binary], { encoding: 'utf8' });
  assert.equal(build.status, 0, build.stderr);
  const results = [];
  let positive;
  for (const mode of ['recovery', 'pending-only', 'stopped', 'two-denials', 'disposed', 'changed-peer', 'false-trust-prior-loss', 'unrelated-departure', 'stale-revision',
    'changed-source', 'generation-transition', 'changed-generation', 'intervening-stop', 'causal-overflow']) {
    const run = spawnSync(binary, [mode], { encoding: 'utf8', timeout: 15000 });
    assert.equal(run.status, 0, mode + ': ' + run.stderr);
    const snapshot = JSON.parse(run.stdout);
    // Every rejection still has a genuine *synthetic* disagreement and recovery.
    const strict = verifyWitness([snapshot.permissionWitness]);
    let result;
    if (['recovery', 'pending-only', 'stopped', 'two-denials'].includes(mode)) {
      result = verifyCausal([snapshot]);
      if (mode === 'recovery') positive = snapshot;
      if (mode === 'pending-only') {
        const pairs = snapshot.denialDelivery.events[0].transitions;
        assert.equal(pairs[0].before.pendingPeer, 'peer');
        assert.equal(pairs[0].after.pendingPeer, null);
        assert(pairs.every(pair => !pair.before.ready && !pair.before.bindingWanted));
      }
      if (mode === 'stopped') {
        const stopped = snapshot.permissionWitness.events.find(row => row.stage === 'worker-result' && row.stopped);
        assert(stopped, 'actual stopped-worker branch must run');
        assert(!snapshot.denialDelivery.events.some(row => row.observation === stopped.observation));
        assert.deepEqual(result.qualifying.map(row => row.observation), ['1']);
      }
    } else {
      const reasons = {
        'false-trust-prior-loss': 'no coupled revocation: not a native disagreement; no mutation-local authority revocation',
        'unrelated-departure': 'no coupled revocation: no mutation-local authority revocation',
        'stale-revision': 'no coupled revocation: stale denial revision',
        'changed-source': 'no coupled revocation: changed source recipient',
        'generation-transition': 'no coupled revocation: generation transition unresolved',
        'changed-generation': 'no coupled revocation: changed source generation',
        'intervening-stop': 'no coupled revocation: no mutation-local authority revocation',
        'causal-overflow': 'missing stream prefix or gap',
        disposed: 'no coupled revocation: disposed source',
        'changed-peer': 'no coupled revocation: changed saved peer',
      };
      result = { rejected: rejection([snapshot], reasons[mode]) };
    }
    results.push({ mode, strict, result, snapshot });
  }
  const mutations = [];
  const complete = results.find(row => row.mode === 'two-denials').snapshot;
  const lastDelivery = complete.denialDelivery.events.findLast(row => row.stage === 'source-delivery');
  const tailObservation = lastDelivery.observation;
  const finishIndex = complete.permissionWitness.events.findIndex(row => row.stage === 'observation-finished' && row.observation === tailObservation);
  for (const stage of ['worker-result', 'source-delivery', 'delivery-return']) {
    const tail = structuredClone(complete);
    tail.permissionWitness.events = tail.permissionWitness.events.slice(0, finishIndex);
    tail.permissionWitness.lastSequence = tail.permissionWitness.events.at(-1).seq;
    const causalEnd = stage === 'worker-result' ? BigInt(lastDelivery.seq) - 1n
      : stage === 'source-delivery' ? BigInt(lastDelivery.seq) : BigInt(lastDelivery.seq) + 1n;
    tail.denialDelivery.events = tail.denialDelivery.events.filter(row => BigInt(row.seq) <= causalEnd);
    tail.denialDelivery.lastSequence = String(causalEnd);
    assert.equal(verifyWitness([tail.permissionWitness]).pendingAtEnd, true);
    const failure = rejection([tail], 'incomplete worker interval: end snapshot must have no occupied observation');
    mutations.push({ name: 'pending-tail-' + stage, failure, snapshots: [tail] });
  }
  for (const [name, change] of [
    ['missing-return', value => { value.denialDelivery.events = value.denialDelivery.events.filter(row => row.stage !== 'delivery-return'); }],
    ['delivery-main', value => { value.denialDelivery.events[0].mainThread = true; }],
    ['return-main', value => { value.denialDelivery.events[1].mainThread = true; }],
    ['clock-reversal', value => { value.denialDelivery.events[1].time = 0; }],
    ['wrong-cause', value => { value.denialDelivery.events[0].cause = 'keyboard-trust'; }],
    ['revision-overlap', value => { value.denialDelivery.events[0].revisionAfterSource = '999'; }],
    ['revision-saturation', value => { value.denialDelivery.events[0].revisionBeforeSource = String((1n << 64n) - 1n); }],
    ['forged-observation', value => { value.denialDelivery.events[0].observation = '999'; }],
    ['return-before-delivery', value => { value.denialDelivery.events.reverse(); }],
  ]) {
    const value = structuredClone(positive);
    change(value);
    value.denialDelivery.events.forEach((row, index) => { row.seq = String(index + 1); });
    value.denialDelivery.lastSequence = String(value.denialDelivery.events.length);
    const reasons = {
      'missing-return': 'missing or mismatched delivery return',
      'delivery-main': 'no coupled revocation: delivery moved to main',
      'return-main': 'no coupled revocation: return moved to main',
      'clock-reversal': 'no coupled revocation: delivery not within occupied-worker interval',
      'wrong-cause': 'no coupled revocation: unrelated cause',
      'revision-overlap': 'no coupled revocation: overlapping loss revision',
      'revision-saturation': 'no coupled revocation: unresolved capture revision',
      'forged-observation': 'orphan or incomplete delivery',
      'return-before-delivery': 'no coupled revocation: return precedes delivery',
    };
    const failure = rejection([value], reasons[name]);
    mutations.push({ name, failure, snapshots: [value] });
  }
  const duplicate = structuredClone(positive);
  duplicate.denialDelivery.events[0].cause = 'conflict';
  assert.throws(() => verifyCausal([positive, duplicate]), /conflicting overlap/);
  mutations.push({ name: 'conflicting-overlap', failure: rejection([positive, duplicate], 'conflicting overlap'), snapshots: [positive, duplicate] });
  const missing = structuredClone(positive);
  missing.denialDelivery.events = missing.denialDelivery.events.slice(1);
  missing.denialDelivery.dropped = '1';
  assert.throws(() => verifyCausal([missing]), /missing stream prefix/);
  mutations.push({ name: 'incomplete-overlap', failure: rejection([missing], 'missing stream prefix or gap'), snapshots: [missing] });
  const prefix = structuredClone(positive);
  prefix.denialDelivery.events = prefix.denialDelivery.events.slice(0, 1);
  prefix.denialDelivery.lastSequence = '1';
  const overlap = verifyCausal([prefix, positive]);
  const disjoint = structuredClone(positive);
  disjoint.denialDelivery.events = disjoint.denialDelivery.events.slice(1);
  disjoint.denialDelivery.dropped = '1';
  assert.throws(() => verifyCausal([prefix, disjoint]), /incomplete overlap/);
  mutations.push({ name: 'disjoint-exports', failure: rejection([prefix, disjoint], 'incomplete overlap'), snapshots: [prefix, disjoint] });
  const offset = structuredClone(positive);
  for (const [field, amount] of [['permissionWitness', 100n], ['denialDelivery', 200n]]) {
    for (const row of offset[field].events) row.seq = String(BigInt(row.seq) + amount);
    offset[field].lastSequence = String(BigInt(offset[field].lastSequence) + amount);
    offset[field].dropped = String(amount);
  }
  const offsetResult = verifyCausal([offset], { witnessAfterSequence: '100', deliveryAfterSequence: '200' });
  writeFileSync(new URL('causal-check.json', root), JSON.stringify({
    scope: 'inert native/evaluator/scheduling seams; synthetic success never qualifies macOS',
    results, mutations, overlap, prefix, offset, offsetResult,
  }, null, 2) + '\n');
  console.log(JSON.stringify({ schedules: results.length, mutations: mutations.length, nativeQualification: false }));
} finally { rmSync(directory, { recursive: true, force: true }); }
