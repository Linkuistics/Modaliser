// Exact tap-loss/check and hotkey methods plus the complete registry. AppKit is
// linked only for types; workspace tracking and native event posting never run.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = new URL('.', import.meta.url);
const capture = readFileSync(new URL('KeyboardCapture.swift', root), 'utf8');
const library = readFileSync(new URL('KeyboardLibrary.swift', root), 'utf8');
function method(source, signature) {
  const start = source.indexOf(signature);
  assert(start >= 0);
  let end = source.indexOf('{', start), depth = 1;
  for (end++; depth; end++) {
    if (source[end] === '{') depth++;
    if (source[end] === '}') depth--;
    assert(end < source.length);
  }
  return source.slice(start, end).replace('private func', 'func');
}
const lost = method(capture, '    func permissionLost(');
const check = method(capture, '    private func checkPermission(');
const hotkey = method(library, '    private func fireHotkeyHandler(');
assert(library.includes('permitted: { gate.permits(ticket) }'), 'original ticket must reach the Escape poster');
const header = `import Foundation
import AppKit
typealias CFMachPort = Int
enum KeyCode { static let escape = 53 }
func AXIsProcessTrusted() -> Bool { true }
func CGPreflightListenEventAccess() -> Bool { false }
extension CGEvent {
  static func tapEnable(tap: Int, enable: Bool) {}
  static func tapIsEnabled(tap: Int) -> Bool { false }
}
enum InputProbe { static func add(_ name: String, _ fields: [String: Any] = [:]) {} }
final class KeyboardCapture: PermissionLossRecipient {
  static let reInjectionMagic: Int64 = 1
  let permissionGate: KeyboardPermissionGate
  let onPermissionLost: () -> Void
  init(_ gate: KeyboardPermissionGate, _ cleanup: @escaping () -> Void) {
    permissionGate = gate; onPermissionLost = cleanup
  }
  LOSS
  CHECK
}
enum Expr { case null; case error(String) }
final class Machine { func apply(_ handler: Expr, to: Expr) throws -> Expr { .null } }
final class Evaluator {
  func execute(_ body: (Machine) throws -> Expr) -> Expr { try! body(Machine()) }
}
final class Context { func withEvalLockNonBlocking(_ body: () -> Void) { body() } }
// Hold immediately after the real gate returns its ticket. This only stages
// the documented callback schedule; it never grants or mutates gate state.
final class TicketSeam {
  let gate: KeyboardPermissionGate
  var returned: (() -> Void)?
  init(_ gate: KeyboardPermissionGate) { self.gate = gate }
  func ticket() -> UInt64? { let value = gate.ticket(); returned?(); return value }
  func permits(_ ticket: UInt64) -> Bool { gate.permits(ticket) }
}
final class KeyboardLibrary {
  let permissionGate: TicketSeam
  let context = Context()
  init(_ gate: KeyboardPermissionGate) { permissionGate = TicketSeam(gate) }
  func finalizeCapture(buffer: CaptureBuffer, registry: KeyboardHandlerRegistry, ticket: UInt64) {}
  HOTKEY
}
@main enum Check {
  static func main() {
    var failures: [String] = []
    for schedule in ["late-arm", "late-buffer", "armed-escape"] {
      let gate = KeyboardPermissionGate(), registry = KeyboardHandlerRegistry()
      var cleanups = 0, escapePosts = 0
      let capture = KeyboardCapture(gate) {
        registry.discardTransientCapture()
        // Model the earliest allowed canonical acknowledgement. If cleanup
        // runs off-tap it can finish before that callback creates its state.
        cleanups += 1; gate.finishCleanup()
      }
      PermissionLossRoute.shared.installCapture(capture)
      let loss = { PermissionLossRoute.shared.observedLoss("off-tap-native") }
      let key = HotkeyKey(keyCode: 97, modifiers: [])
      let ticket = gate.ticket()!
      registry.hotkeyHandlers[key] = HotkeyEntry(handler: {}, armBundleIds: ["code"])
      registry.armWindow = 100
      registry.postEscapeKeystroke = { permitted in
        loss() // after dispatch unlock, before poster's native admission
        if permitted() { escapePosts += 1 }
      }
      if schedule == "late-buffer" {
        let library = KeyboardLibrary(gate)
        library.permissionGate.returned = loss
        library.fireHotkeyHandler(.null, evaluator: Evaluator(), registry: registry)
      } else {
        registry.frontmostBundleId = {
          if schedule == "late-arm" { loss() }
          return "code"
        }
        _ = registry.dispatch(keyCode: 97, modifiers: [], isKeyDown: true,
          permitted: { gate.permits(ticket) })
        if schedule == "armed-escape" {
          _ = registry.dispatch(keyCode: 97, modifiers: [], isKeyDown: true,
            permitted: { gate.permits(ticket) })
        }
      }
      precondition(gate.ticket() == nil)
      gate.observedUsableAccess(gate.beginObservation())
      precondition(capture.checkPermission(1), "fresh access plus serviced cleanup must resume")
      let ordinary = registry.dispatch(keyCode: 12, modifiers: [], isKeyDown: false)
      if registry.armState != .idle || ordinary != .passThrough || cleanups != 1 || escapePosts != 0 {
        failures.append(schedule)
      }
    }
    if !failures.isEmpty { print("cleanup violations: \\(failures)"); exit(1) }
    print("late arm/buffer cleanup and armed Escape ticket schedules pass")
  }
}
`;
const directory = mkdtempSync(join(tmpdir(), 'k173-tap-'));
const results = [];
try {
  for (const mutant of [false, true]) {
    const loss = mutant ? `func permissionLost(_ stage: String) {
      if permissionGate.suspend() {
        _ = permissionGate.takeCleanupRequest()
        onPermissionLost()
      }
    }` : lost;
    writeFileSync(join(directory, 'Check.swift'), header.replace('LOSS', loss).replace('CHECK', check).replace('HOTKEY', hotkey));
    const binary = join(directory, 'check');
    const sources = ['KeyboardPermissionGate.swift', 'PermissionLossRoute.swift', 'KeyboardHandlerRegistry.swift']
      .map(name => new URL(name, root).pathname);
    const build = spawnSync('swiftc', [...sources, join(directory, 'Check.swift'), '-o', binary], { encoding: 'utf8' });
    assert.equal(build.status, 0, build.stderr);
    const run = spawnSync(binary, [], { encoding: 'utf8', timeout: 15000 });
    const row = { mutant, status: run.status, signal: run.signal, output: run.stdout, error: run.stderr };
    results.push(row);
    assert(!run.error, 'test must terminate without timeout');
    assert.equal(run.status, mutant ? 1 : 0, JSON.stringify(row));
  }
  const hashes = Object.fromEntries(['KeyboardCapture.swift', 'KeyboardLibrary.swift', 'KeyboardHandlerRegistry.swift']
    .map(name => [name, createHash('sha256').update(readFileSync(new URL(name, root))).digest('hex')]));
  const evidence = { scope: 'exact methods/registry with inert OS and Scheme; no native delivery claim', hashes, results };
  writeFileSync(new URL('tap-cleanup-check.json', root), JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence));
} finally { rmSync(directory, { recursive: true, force: true }); }
