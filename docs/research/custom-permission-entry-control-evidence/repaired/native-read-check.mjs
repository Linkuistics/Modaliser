// Run the exact native read/classification body with only OS boundaries replaced.
// AppKit supplies types; no workspace lookup, permission call or host AX read runs.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = new URL('.', import.meta.url);
const source = readFileSync(new URL('NativePermissionProbe.swift', root), 'utf8');
const start = source.indexOf('    func read(');
assert(start > 0);
const body = source.slice(start, source.lastIndexOf('}'))
  .replaceAll('AXIsProcessTrusted()', 'controlledTrust()')
  .replaceAll('AXUIElementCreateApplication(pid)', 'controlledApplication(pid)')
  .replaceAll('AXUIElementCopyAttributeValue(', 'controlledRead(');
assert(!body.includes('AXIsProcessTrusted(') && !body.includes('AXUIElementCopyAttributeValue('));
const header = `import Foundation
import AppKit
import ApplicationServices
enum InputProbe {
  static var events: [[String: Any]] = []
  static func add(_ stage: String, _ fields: [String: Any] = [:]) {
    var row = fields; row["stage"] = stage; events.append(row)
  }
}
enum LifetimeProbe {
  static let shared = Counter()
  final class Counter { func count(_ value: String) {} }
}
enum NativeControl {
  static var trust = [true, true]
  static var role: String? = "AXApplication"
  static var result = AXError.success
  static var calls = 0
}
func controlledTrust() -> Bool { NativeControl.trust.removeFirst() }
func controlledApplication(_ pid: pid_t) -> pid_t { pid }
func controlledRead(_ pid: pid_t, _ attribute: CFString, _ value: inout CFTypeRef?) -> AXError {
  precondition(!Thread.isMainThread && pid == 42)
  precondition(attribute as String == "AXRole")
  NativeControl.calls += 1
  value = NativeControl.role.map { $0 as NSString }
  return NativeControl.result
}
final class ProbeSeam {
  private let lock = NSLock()
  private var targetPID: pid_t
  private var previous = ""
  init(_ pid: pid_t) { targetPID = pid }
  BODY
}
func label(_ value: PermissionAccessVerdict) -> String {
  switch value { case .usable: return "usable"; case .denied: return "denied"; case .unknown: return "unknown" }
}
@main enum Check {
  static func main() {
    let done = DispatchSemaphore(value: 0)
    DispatchQueue.global().async {
      var rows: [[String: Any]] = []
      let cases: [(String, pid_t, [Bool], AXError, String?, String, Int)] = [
        ("usable", 42, [true,true], .success, "AXApplication", "usable", 1),
        ("api-disabled", 42, [true,true], .apiDisabled, nil, "denied", 1),
        ("false-before", 42, [false], .success, nil, "denied", 0),
        ("false-after", 42, [true,false], .success, "AXApplication", "denied", 1),
        ("wrong-role", 42, [true,true], .success, "AXWindow", "unknown", 1),
        ("nil-role", 42, [true,true], .success, nil, "unknown", 1),
        ("unknown-error", 42, [true,true], .cannotComplete, nil, "unknown", 1),
        ("self", getpid(), [true], .success, nil, "unknown", 0),
        ("missing", 0, [true], .success, nil, "unknown", 0),
      ]
      for (name, pid, trust, error, role, want, calls) in cases {
        InputProbe.events = []; NativeControl.trust = trust; NativeControl.role = role
        NativeControl.result = error; NativeControl.calls = 0
        let result = label(ProbeSeam(pid).read())
        precondition(result == want && NativeControl.calls == calls && NativeControl.trust.isEmpty)
        rows.append(["case":name,"verdict":result,"calls":calls,"events":InputProbe.events])
      }
      let data = try! JSONSerialization.data(withJSONObject: rows, options: [.sortedKeys])
      print(String(decoding: data, as: UTF8.self)); done.signal()
    }
    precondition(done.wait(timeout: .now()+5) == .success)
  }
}
`;
const temporary = mkdtempSync(join(tmpdir(), 'k178-native-read-'));
try {
  writeFileSync(join(temporary, 'Check.swift'), header.replace('BODY', body));
  const binary = join(temporary, 'check');
  const build = spawnSync('swiftc', [new URL('KeyboardPermissionGate.swift', root).pathname,
    new URL('PermissionAccessWorker.swift', root).pathname, join(temporary, 'Check.swift'), '-o', binary], { encoding: 'utf8' });
  assert.equal(build.status, 0, build.stderr);
  const run = spawnSync(binary, [], { encoding: 'utf8', timeout: 10000 });
  assert.equal(run.status, 0, run.stderr);
  const cases = JSON.parse(run.stdout);
  for (const row of cases) {
    assert.equal(row.events.length, 1, `${row.case}: every classified observation needs one raw record`);
    const observation = row.events[0];
    assert.equal(observation.verdict, row.verdict, `${row.case}: emitted verdict missing or incorrect`);
    assert.equal(observation.readPerformed, row.calls === 1, `${row.case}: skipped read must be explicit`);
    if (row.case === 'usable') assert.equal(observation.role, 'AXApplication', 'returned role missing');
    if (row.calls === 0) {
      assert.equal(observation.axError, null);
      assert.equal(observation.trustedAfter, null, 'a skipped trust read must not be fabricated');
    }
  }
  writeFileSync(new URL('native-read-check.json', root), JSON.stringify({ scope: 'controlled native boundaries only', cases }, null, 2)+'\n');
  console.log('Nine exact native-classification and raw-observation cases pass.');
} finally { rmSync(temporary, { recursive: true, force: true }); }
