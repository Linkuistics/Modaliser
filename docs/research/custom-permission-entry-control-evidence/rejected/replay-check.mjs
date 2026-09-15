// Compile the exact two candidate methods with deterministic native-call doubles.
// No GUI or host CGEvent posting occurs. The detached-buffer and event-construction
// schedules exercise the actual method bodies, including the final admission check.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const source = readFileSync(new URL(process.argv[2] === 'reviewed' ? 'reviewed-KeyboardLibrary.swift' : 'KeyboardLibrary.swift', import.meta.url), 'utf8');
function method(name) {
  const start = source.indexOf('    private func ' + name + '(');
  assert(start >= 0);
  let end = source.indexOf('{', start), depth = 1;
  for (end++; depth; end++) {
    if (source[end] === '{') depth++;
    if (source[end] === '}') depth--;
    assert(end < source.length);
  }
  return source.slice(start, end).replace('private func', 'func');
}
const bodies = method('finalizeCapture') + '\n' + method('postSyntheticKeyEvent');
const corrected = bodies.includes('ticket: UInt64');
const stub = `
import Foundation
struct BufferedKeyEvent { let keyCode: Int; let modifiers = 0; let isKeyDown = true }
final class CaptureBuffer {}
final class KeyboardHandlerRegistry {
    var catchAllHandler: ((Int, Int) -> Bool)?
    var detached: (() -> Void)?
    func takeBufferIfCurrent(_ buffer: CaptureBuffer) -> [BufferedKeyEvent]? {
        detached?()
        return [BufferedKeyEvent(keyCode: 12), BufferedKeyEvent(keyCode: 7)]
    }
}
enum InputProbe { static func add(_ name: String, _ fields: [String: Any] = [:]) {} }
enum KeyboardCapture { static let reInjectionMagic: Int64 = 1 }
enum Field { case eventSourceUserData }
enum Tap { case cgSessionEventTap }
final class CGEvent {
    static var constructed: (() -> Void)?
    static var posted: (() -> Void)?
    static var keys: [Int] = []
    var flags = 0
    let key: Int
    init?(keyboardEventSource: Int?, virtualKey: Int, keyDown: Bool) {
        key = virtualKey
        Self.constructed?()
    }
    func setIntegerValueField(_ field: Field, value: Int64) {}
    func post(tap: Tap) { Self.keys.append(key); Self.posted?() }
}
final class KeyboardLibrary {
    let permissionGate = KeyboardPermissionGate()
    METHODS
    func exercise(_ registry: KeyboardHandlerRegistry) {
        let ticket = permissionGate.ticket()!
        finalizeCapture(buffer: CaptureBuffer(), registry: registryTICKET)
    }
}
@main enum Check {
    static func main() {
        var failures: [String] = []
        for schedule in ["current", "detached-denied", "detached-restored", "construction-restored", "between-posts", "stale-catch-all"] {
            let library = KeyboardLibrary()
            let registry = KeyboardHandlerRegistry()
            CGEvent.keys = []; CGEvent.constructed = nil; CGEvent.posted = nil
            let revoke = { _ = library.permissionGate.suspend() }
            let restore = { revoke(); _ = library.permissionGate.takeCleanupRequest(); library.permissionGate.finishCleanup(); library.permissionGate.observedUsableAccess(library.permissionGate.beginObservation()); precondition(library.permissionGate.resume()) }
            var selected: [Int] = []
            switch schedule {
            case "detached-denied": registry.detached = revoke
            case "detached-restored": registry.detached = restore
            case "construction-restored": CGEvent.constructed = restore
            case "between-posts": CGEvent.posted = restore
            case "stale-catch-all":
                registry.detached = restore
                registry.catchAllHandler = { key, _ in selected.append(key); return true }
            default: break
            }
            library.exercise(registry)
            let expected = schedule == "current" ? [12, 7] : schedule == "between-posts" ? [12] : []
            if CGEvent.keys != expected || !selected.isEmpty { failures.append(schedule) }
        }
        if !failures.isEmpty { print("replay violations: \\(failures)"); exit(1) }
        print("six detached-buffer/native-admission schedules pass")
    }
}
`;
const directory = mkdtempSync(join(tmpdir(), 'k162-replay-'));
const results = [];
try {
  for (const mutant of corrected ? [false, true] : [false]) {
    let methods = bodies;
    if (mutant) {
      const check = /        guard permissionGate\.permits\(ticket\) else \{\n            InputProbe\.add\("stale-reinject-discarded"\)\n            return\n        \}\n/;
      assert(check.test(methods), 'counter-control must remove exactly the last post fence');
      methods = methods.replace(check, '');
    }
    const generated = stub.replace('METHODS', methods).replace('registryTICKET', 'registry' + (corrected ? ', ticket: ticket' : ''));
    writeFileSync(join(directory, 'Check.swift'), generated);
    const build = spawnSync('swiftc', [new URL('KeyboardPermissionGate.swift', import.meta.url).pathname, join(directory, 'Check.swift'), '-o', join(directory, 'check')], { encoding: 'utf8' });
    assert.equal(build.status, 0, build.stderr);
    const run = spawnSync(join(directory, 'check'), [], { encoding: 'utf8' });
    results.push({ mutant, status: run.status, stdout: run.stdout, stderr: run.stderr });
  }
  const result = { sourceSHA256: createHash('sha256').update(source).digest('hex'), corrected, results };
  writeFileSync(new URL(corrected ? 'replay-check.json' : 'replay-red.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
  if (corrected) {
    assert.equal(results[0].status, 0);
    assert.equal(results[1].status, 1, 'removing the per-post fence must fail');
  } else assert.equal(results[0].status, 1, 'the reviewed candidate must reproduce stale replay');
} finally { rmSync(directory, { recursive: true, force: true }); }
