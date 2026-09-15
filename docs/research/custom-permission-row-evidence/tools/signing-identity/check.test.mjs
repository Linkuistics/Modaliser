import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, lstatSync, symlinkSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import { executable } from './fixtures.mjs';
import { createSigningFreeze, verifySigningFreeze } from './check.mjs';
import { createLinkFreeze } from '../link-freeze/link-freeze.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const write = (path, data) => writeFileSync(path, JSON.stringify(data));
const parse = path => JSON.parse(readFileSync(path));
async function after(time) { while (Date.now() <= time) await setTimeout(1); return Date.now(); }
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'signing-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const compiled = join(root, 'compiled'), deployed = join(root, 'deployed');
  writeFileSync(compiled, executable()); writeFileSync(deployed, executable(24));
  const path = join(root, 'spec.json');
  const spec = { version: 1, pairs: [{ name: 'fixture', compiled: { path: compiled, sha256: hash(executable()) },
    deployed: { path: deployed, sha256: hash(executable(24)) } }] };
  write(path, spec);
  return { root, path, spec, compiled, deployed };
}
async function frozen(t) {
  const f = fixture(t), anchor = createSigningFreeze(f.path, join(f.root, 'frozen'));
  const start = await after(anchor.publishedAtMs);
  return { ...f, anchor, start, consume: () => verifySigningFreeze(anchor.path, anchor.sha256, start, anchor.publishedAtMs) };
}
test('frozen binary pair consumes with native admission and signature trust closed', async t => {
  const f = await frozen(t), result = f.consume();
  assert.equal(result.consistent, true); assert.equal(result.pairs.fixture.matchingPrefixBytes, 256);
  assert.equal(result.completeEnvironment, false); assert.equal(result.nativeAdmission, false);
  assert.equal(result.signatureTrustVerified, false);
});
for (const field of ['compiled', 'deployed']) {
  test('missing ' + field + ' refuses through the consumer', async t => {
    const f = await frozen(t); rmSync(f[field]); assert.throws(f.consume, /missing input/);
  });
  test('changed ' + field + ' refuses through the consumer', async t => {
    const f = await frozen(t); writeFileSync(f[field], executable(32)); assert.throws(f.consume, /topology changed/);
  });
}
test('even a permitted signature tail change after freeze refuses', async t => {
  const f = await frozen(t), bytes = readFileSync(f.deployed); bytes[260] ^= 1;
  writeFileSync(f.deployed, bytes); assert.throws(f.consume, /topology changed/);
});
test('wrong claimed raw identity refuses before comparison', t => {
  const f = fixture(t); f.spec.pairs[0].compiled.sha256 = hash('other'); write(f.path, f.spec);
  assert.throws(() => createSigningFreeze(f.path, join(f.root, 'frozen')), /raw identity/);
});
test('prefix drift refuses even with the changed raw hash declared', t => {
  const f = fixture(t), bytes = readFileSync(f.deployed); bytes[210] ^= 1; writeFileSync(f.deployed, bytes);
  f.spec.pairs[0].deployed.sha256 = hash(bytes); write(f.path, f.spec);
  assert.throws(() => createSigningFreeze(f.path, join(f.root, 'frozen')), /prefix changed/);
});
test('empty comparison list refuses', t => {
  const f = fixture(t); f.spec.pairs = []; write(f.path, f.spec);
  assert.throws(() => createSigningFreeze(f.path, join(f.root, 'frozen')), /pairs required/);
});
test('duplicate pair names refuse', t => {
  const f = fixture(t); f.spec.pairs.push(f.spec.pairs[0]); write(f.path, f.spec);
  assert.throws(() => createSigningFreeze(f.path, join(f.root, 'frozen')), /duplicate pair/);
});
test('late freeze refuses using the original startup time', async t => {
  const f = await frozen(t);
  assert.throws(() => verifySigningFreeze(f.anchor.path, f.anchor.sha256, f.anchor.publishedAtMs, f.anchor.publishedAtMs), /late freeze/);
});
test('new semantic pair after publication refuses', async t => {
  const f = await frozen(t); f.spec.pairs.push({ ...f.spec.pairs[0], name: 'late' }); write(f.path, f.spec);
  assert.throws(f.consume, /topology changed/);
});
test('receipt storage within a tool/input directory refuses', t => {
  const f = fixture(t);
  // The wrapper must not publish a completion receipt which encloses its own input.
  assert.throws(() => createSigningFreeze(f.path, f.root), /EEXIST/);
});
test('published receipt cannot be overwritten', async t => {
  const f = await frozen(t), before = readFileSync(f.anchor.path);
  assert.throws(() => createSigningFreeze(f.path, join(f.root, 'frozen')), /EEXIST/);
  assert.deepEqual(readFileSync(f.anchor.path), before);
});
test('changed completed receipt refuses its external anchor', async t => {
  const f = await frozen(t); writeFileSync(f.anchor.path, '{}'); assert.throws(f.consume, /receipt changed/);
});
test('unexpected receipt file refuses', async t => {
  const f = await frozen(t); writeFileSync(join(f.root, 'frozen/extra'), 'extra');
  assert.throws(f.consume, /receipt inventory/);
});
test('link target substitution refuses', async t => {
  const f = fixture(t), alias = join(f.root, 'alias'); symlinkSync(f.deployed, alias);
  f.spec.pairs[0].deployed.path = alias; write(f.path, f.spec);
  const anchor = createSigningFreeze(f.path, join(f.root, 'frozen')), start = await after(anchor.publishedAtMs);
  const other = join(f.root, 'other'); writeFileSync(other, readFileSync(f.deployed));
  rmSync(alias); symlinkSync(other, alias);
  assert.throws(() => verifySigningFreeze(anchor.path, anchor.sha256, start, anchor.publishedAtMs), /topology changed/);
});
for (const omit of ['binary', 'spec', 'implementation']) {
  test('self-consistent smaller freeze cannot omit ' + omit, async t => {
    const f = await frozen(t), output = join(f.root, 'incomplete'); mkdirSync(output);
    const receipt = parse(f.anchor.path), plan = parse(join(f.root, 'frozen/plan.json'));
    const originalCount = plan.roots.length;
    plan.roots = plan.roots.filter(path => omit === 'binary' ? path !== f.deployed :
      omit === 'spec' ? path !== f.path : Object.hasOwn(receipt.subjects.files, path));
    assert(plan.roots.length < originalCount);
    write(join(output, 'plan.json'), plan);
    receipt.freeze = createLinkFreeze(join(output, 'plan.json'), join(output, 'freeze'));
    const path = join(output, 'completed.json'); write(path, receipt);
    const published = Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)), start = await after(published);
    assert.throws(() => verifySigningFreeze(path, hash(readFileSync(path)), start, published), /unenumerated/);
  });
}
test('resolved bytes alone cannot substitute the declared input alias', async t => {
  const f = fixture(t), alias = join(f.root, 'alias'); symlinkSync(f.deployed, alias);
  f.spec.pairs[0].deployed.path = alias; write(f.path, f.spec);
  const anchor = createSigningFreeze(f.path, join(f.root, 'frozen'));
  const output = join(f.root, 'target-only'); mkdirSync(output);
  const receipt = parse(anchor.path), plan = parse(join(f.root, 'frozen/plan.json'));
  plan.roots = plan.roots.map(path => path === alias ? realpathSync.native(alias) : path);
  write(join(output, 'plan.json'), plan);
  receipt.freeze = createLinkFreeze(join(output, 'plan.json'), join(output, 'freeze'));
  const path = join(output, 'completed.json'); write(path, receipt);
  const published = Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)), start = await after(published);
  assert.throws(() => verifySigningFreeze(path, hash(readFileSync(path)), start, published), /unenumerated/);
});
