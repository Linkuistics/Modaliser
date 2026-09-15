import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const linkeditName = Buffer.from('__LINKEDIT\0\0\0\0\0\0');
function subject(bytes) {
  assert(Buffer.isBuffer(bytes) && bytes.length >= 32, 'complete Mach-O header required');
  assert.equal(bytes.readUInt32LE(0), 0xfeedfacf, 'thin little-endian 64-bit Mach-O required');
  assert.equal(bytes.readUInt32LE(4), 0x0100000c, 'arm64 required');
  assert.equal(bytes.readUInt32LE(12), 2, 'MH_EXECUTE required');
  // Layout/alignment: https://github.com/apple-oss-distributions/xnu/blob/xnu-12377.1.9/EXTERNAL_HEADERS/mach-o/loader.h
  const end = 32 + bytes.readUInt32LE(20), count = bytes.readUInt32LE(16);
  assert(end <= bytes.length && count > 0 && count <= (end - 32) / 8, 'invalid load command table');
  let offset = 32, signature, linkedit;
  const segments = [];
  function integer64(at) {
    const value = bytes.readBigUInt64LE(at);
    assert(value <= BigInt(Number.MAX_SAFE_INTEGER), 'unsafe 64-bit file range');
    return Number(value);
  }
  for (let index = 0; index < count; index++) {
    assert(offset + 8 <= end, 'truncated load command');
    const command = bytes.readUInt32LE(offset), size = bytes.readUInt32LE(offset + 4);
    assert(size >= 8 && size % 8 === 0 && size <= end - offset, 'invalid load command size');
    if (command === 29) {
      assert(!signature && size === 16, 'duplicate or malformed signature command');
      signature = { commandOffset: offset, offset: bytes.readUInt32LE(offset + 8), size: bytes.readUInt32LE(offset + 12) };
    }
    if (command === 25) {
      assert(size >= 72 && size === 72 + 80 * bytes.readUInt32LE(offset + 64), 'invalid segment sections');
      const segment = { commandOffset: offset, offset: integer64(offset + 40), size: integer64(offset + 48) };
      assert(segment.offset <= bytes.length && segment.size <= bytes.length - segment.offset, 'segment beyond EOF');
      if (bytes.subarray(offset + 8, offset + 24).equals(linkeditName)) {
        assert(!linkedit && size === 72, 'duplicate or section-bearing LINKEDIT');
        linkedit = segment;
      } else segments.push(segment);
    }
    offset += size;
  }
  assert.equal(offset, end, 'load command count/size mismatch');
  assert(signature && linkedit, 'signature and LINKEDIT required');
  assert(signature.size > 0 && signature.offset > end &&
    signature.size === bytes.length - signature.offset, 'signature must be the nonempty trailing payload');
  assert(linkedit.offset >= end && linkedit.offset < signature.offset &&
    linkedit.size === bytes.length - linkedit.offset, 'LINKEDIT must contain the signature and reach EOF');
  for (const segment of segments) assert(segment.offset + segment.size <= signature.offset, 'segment overlaps signature');
  const prefix = Buffer.from(bytes.subarray(0, signature.offset));
  // Retained experiment policy, not general signature validation. No other bytes are omitted.
  prefix.fill(0, signature.commandOffset + 12, signature.commandOffset + 16);
  prefix.fill(0, linkedit.commandOffset + 48, linkedit.commandOffset + 56);
  return { prefix, identity: { sha256: hash(bytes), bytes: bytes.length, signature, linkedit, normalizedSHA256: hash(prefix) } };
}
export function compareBytes(compiled, deployed) {
  const a = subject(compiled), b = subject(deployed);
  assert.equal(a.identity.signature.offset, b.identity.signature.offset, 'signature offset changed');
  assert.equal(a.identity.signature.commandOffset, b.identity.signature.commandOffset, 'signature command moved');
  assert.equal(a.identity.linkedit.commandOffset, b.identity.linkedit.commandOffset, 'LINKEDIT command moved');
  assert(a.prefix.equals(b.prefix), 'executable prefix changed outside the two size fields');
  return { compiled: a.identity, deployed: b.identity, matchingPrefixBytes: a.prefix.length };
}
