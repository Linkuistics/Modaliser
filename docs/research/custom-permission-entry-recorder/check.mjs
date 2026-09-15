import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { readSnapshot, writeSnapshot } from './snapshot.mjs';

const directory = mkdtempSync(join(tmpdir(), 'modaliser-entry-recorder-'));
try {
  const projection = JSON.parse(gunzipSync(readFileSync(new URL('../custom-permission-entry-evidence/entry-projection.json.gz', import.meta.url))));
  const manifest = [];
  let largestSnapshot = 0;
  for (const [caseIndex, item] of projection.record.cases.entries()) {
    for (const [index, snapshot] of item.snapshots.entries()) {
      const value = structuredClone(snapshot);
      value.host.events = value.host.events.map(event => event.name === 'keyboard-sample'
        ? { ...event, probe: projection.probes[event.probe.reference] } : event);
      const reference = writeSnapshot(directory, `case-${caseIndex}-snapshot-${index}`, value);
      assert.deepEqual(readSnapshot(directory, reference), value, 'saved native observation changed');
      largestSnapshot = Math.max(largestSnapshot, reference.bytes);
      manifest.push(reference);
    }
  }
  assert.throws(() => writeSnapshot(directory, 'case-0-snapshot-0', {}), /EEXIST/);
  assert.throws(() => writeSnapshot(directory, '../escape', {}), /safe unique name/);
  const reference = manifest.at(-1);
  assert.throws(() => readSnapshot(directory, { ...reference, file: 'absent.json.gz' }), /ENOENT/);
  const bytes = readFileSync(join(directory, reference.file));
  bytes[bytes.length - 1] ^= 1;
  writeFileSync(join(directory, reference.file), bytes);
  assert.throws(() => readSnapshot(directory, reference), /identity changed/);
  console.log(JSON.stringify({ exactSnapshots: manifest.length, largestCompressedSnapshot: largestSnapshot,
    manifestBytes: Buffer.byteLength(JSON.stringify(manifest)), rejectingControls: 4 }));
} finally { rmSync(directory, { recursive: true, force: true }); }
