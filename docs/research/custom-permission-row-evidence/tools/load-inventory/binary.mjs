import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

// Mach-O layouts and load kinds: https://github.com/apple-oss-distributions/xnu/blob/xnu-12377.1.9/EXTERNAL_HEADERS/mach-o/loader.h
const libraries = new Map([[0xc, 'strong'], [0x80000018, 'weak'],
  [0x8000001f, 'reexport'], [0x20, 'lazy'], [0x80000023, 'upward'], [0xd, 'identity']]);
const strings = new Map([[0xe, 'loader'], [0xf, 'loader-identity'],
  [0x8000001c, 'rpath'], [0x27, 'environment']]);
export function loadCommands(bytes) {
  assert(Buffer.isBuffer(bytes) && bytes.length >= 32, 'complete Mach-O header required');
  assert.equal(bytes.readUInt32LE(0), 0xfeedfacf, 'thin little-endian 64-bit Mach-O required');
  assert.equal(bytes.readUInt32LE(4), 0x0100000c, 'arm64 required');
  const filetype = bytes.readUInt32LE(12);
  assert([2, 6, 7, 8].includes(filetype), 'executable, dylib, loader or bundle required');
  const count = bytes.readUInt32LE(16), end = 32 + bytes.readUInt32LE(20);
  assert(end <= bytes.length && count > 0 && count <= (end - 32) / 8, 'invalid load command table');
  const commands = [], dependencies = [];
  let offset = 32;
  for (let index = 0; index < count; index++) {
    assert(offset + 8 <= end, 'truncated command header');
    const code = bytes.readUInt32LE(offset), size = bytes.readUInt32LE(offset + 4);
    assert(size >= 8 && size % 8 === 0 && size <= end - offset, 'invalid load command size');
    const raw = bytes.subarray(offset, offset + size);
    const kind = libraries.get(code) ?? strings.get(code) ?? 'opaque';
    const row = { index, offset, code, size, kind,
      sha256: createHash('sha256').update(raw).digest('hex') };
    if (libraries.has(code) || strings.has(code)) {
      const minimum = libraries.has(code) ? 24 : 12;
      assert(size >= minimum, 'truncated string command');
      const start = raw.readUInt32LE(8);
      assert(start >= minimum && start < size, 'invalid command string offset');
      const stop = raw.indexOf(0, start);
      assert(stop > start, 'empty or unterminated command string');
      row.name = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(raw.subarray(start, stop));
      row.nameHex = raw.subarray(start, stop).toString('hex');
      if (libraries.has(code)) {
        row.timestamp = raw.readUInt32LE(12); row.currentVersion = raw.readUInt32LE(16);
        row.compatibilityVersion = raw.readUInt32LE(20);
      }
      if (kind === 'loader' || (libraries.has(code) && kind !== 'identity')) {
        row.resolution = 'not-resolved'; dependencies.push(row);
      }
    }
    commands.push(row); offset += size;
  }
  assert.equal(offset, end, 'load command count/size mismatch');
  return { filetype, cpuSubtype: bytes.readUInt32LE(8), flags: bytes.readUInt32LE(24), commands, dependencies };
}
