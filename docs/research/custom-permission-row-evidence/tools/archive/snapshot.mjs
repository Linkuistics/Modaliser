// Save each observation independently; an aggregate holds references only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export function writeSnapshot(directory, name, value) {
  assert(/^[a-z][a-z0-9-]*$/.test(name), 'a snapshot needs a safe unique name');
  const decoded = Buffer.from(JSON.stringify(value) + '\n');
  const bytes = gzipSync(decoded);
  const file = name + '.json.gz';
  writeFileSync(resolve(directory, file), bytes, { flag: 'wx' });
  return { file, sha256: hash(bytes), bytes: bytes.length,
    decodedSHA256: hash(decoded), decodedBytes: decoded.length };
}

export function readSnapshot(directory, reference) {
  assert(/^[a-z][a-z0-9-]*\.json\.gz$/.test(reference.file), 'invalid snapshot reference');
  const bytes = readFileSync(resolve(directory, reference.file));
  assert.equal(bytes.length, reference.bytes, 'snapshot length changed');
  assert.equal(hash(bytes), reference.sha256, 'snapshot identity changed');
  const decoded = gunzipSync(bytes);
  assert.equal(decoded.length, reference.decodedBytes, 'decoded length changed');
  assert.equal(hash(decoded), reference.decodedSHA256, 'decoded identity changed');
  return JSON.parse(decoded);
}
