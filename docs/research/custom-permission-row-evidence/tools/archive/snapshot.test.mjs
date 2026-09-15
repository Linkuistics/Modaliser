import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { test } from 'node:test';
import { readSnapshot, writeSnapshot } from './snapshot.mjs';

test('snapshot binds decoded bytes as well as compressed bytes', () => {
  const root = mkdtempSync(join(tmpdir(), 'row-archive-red-'));
  const value = { evidence: 'permission λ', rows: [1, 2, 3] };
  const ref = writeSnapshot(root, 'sample', value);
  const decoded = gunzipSync(readFileSync(join(root, ref.file)));
  assert.equal(ref.decodedBytes, decoded.length);
  assert.equal(ref.decodedSHA256, createHash('sha256').update(decoded).digest('hex'));
  assert.deepEqual(readSnapshot(root, ref), value);
  assert.throws(() => readSnapshot(root, { ...ref, decodedBytes: 1 }), /decoded length/);
  assert.throws(() => readSnapshot(root, { ...ref, decodedSHA256: '0'.repeat(64) }), /decoded identity/);
  assert.throws(() => writeSnapshot(root, 'sample', value), /EEXIST/);
});
