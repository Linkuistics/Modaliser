import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, symlinkSync, realpathSync, rmSync, unlinkSync, chmodSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { createLinkFreeze, verifyLinkFreeze } from './link-freeze.mjs';

const write = (p, v) => writeFileSync(p, JSON.stringify(v));
function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'link-freeze-test-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const input = join(root, 'Framework');
  mkdirSync(join(input, 'Versions', 'A'), { recursive: true });
  writeFileSync(join(input, 'Versions', 'A', 'library'), 'subject');
  symlinkSync('A', join(input, 'Versions', 'Current'));
  symlinkSync('Versions/Current/library', join(input, 'library'));
  const plan = join(root, 'plan.json');
  write(plan, { version: 1, roots: [input], exclusions: [] });
  return { root, input, plan, output: join(root, 'receipt'), target: join(input, 'Versions', 'A', 'library') };
}
const consume = anchor => verifyLinkFreeze(anchor.path, anchor.sha256, anchor.publishedAtMs + 1, anchor.publishedAtMs);

test('framework links and their targets pass the actual freeze consumer', t => {
  const f = fixture(t), anchor = createLinkFreeze(f.plan, f.output);
  const result = consume(anchor);
  assert.equal(result.consistent, true);
  assert.equal(result.nativeAdmission, false);
  const topology = JSON.parse(readFileSync(join(f.output, 'topology.json')));
  assert.equal(topology.entries[join(f.input, 'library')].target, 'Versions/Current/library');
  assert.equal(topology.entries[join(f.input, 'Versions', 'Current')].resolved, join(f.input, 'Versions', 'A'));
  assert.equal(topology.entries[f.target].kind, 'file');
});

test('changed resolved bytes refuse through the consumer', t => {
  const f = fixture(t), anchor = createLinkFreeze(f.plan, f.output);
  writeFileSync(f.target, 'changed');
  assert.throws(() => consume(anchor), /input inventory changed|topology changed/);
});

for (const [name, mutate, reason] of [
  ['missing target', f => unlinkSync(f.target), /missing input|ENOENT/],
  ['new unenumerated file', f => writeFileSync(join(f.input, 'new'), 'dependency'), /topology changed/],
  ['new empty directory', f => mkdirSync(join(f.input, 'empty')), /topology changed/],
  ['removed link', f => unlinkSync(join(f.input, 'library')), /topology changed/],
  ['retargeted link to identical bytes', f => { unlinkSync(join(f.input, 'library')); symlinkSync('Versions/A/library', join(f.input, 'library')); }, /topology changed/],
  ['link replaced by regular file', f => { unlinkSync(join(f.input, 'library')); writeFileSync(join(f.input, 'library'), 'subject'); }, /topology changed/],
  ['changed directory mode', f => chmodSync(join(f.input, 'Versions', 'A'), 0o700), /topology changed/],
  ['changed target mode', f => chmodSync(f.target, 0o700), /topology changed/],
  ['changed plan', f => write(f.plan, { version: 1, roots: [f.target], exclusions: [] }), /topology changed/],
  ['extra receipt entry', f => writeFileSync(join(f.output, 'extra'), ''), /unexpected receipt inventory/],
  ['changed topology receipt', f => writeFileSync(join(f.output, 'topology.json'), '{}'), /topology receipt changed/],
  ['changed inner receipt', f => writeFileSync(join(f.output, 'files', 'completed.json'), '{}'), /receipt digest changed/],
]) test(name + ' refuses through consumption', t => {
  const f = fixture(t), anchor = createLinkFreeze(f.plan, f.output);
  mutate(f);
  assert.throws(() => consume(anchor), reason);
});

test('external linked directory contents are included and cannot drift', t => {
  const f = fixture(t), external = join(f.root, 'dependency');
  mkdirSync(external); writeFileSync(join(external, 'asset'), 'outside');
  symlinkSync(external, join(f.input, 'assets'));
  const anchor = createLinkFreeze(f.plan, f.output);
  assert.equal(consume(anchor).consistent, true);
  writeFileSync(join(external, 'new'), 'added');
  assert.throws(() => consume(anchor), /topology changed/);
});

test('intermediate links with dot-dot use filesystem resolution order', t => {
  const f = fixture(t);
  mkdirSync(join(f.root, 'elsewhere', 'nested'), { recursive: true });
  writeFileSync(join(f.root, 'elsewhere', 'value'), 'true target');
  symlinkSync(join(f.root, 'elsewhere', 'nested'), join(f.input, 'hop'));
  symlinkSync('hop/../value', join(f.input, 'indirect'));
  const anchor = createLinkFreeze(f.plan, f.output);
  assert.equal(consume(anchor).consistent, true);
  const topology = JSON.parse(readFileSync(join(f.output, 'topology.json')));
  assert.equal(topology.entries[join(f.input, 'indirect')].resolved, join(f.root, 'elsewhere', 'value'));
  writeFileSync(join(f.root, 'elsewhere', 'value'), 'changed');
  assert.throws(() => consume(anchor), /topology changed/);
});

test('ancestor alias retargeting is detected even with identical trees', t => {
  const f = fixture(t), alias = join(f.root, 'alias');
  symlinkSync(f.input, alias);
  write(f.plan, { version: 1, roots: [join(alias, 'Versions', 'A')], exclusions: [] });
  const anchor = createLinkFreeze(f.plan, f.output);
  assert.equal(consume(anchor).consistent, true);
  const other = join(f.root, 'other');
  mkdirSync(join(other, 'Versions', 'A'), { recursive: true });
  writeFileSync(join(other, 'Versions', 'A', 'library'), 'subject');
  unlinkSync(alias); symlinkSync(other, alias);
  assert.throws(() => consume(anchor), /topology changed/);
});

for (const [name, setup, reason] of [
  ['dangling link', f => symlinkSync('missing', join(f.input, 'bad')), /ENOENT/],
  ['link cycle', f => { symlinkSync('b', join(f.input, 'a')); symlinkSync('a', join(f.input, 'b')); }, /ELOOP/],
  ['directory cycle', f => symlinkSync('.', join(f.input, 'cycle')), /directory link cycle/],
  ['output inside input', f => { f.output = join(f.input, 'receipt'); }, /receipt is inside resolved input/],
  ['output inside external link target', f => { const d = join(f.root, 'dependency'); mkdirSync(d); symlinkSync(d, join(f.input, 'dep')); f.output = join(d, 'receipt'); }, /receipt is inside resolved input/],
  ['occupied output', f => mkdirSync(f.output), /output already exists/],
  ['input directory as exclusion', f => write(f.plan, { version: 1, roots: [f.input], exclusions: [join(f.input, 'Versions')] }), /exclusion already contains input/],
  ['root excluded', f => write(f.plan, { version: 1, roots: [f.input], exclusions: [f.input] }), /strictly inside/],
  ['overlapping roots', f => write(f.plan, { version: 1, roots: [f.input, f.target], exclusions: [] }), /overlapping roots/],
]) test(name + ' refuses creation', t => {
  const f = fixture(t); setup(f);
  assert.throws(() => createLinkFreeze(f.plan, f.output), reason);
});

test('explicit output subtree allows new output but not an alias into it', t => {
  const f = fixture(t), excluded = join(f.input, 'generated');
  write(f.plan, { version: 1, roots: [f.input], exclusions: [excluded] });
  const anchor = createLinkFreeze(f.plan, f.output);
  mkdirSync(excluded); writeFileSync(join(excluded, 'result'), 'output');
  assert.equal(consume(anchor).consistent, true);
  symlinkSync(excluded, join(f.input, 'dependency'));
  assert.throws(() => consume(anchor), /link targets excluded output/);
});

test('pre-existing link to an excluded empty directory refuses creation', t => {
  const f = fixture(t), excluded = join(f.input, 'generated');
  mkdirSync(excluded); symlinkSync(excluded, join(f.input, 'dependency'));
  write(f.plan, { version: 1, roots: [f.input], exclusions: [excluded] });
  assert.throws(() => createLinkFreeze(f.plan, f.output), /link targets excluded output/);
});

test('publication and original-start evidence cannot be omitted or late', t => {
  const f = fixture(t), a = createLinkFreeze(f.plan, f.output);
  assert.throws(() => verifyLinkFreeze(a.path, a.sha256, a.publishedAtMs, a.publishedAtMs), /late freeze/);
  assert.throws(() => verifyLinkFreeze(a.path, a.sha256, undefined, a.publishedAtMs), /late freeze/);
  assert.throws(() => verifyLinkFreeze(a.path, a.sha256, a.publishedAtMs + 1, undefined), /late freeze/);
  assert.throws(() => verifyLinkFreeze(a.path, '0'.repeat(64), a.publishedAtMs + 1, a.publishedAtMs), /receipt digest changed/);
});

test('moved receipt cannot pass using the original anchor', t => {
  const f = fixture(t), a = createLinkFreeze(f.plan, f.output), moved = join(f.root, 'moved');
  renameSync(f.output, moved);
  assert.throws(() => verifyLinkFreeze(join(moved, 'completed.json'), a.sha256, a.publishedAtMs + 1, a.publishedAtMs), /receipt location changed/);
});

test('external intermediate directory mode is pinned without unrelated sibling contents', t => {
  const f = fixture(t), external = join(f.root, 'external'), alias = join(f.root, 'alias');
  mkdirSync(external); writeFileSync(join(external, 'used'), 'subject');
  writeFileSync(join(external, 'unrelated'), 'unrelated');
  symlinkSync(external, alias);
  symlinkSync('../alias/used', join(f.input, 'outside'));
  const anchor = createLinkFreeze(f.plan, f.output);
  writeFileSync(join(external, 'unrelated'), 'not part of the declared file');
  assert.equal(consume(anchor).consistent, true);
  chmodSync(external, 0o700);
  assert.throws(() => consume(anchor), /topology changed/);
});

test('unsupported socket input refuses without treating it as file bytes', async t => {
  const f = fixture(t), server = createServer();
  // Use a short socket path; the macOS Unix-socket path limit is below tmpdir length.
  const socketDir = realpathSync(mkdtempSync('/tmp/link-socket-'));
  const socket = join(socketDir, 's');
  await new Promise((accept, reject) => { server.once('error', reject); server.listen(socket, accept); });
  try {
    symlinkSync(socket, join(f.input, 'socket'));
    assert.throws(() => createLinkFreeze(f.plan, f.output), /unsupported input/);
  } finally {
    await new Promise(accept => server.close(accept));
    rmSync(socketDir, { recursive: true, force: true });
  }
});
