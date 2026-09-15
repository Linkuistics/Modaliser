// Compile the candidate's exact arbitration methods with inert OS/owner seams.
// Loss during cleanup and repeated loss are deterministic schedules, not sleeps.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const source = readFileSync(new URL('FocusExperiment.swift', import.meta.url), 'utf8');
const method = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
const pending = method('    private func preparePending()', '    private func state');
const loss = method('    func permissionLost(', '    // Called synchronously by ARC');
const state = method('    private func state<T>', '    func admit(');
assert(pending.includes('Transfer one explicit intent') && loss.includes('Every loss clears it'));
const revoke = method("    private func revokeSource(", "    private func bind(");
const header = `import Foundation
final class Journal { func add(_ name: String, _ fields: [String: Any] = [:]) {} }
final class Harness {
 enum Feedback { case permission, finishing, unavailable }
 let admissionLock = NSRecursiveLock(), lock = NSLock(), journal = Journal()
 var ready = false, disposed = false, permissionDenied = false, permissionNoticePending = false
 var originWanted = true, closing = false, bindingWanted = false, bindingRunning = false
 var denialGeneration = 0, denialGenerationTransition = false
 var nativeSource: Int?
 final class Carrier { func focusLost() {} }; let carrier = Carrier()
 var retained = 0, launches = 0
 var pendingPeer: String?, boundPeer: String?, feedback: Feedback?
 var workspaceObservers = [1]
 var cleanup: (() -> Void)?
 func stopWatching(clearFeedback: Bool) { cleanup?(); workspaceObservers = []; ready = false; bindingWanted = false }
 func startWatching() { if bindingWanted && !permissionDenied { launches += 1 } }
 @discardableResult ${revoke}
`;
const tests = `
 func check() {
   pendingPeer = "peer"
   cleanup = { self.permissionLost("during-cleanup") }
   preparePending()
   precondition(launches == 0 && pendingPeer == nil && !bindingWanted, "extracted intent survived loss")
   cleanup = nil; bindingRunning = true; ready = true; bindingWanted = true; permissionDenied = false
   permissionLost("first")
   pendingPeer = "fresh-listing-before-second-loss"
   permissionLost("second")
   bindingRunning = false
   preparePending()
   precondition(launches == 0 && pendingPeer == nil, "repeated loss preserved pending intent")
   pendingPeer = "new-explicit-after-loss"
   preparePending()
   precondition(launches == 1 && bindingWanted && !permissionDenied, "new explicit intent could not acquire")
 }
}
Harness().check()
print("exact arbitration methods: cleanup loss, repeated loss, explicit retry passed")
`;
const directory = mkdtempSync(join(tmpdir(), 'k169-arbitration-'));
const variants = [
  ['candidate', pending, loss, true],
  ['extracted-intent', pending.replace('if !workspaceObservers.isEmpty { stopWatching(clearFeedback: false) }', '').replace('guard let peer else { return }', 'guard let peer else { return }; if !workspaceObservers.isEmpty { stopWatching(clearFeedback: false) }; bindingWanted = true; permissionDenied = false'), loss, false],
  ['repeated-loss', pending, loss.replace('let authority =', 'guard !permissionDenied else { return false }; let authority ='), false],
];
const result = [];
for (const [name, p, l, pass] of variants) {
  const file = join(directory, name + '.swift'), binary = join(directory, name);
  writeFileSync(file, header + p + l + state + tests);
  const build = spawnSync('swiftc', [file, '-o', binary], { encoding: 'utf8', env: { ...process.env, DEVELOPER_DIR: '/Library/Developer/CommandLineTools' } });
  assert.equal(build.status, 0, build.stderr);
  const run = spawnSync(binary, [], { encoding: 'utf8' });
  assert.equal(run.status === 0, pass, name);
  result.push({ name, status: run.status, signal: run.signal, output: run.stdout, failure: run.stderr.split('\n')[0] });
}
console.log(JSON.stringify(result));
