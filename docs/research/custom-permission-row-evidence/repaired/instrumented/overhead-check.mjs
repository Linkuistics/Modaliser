// Inert, single-thread logging cost. This does not bound native/concurrent load.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = new URL('.', import.meta.url);
const directory = mkdtempSync(join(tmpdir(), 'k201-overhead-'));
try {
  const path = join(directory, 'Check.swift'), binary = join(directory, 'check');
  const fixture = JSON.parse(readFileSync(new URL('causal-check.json', root))).results[0].snapshot.denialDelivery.events[0];
  const fixturePath = join(directory, 'row.json');
  writeFileSync(fixturePath, JSON.stringify(fixture));
  writeFileSync(path, `import Foundation
@main enum Check {
 static func main() throws {
   let row = try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1]))) as! [String: Any]
   let gate = KeyboardPermissionGate(), ticket: UInt64
   ticket = gate.ticket()!
   let start = ProcessInfo.processInfo.systemUptime
   for _ in 0..<10000 { DenialDeliveryWitness.add("source-delivery", row) }
   let appendSeconds = ProcessInfo.processInfo.systemUptime - start
   let snapshotStart = ProcessInfo.processInfo.systemUptime
   let snapshot = DenialDeliveryWitness.snapshot()
   let data = try JSONSerialization.data(withJSONObject: snapshot)
   let snapshotSeconds = ProcessInfo.processInfo.systemUptime - snapshotStart
   precondition((snapshot["events"] as! [[String: Any]]).count == 512)
   precondition(snapshot["dropped"] as! String == "9488")
   precondition(gate.permits(ticket), "diagnostic logging changed authority")
   let result: [String: Any] = ["appends": 10000, "appendSeconds": appendSeconds,
     "snapshotAndJSONSeconds": snapshotSeconds, "snapshotBytes": data.count,
     "capacityRows": 512, "authorityUnaffected": true]
   print(String(decoding: try JSONSerialization.data(withJSONObject: result, options: [.sortedKeys]), as: UTF8.self))
 }
}`);
  const build = spawnSync('swiftc', [new URL('KeyboardPermissionGate.swift', root).pathname, path, '-o', binary], { encoding: 'utf8' });
  assert.equal(build.status, 0, build.stderr);
  const run = spawnSync(binary, [fixturePath], { encoding: 'utf8', timeout: 15000 });
  assert.equal(run.status, 0, run.stderr);
  const result = { ...JSON.parse(run.stdout), limits: 'Single thread and one retained peer/row shape only. Includes ring append and snapshot serialization; excludes native load, contention and owner-state dictionary capture. No cadence guarantee.' };
  writeFileSync(new URL('overhead-check.json', root), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
} finally { rmSync(directory, { recursive: true, force: true }); }
