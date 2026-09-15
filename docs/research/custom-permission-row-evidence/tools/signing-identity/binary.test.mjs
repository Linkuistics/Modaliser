import assert from 'node:assert/strict';
import { test } from 'node:test';
import { executable } from './fixtures.mjs';
import { compareBytes } from './binary.mjs';

test('only the trailing signature and its two size fields may differ', () => {
  const a = executable(), b = executable(24), saved = Buffer.from(a);
  b.fill(0x12, 256);
  const result = compareBytes(a, b);
  assert.equal(result.matchingPrefixBytes, 256);
  assert.equal(result.compiled.signature.size, 16);
  assert.equal(result.deployed.signature.size, 24);
  assert.notEqual(result.compiled.sha256, result.deployed.sha256);
  assert.deepEqual(a, saved, 'normalization must not change original bytes');
});
test('every prefix byte outside the two fields is compared', () => {
  for (let offset = 0; offset < 256; offset++) {
    if ((offset >= 152 && offset < 160) || (offset >= 188 && offset < 192)) continue;
    const changed = executable(); changed[offset] ^= 1;
    assert.throws(() => compareBytes(executable(), changed), undefined, 'accepted byte ' + offset);
  }
});
// The same malformed bytes on both sides must refuse: equality is insufficient.
const corruptions = [
  ['short header', b => b.subarray(0, 31)],
  ['fat executable', b => { b.writeUInt32LE(0xcafebabe); return b; }],
  ['wrong architecture', b => { b.writeUInt32LE(7, 4); return b; }],
  ['non executable', b => { b.writeUInt32LE(1, 12); return b; }],
  ['load table extends past EOF', b => { b.writeUInt32LE(1000, 20); return b; }],
  ['load table count mismatch', b => { b.writeUInt32LE(2, 16); return b; }],
  ['zero command size', b => { b.writeUInt32LE(0, 36); return b; }],
  ['unaligned command size', b => { b.writeUInt32LE(71, 36); return b; }],
  ['short segment command', b => { b.writeUInt32LE(64, 36); return b; }],
  ['section count exceeds segment command', b => { b.writeUInt32LE(1, 96); return b; }],
  ['missing signature', b => { b.writeUInt32LE(2, 176); return b; }],
  ['signature command has extra bytes', b => { b.writeUInt32LE(24, 180); b.writeUInt32LE(168, 20); return b; }],
  ['duplicate linkedit', b => { b.fill(0, 40, 56); b.write('__LINKEDIT', 40); return b; }],
  ['missing linkedit', b => { b.fill(0, 112, 128); return b; }],
  ['embedded zero in linkedit name', b => { b[114] = 0; return b; }],
  ['signature not a tail', b => { b.writeUInt32LE(15, 188); return b; }],
  ['empty signature', b => { b.writeUInt32LE(272, 184); b.writeUInt32LE(0, 188); return b; }],
  ['linkedit does not reach EOF', b => { b.writeBigUInt64LE(47n, 152); return b; }],
  ['linkedit offset loses integer precision', b => { b.writeBigUInt64LE(1n << 60n, 144); return b; }],
  ['signature overlaps load table', b => { b.writeUInt32LE(184, 184); b.writeUInt32LE(88, 188); return b; }],
  ['linkedit begins after signature', b => { b.writeBigUInt64LE(260n, 144); b.writeBigUInt64LE(12n, 152); return b; }],
  ['ordinary segment overlaps signature', b => { b.writeBigUInt64LE(260n, 80); return b; }],
  ['duplicate signature', b => {
    b.writeUInt32LE(4, 16); b.writeUInt32LE(176, 20); b.copy(b, 192, 176, 192); return b;
  }],
];
for (const [name, mutate] of corruptions) test(name + ' refuses even when identical', () => {
  const bytes = mutate(executable()); assert.throws(() => compareBytes(bytes, bytes));
});
