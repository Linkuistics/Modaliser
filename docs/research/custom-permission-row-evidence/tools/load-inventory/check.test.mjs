import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, lstatSync, symlinkSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { executable, command } from './fixtures.mjs';
import { createLoadFreeze, verifyLoadFreeze } from './check.mjs';
import { createLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const write = (p, v) => writeFileSync(p, JSON.stringify(v));
const parse = p => JSON.parse(readFileSync(p));
async function after(time) { while (Date.now() <= time) await setTimeout(1); return Date.now(); }
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'load-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const binary = join(root, 'binary'), provenance = join(root, 'build.json'), path = join(root, 'spec.json');
  const bytes = executable([command(0xc, '/usr/lib/libSystem.B.dylib')]);
  writeFileSync(binary, bytes); write(provenance, { original: true });
  const spec = { version: 1, binaries: [{ name: 'fixture', path: binary, sha256: hash(bytes) }], provenance: [provenance] };
  write(path, spec); return { root, binary, provenance, path, spec };
}
async function frozen(t) {
  const f = fixture(t), anchor = createLoadFreeze(f.path, join(f.root, 'frozen'));
  const start = await after(anchor.publishedAtMs);
  return { ...f, anchor, start, consume: () => verifyLoadFreeze(anchor, start) };
}
test('actual consuming interface retains unresolved loads and closed admission', async t => {
  const f = await frozen(t), r = f.consume();
  assert.equal(r.consistent, true); assert.equal(r.nativeAdmission, false);
  assert.equal(r.completeEnvironment, false); assert.equal(r.signatureTrustVerified, false);
  assert.equal(r.binaries.fixture.dependencies[0].name, '/usr/lib/libSystem.B.dylib');
  assert.equal(r.binaries.fixture.dependencies[0].resolution, 'not-resolved');
});
for (const field of ['binary', 'provenance', 'path']) {
  test('missing ' + field + ' refuses through consumer', async t => {
    const f = await frozen(t); rmSync(f[field]); assert.throws(f.consume, /missing input/);
  });
  test('changed ' + field + ' refuses through consumer', async t => {
    const f = await frozen(t); writeFileSync(f[field], 'changed'); assert.throws(f.consume, /topology changed/);
  });
}
test('wrong raw binary digest refuses creation', t => {
  const f = fixture(t); f.spec.binaries[0].sha256 = hash('different'); write(f.path, f.spec);
  assert.throws(() => createLoadFreeze(f.path, join(f.root, 'frozen')), /raw identity/);
});
test('late freeze refuses the original interval', async t => {
  const f = await frozen(t); assert.throws(() => verifyLoadFreeze(f.anchor, f.anchor.publishedAtMs), /late freeze/);
});
test('new binary declaration after publication refuses', async t => {
  const f = await frozen(t); f.spec.binaries.push({ ...f.spec.binaries[0], name: 'late' }); write(f.path, f.spec);
  assert.throws(f.consume, /topology changed/);
});
test('modified load command refuses', async t => {
  const f = await frozen(t), bytes = readFileSync(f.binary); bytes[60] ^= 1; writeFileSync(f.binary, bytes);
  assert.throws(f.consume, /topology changed/);
});
for (const [name, change] of [
  ['empty binaries', s => { s.binaries = []; }],
  ['duplicate names', s => { s.binaries.push(s.binaries[0]); }],
  ['unknown spec field', s => { s.exclusions = ['/somewhere']; }],
  ['relative provenance', s => { s.provenance = ['build.json']; }],
]) test('refuses ' + name, t => {
  const f = fixture(t); change(f.spec); write(f.path, f.spec);
  assert.throws(() => createLoadFreeze(f.path, join(f.root, 'frozen')));
});
test('completed output is exclusive', async t => {
  const f = await frozen(t), before = readFileSync(f.anchor.path);
  assert.throws(() => createLoadFreeze(f.path, join(f.root, 'frozen')), /EEXIST/);
  assert.deepEqual(readFileSync(f.anchor.path), before);
});
test('changed external receipt refuses', async t => {
  const f = await frozen(t); write(f.anchor.path, {}); assert.throws(f.consume, /receipt changed/);
});
test('extra receipt member refuses', async t => {
  const f = await frozen(t); write(join(f.root, 'frozen/extra.json'), {}); assert.throws(f.consume, /receipt inventory/);
});
for (const omit of ['binary', 'provenance', 'spec', 'implementation', 'alias']) {
  test('self-consistent smaller freeze cannot omit ' + omit, async t => {
    const f = fixture(t), alias = join(f.root, 'alias'); symlinkSync(f.binary, alias);
    f.spec.binaries[0].path = alias; write(f.path, f.spec);
    const anchor = createLoadFreeze(f.path, join(f.root, 'frozen'));
    const output = join(f.root, 'incomplete'); mkdirSync(output);
    const receipt = parse(anchor.path), plan = parse(join(f.root, 'frozen/plan.json'));
    if (omit === 'alias') plan.roots = plan.roots.map(p => p === alias ? realpathSync.native(alias) : p);
    else plan.roots = plan.roots.filter(p => omit === 'binary' ? p !== alias :
      omit === 'spec' ? p !== f.path : omit === 'provenance' ? p !== f.provenance : Object.hasOwn(receipt.subjects.files, p));
    write(join(output, 'plan.json'), plan);
    receipt.freeze = createLinkFreeze(join(output, 'plan.json'), join(output, 'freeze'));
    const path = join(output, 'completed.json'); write(path, receipt);
    const publishedAtMs = Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs));
    const start = await after(publishedAtMs);
    assert.throws(() => verifyLoadFreeze({ path, sha256: hash(readFileSync(path)), publishedAtMs }, start), /unenumerated/);
  });
}
test('same-byte alias target replacement refuses', async t => {
  const f = fixture(t), alias = join(f.root, 'alias'), other = join(f.root, 'other');
  symlinkSync(f.binary, alias); f.spec.binaries[0].path = alias; write(f.path, f.spec);
  const anchor = createLoadFreeze(f.path, join(f.root, 'frozen')), start = await after(anchor.publishedAtMs);
  writeFileSync(other, readFileSync(f.binary)); rmSync(alias); symlinkSync(other, alias);
  assert.throws(() => verifyLoadFreeze(anchor, start), /topology changed/);
});
test('FIFO input refuses before attempting a blocking read', t => {
  const f = fixture(t), fifo = join(f.root, 'fifo');
  const made = spawnSync('/usr/bin/mkfifo', [fifo]); assert.equal(made.status, 0);
  f.spec.binaries[0].path = fifo; write(f.path, f.spec);
  const child = spawnSync(process.execPath, [fileURLToPath(new URL('./check.mjs', import.meta.url)),
    'create', f.path, join(f.root, 'frozen')], { encoding: 'utf8', timeout: 1000 });
  assert.equal(child.error, undefined); assert.equal(child.status, 1);
  assert.match(JSON.parse(child.stderr).reason, /regular file required/);
});
