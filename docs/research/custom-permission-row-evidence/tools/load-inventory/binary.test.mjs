import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCommands } from './binary.mjs';

import { command, executable } from './fixtures.mjs';
test('records strong, weak, reexport, lazy and upward loads in original order', () => {
  const codes = [0xc, 0x80000018, 0x8000001f, 0x20, 0x80000023];
  const bytes = executable(codes.map((c, i) => command(c, '/library-' + i)));
  const copy = Buffer.from(bytes), r = loadCommands(bytes);
  assert.deepEqual(r.dependencies.map(d => d.code), codes);
  assert.deepEqual(r.dependencies.map(d => d.name), codes.map((_, i) => '/library-' + i));
  assert.equal(r.commands.length, 5); assert.deepEqual(bytes, copy);
  assert(r.dependencies.every(d => d.resolution === 'not-resolved'));
});
test('keeps loader, run paths, environment, identity and opaque commands distinct', () => {
  const opaque = Buffer.alloc(8); opaque.writeUInt32LE(0x1234); opaque.writeUInt32LE(8, 4);
  const r = loadCommands(executable([
    command(0xe, '/usr/lib/dyld', 12), command(0x8000001c, '@executable_path/../Frameworks', 12),
    command(0x27, 'DYLD_VERSIONED_FRAMEWORK_PATH=/example', 12), command(0xd, '/self'), opaque,
  ]));
  assert.deepEqual(r.commands.map(c => c.kind), ['loader', 'rpath', 'environment', 'identity', 'opaque']);
  assert.equal(r.dependencies.length, 1); assert.equal(r.dependencies[0].name, '/usr/lib/dyld');
  assert.equal(r.commands[4].sha256.length, 64);
});
for (const [name, mutate] of [
  ['short header', b => b.subarray(0, 20)],
  ['fat or non-Mach-O input', b => { b.writeUInt32LE(0xcafebabe); return b; }],
  ['wrong CPU', b => { b.writeUInt32LE(7, 4); return b; }],
  ['unsupported file type', b => { b.writeUInt32LE(1, 12); return b; }],
  ['truncated table', b => b.subarray(0, b.length - 1)],
  ['command count mismatch', b => { b.writeUInt32LE(2, 16); return b; }],
  ['unaligned command', b => { b.writeUInt32LE(31, 36); return b; }],
  ['zero command size', b => { b.writeUInt32LE(0, 36); return b; }],
  ['string overlaps fields', b => { b.writeUInt32LE(8, 40); return b; }],
  ['string outside command', b => { b.writeUInt32LE(4000, 40); return b; }],
  ['unterminated string', b => { b.fill(65, 56); return b; }],
  ['empty dependency', b => { b[56] = 0; return b; }],
  ['invalid UTF-8', b => { b[56] = 0xff; return b; }],
]) test('refuses ' + name, () => assert.throws(() => loadCommands(mutate(executable([command(0xc, '/lib')])))));
test('preserves duplicate load declarations and packed library versions', () => {
  const c = command(0xc, '@rpath/x.dylib'); c.writeUInt32LE(42, 12);
  c.writeUInt32LE(0x10203, 16); c.writeUInt32LE(0x10000, 20);
  const r = loadCommands(executable([c, c]));
  assert.equal(r.dependencies.length, 2);
  assert.deepEqual(r.dependencies.map(d => d.index), [0, 1]);
  assert.equal(r.dependencies[0].currentVersion, 0x10203);
  assert.equal(r.dependencies[0].compatibilityVersion, 0x10000);
  assert.equal(r.dependencies[0].timestamp, 42);
});
