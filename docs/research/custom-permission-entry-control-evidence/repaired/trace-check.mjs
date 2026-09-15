// Exact read, worker, gate, tap and canonical-cleanup methods; controlled OS and
// evaluator boundaries. These traces test the instrument, not macOS permission.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyWitness } from './witness-oracle.mjs';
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
}
func controlledTrust() -> Bool { true }
func controlledApplication(_ pid: pid_t) -> pid_t { pid }
func controlledRead(_ pid: pid_t, _ attr: CFString, _ value: inout CFTypeRef?) -> AXError {
  precondition(!Thread.isMainThread && pid == 42 && attr as String == "AXRole")
  if Control.hold {
    Control.entered.signal()
    precondition(Control.release.wait(timeout: .now()+5) == .success)
  }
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
@main enum Check {
  static func main() {
    let mode = CommandLine.arguments[1]
    let gate = KeyboardPermissionGate(), library: LibrarySeam
    library = LibrarySeam(gate)
    let capture = KeyboardCapture(gate) { library.permissionLost() }
    PermissionLossRoute.shared.installCapture(capture)
    let probe = ProbeSeam(mode == "missing" ? 0 : mode == "self" ? getpid() : 42)
    let worker = PermissionAccessWorker(gate: gate, readObservation: probe.read,
      loss: { PermissionLossRoute.shared.observedLoss("native-access-probe") })
    if mode == "recovery" || mode == "bounded" {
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
    } else {
      PermissionLossRoute.shared.observedLoss("controlled-loss")
      tapCheck(capture)
      pump { InputProbe.snapshot()["events"].map { ($0 as! [[String:Any]]).contains { $0["stage"] as? String == "permission-cleaned" } } == true }
      Control.hold = mode == "stale" || mode == "stopped"
      Control.error = mode == "unknown" ? .cannotComplete : .success
      worker.request()
      if Control.hold {
        pump { Control.entered.wait(timeout: .now()) == .success }
        if mode == "stale" { PermissionLossRoute.shared.observedLoss("newer-loss") }
        else { worker.stop(); precondition(worker.pending) }
        Control.release.signal()
      }
      pump { !worker.pending }
      tapCheck(capture)
      precondition(gate.ticket() == nil && !Control.tap)
    }
    worker.stop()
    if mode == "bounded" {
      let ticket = gate.ticket()!
      for _ in 0..<600 { PermissionWitness.add("padding") }
      precondition(gate.permits(ticket), "diagnostic overflow affected authority")
    }
    let data = try! JSONSerialization.data(withJSONObject: InputProbe.snapshot(), options: [.sortedKeys])
    print(String(decoding: data, as: UTF8.self))
  }
}
`.replace('NATIVE',nativeBody)
  .replace('LOSS',method(read('KeyboardCapture.swift'),'    func permissionLost('))
  .replace('TAP',method(read('KeyboardCapture.swift'),'    private func checkPermission(').replaceAll('AXIsProcessTrusted()', 'tapTrust()'))
  .replace('CLEANUP',method(read('KeyboardLibrary.swift'),'    private func permissionLost('));
const directory = mkdtempSync(join(tmpdir(),'k178-trace-'));
try {
  writeFileSync(join(directory,'Check.swift'),swift);
  const binary=join(directory,'check');
  const sources=['KeyboardPermissionGate.swift','PermissionAccessWorker.swift','PermissionLossRoute.swift','InputProbe.swift'];
  const build=spawnSync('swiftc',[...sources.map(name=>new URL(name,root).pathname),join(directory,'Check.swift'),'-o',binary],{encoding:'utf8'});
  assert.equal(build.status,0,build.stderr);
  const results=[]; let recovery;
  for (const mode of ['recovery','stale','stopped','unknown','missing','self','bounded']) {
    const run=spawnSync(binary,[mode],{encoding:'utf8',timeout:15000});
    assert.equal(run.status,0,mode+': '+run.stderr);
    const snapshot=JSON.parse(run.stdout);
    const witness=snapshot.permissionWitness;
    let result;
    if(mode==='bounded') {
      assert.equal(witness.events.length,512);
      assert(BigInt(witness.dropped)>0n);
      assert.throws(()=>verifyWitness([witness]),/witness sequence gap/);
      result={bounded:true,authorityUnaffected:true};
    } else result=verifyWitness([witness],{requireDisagreement:mode==='recovery',requireRecovery:mode==='recovery'});
    if(mode==='recovery') recovery=witness;
    results.push({mode,result,snapshot});
  }
  // Two polls can retain a complete interval even after the later poll drops
  // its prefix. Neither missing history nor contradictory overlap is accepted.
  const middle=Math.ceil(recovery.events.length/2);
  const prefix={events:recovery.events.slice(0,middle),
    lastSequence:recovery.events[middle-1].seq,dropped:'0'};
  const suffix={events:recovery.events.slice(middle-2),
    lastSequence:recovery.lastSequence,dropped:String(middle-2)};
  const merged=verifyWitness([prefix,suffix]);
  assert.deepEqual(merged,verifyWitness([recovery]));
  const changes=[
    ['missing-native',events=>events.filter(row=>row.stage!=='native-verdict'),/worker result lacks native return/],
    ['wrong-role',events=>{events.find(row=>row.stage==='native-verdict'&&row.verdict==='usable').role='AXWindow';return events;},/native classification/],
    ['wrong-type',events=>{events.find(row=>row.stage==='native-verdict'&&row.verdict==='usable').valueType='impossible';return events;},/native classification/],
    ['wrong-revision',events=>{events.find(row=>row.stage==='worker-result').revision='999';return events;},/worker revision mismatch/],
    ['stopped-result',events=>{events.find(row=>row.stage==='worker-result').stopped=true;return events;},/stopped result mislabeled/],
    ['missing-cleanup',events=>events.filter(row=>row.stage!=='cleanup-finished'),/resume before canonical cleanup/],
    ['missing-resume',events=>events.filter(row=>row.stage!=='resume-admitted'),/tap enable lacks current resume admission/],
    ['unaccepted-recovery',events=>{events.find(row=>row.stage==='usable-admission').accepted=false;return events;},/resume lacks accepted observation/],
    ['mismatched-recovery',events=>{events.find(row=>row.stage==='tap-enabled').observation='999';return events;},/tap enable lacks current resume admission/],
    ['disabled-tap',events=>{events.find(row=>row.stage==='tap-enabled').enabled=false;return events;},/tap did not enable/],
    ['no-disagreement',events=>{events.find(row=>row.stage==='native-verdict'&&row.verdict==='denied').trustedAfter=false;return events;},/missing true-trust/],
    ['no-denial-delivery',events=>{events.find(row=>row.stage==='observation-finished').denialDelivered=false;return events;},/denial delivery missing/],
  ];
  const mutations=[];
  for(const [name,change,reason] of changes) {
    const events=change(structuredClone(recovery.events));
    events.forEach((row,index)=>row.seq=String(index+1));
    const snapshot={events,lastSequence:String(events.length),dropped:'0'};
    assert.throws(()=>verifyWitness([snapshot]),reason,name);
    mutations.push({name,rejectedFor:reason.source});
  }
  const duplicate=structuredClone(recovery); duplicate.events[0].revision='corrupted';
  assert.throws(()=>verifyWitness([recovery,duplicate]),/conflicting witness record/);
  mutations.push({name:'conflicting-snapshot',rejectedFor:'conflicting witness record'});
  writeFileSync(new URL('trace-check.json',root),JSON.stringify({scope:'controlled OS/evaluator boundaries; no native qualification',results,mergedSnapshots:{prefix,suffix,result:merged},mutations},null,2)+'\n');
  console.log(`${results.length} exact-method schedules and ${mutations.length} corrupted-evidence controls pass.`);
} finally {rmSync(directory,{recursive:true,force:true});}
