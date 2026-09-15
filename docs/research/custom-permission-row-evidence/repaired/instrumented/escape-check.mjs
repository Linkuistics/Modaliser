// The exact default poster with inert CGEvent construction/posting. No host key.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = new URL('.', import.meta.url);
const source = readFileSync(new URL('KeyboardHandlerRegistry.swift', root), 'utf8');
const start = source.indexOf('    private static func defaultPostEscape(');
const end = source.indexOf('    static let primaryModifiers', start);
assert(start >= 0 && end > start);
const body = source.slice(start, end).replace('private static func', 'static func');
const header = `import Foundation
typealias CGKeyCode = Int
enum KeyCode { static let escape = 53 }
enum KeyboardCapture { static let reInjectionMagic: Int64 = 1 }
enum Field { case eventSourceUserData }
enum Tap { case cgSessionEventTap }
final class CGEvent {
  static var constructed: (() -> Void)?
  static var posted: (() -> Void)?
  static var events: [Bool] = []
  let down: Bool
  init?(keyboardEventSource: Int?, virtualKey: Int, keyDown: Bool) {
    down = keyDown; Self.constructed?()
  }
  func setIntegerValueField(_ field: Field, value: Int64) {}
  func post(tap: Tap) { Self.events.append(down); Self.posted?() }
}
final class KeyboardHandlerRegistry {
METHOD
}
@main enum Check {
 static func main() {
  var failures: [String] = []
  for schedule in ["current", "after-unlock", "restored-old", "construction", "between-posts"] {
    let gate = KeyboardPermissionGate(), ticket = gate.ticket()!
    CGEvent.events = []; CGEvent.constructed = nil; CGEvent.posted = nil
    let loss = { _ = gate.suspend() }
    let restore = { loss(); _ = gate.takeCleanupRequest(); gate.finishCleanup();
      gate.observedUsableAccess(gate.beginObservation()); precondition(gate.resume()) }
    switch schedule {
    case "after-unlock": loss()
    case "restored-old": restore()
    case "construction": CGEvent.constructed = restore
    case "between-posts": CGEvent.posted = restore
    default: break
    }
    KeyboardHandlerRegistry.defaultPostEscape { gate.permits(ticket) }
    let expected: [Bool] = schedule == "current" ? [true, false] : schedule == "between-posts" ? [true] : []
    if CGEvent.events != expected { failures.append(schedule) }
  }
  if !failures.isEmpty { print("Escape violations: \\(failures)"); exit(1) }
  print("five Escape admission schedules pass")
 }
}
`;
const directory = mkdtempSync(join(tmpdir(), 'k173-escape-'));
const results = [];
try {
  for (const mutant of [false, true]) {
    const check = /            guard permitted\(\) else \{ return \}\n/;
    assert(check.test(body));
    writeFileSync(join(directory, 'Check.swift'), header.replace('METHOD', mutant ? body.replace(check, '') : body));
    const binary = join(directory, 'check');
    const build = spawnSync('swiftc', [new URL('KeyboardPermissionGate.swift', root).pathname,
      join(directory, 'Check.swift'), '-o', binary], { encoding: 'utf8' });
    assert.equal(build.status, 0, build.stderr);
    const run = spawnSync(binary, [], { encoding: 'utf8' });
    results.push({ mutant, status: run.status, output: run.stdout, error: run.stderr });
    assert.equal(run.status, mutant ? 1 : 0);
  }
  const evidence = { sourceSHA256: createHash('sha256').update(source).digest('hex'), results };
  writeFileSync(new URL('escape-check.json', root), JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence));
} finally { rmSync(directory, { recursive: true, force: true }); }
