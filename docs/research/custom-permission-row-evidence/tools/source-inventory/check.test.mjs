import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { createSourceFreeze, verifySourceFreeze } from './check.mjs';
const hash = b => createHash('sha256').update(b).digest('hex');
const json = (p, v) => writeFileSync(p, JSON.stringify(v));
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'source-controls-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = join(root, 'repo'); mkdirSync(join(repo, 'Sources/Modaliser'), { recursive: true });
  mkdirSync(join(repo, '.build/checkouts'), { recursive: true });
  const before = {};
  for (const [p, b] of Object.entries({ 'Sources/Modaliser/Main.swift': 'original', 'Package.swift': 'package',
    'Package.resolved': 'resolved', '.build/workspace-state.json': 'workspace' })) {
    writeFileSync(join(repo, p), b); before[p] = hash(b);
  }
  const replacement = join(root, 'Replacement.swift'); writeFileSync(replacement, 'changed');
  const receipt = join(root, 'build.json');
  json(receipt, { status: 0, before, during: { ...before, 'Sources/Modaliser/Main.swift': hash('changed') } });
  const spec = join(root, 'spec.json');
  const value = { version: 1, repo, builds: [{ name: 'rejected', receipt,
    replacements: { 'Sources/Modaliser/Main.swift': replacement } }] };
  json(spec, value);
  return { root, repo, replacement, receipt, spec, value, output: join(root, 'out') };
}
const consume = anchor => verifySourceFreeze(anchor, anchor.publishedAtMs + 1);
test('changed replacement refuses before copying', t => {
  const f = fixture(t); writeFileSync(f.replacement, 'wrong');
  assert.throws(() => createSourceFreeze(f.spec, f.output), /source identity/);
});
test('exact reconstructed source is consumed without modifying original', t => {
  const f = fixture(t), anchor = createSourceFreeze(f.spec, f.output), result = consume(anchor);
  assert.equal(result.consistent, true); assert.equal(result.completeEnvironment, false);
  assert.equal(result.nativeAdmission, false); assert.equal(result.builds.rejected.entries, 4);
  assert.equal(readFileSync(join(f.repo, 'Sources/Modaliser/Main.swift'), 'utf8'), 'original');
  assert.equal(readFileSync(join(f.output, 'copies/rejected/Sources/Modaliser/Main.swift'), 'utf8'), 'changed');
});
for (const [name, mutate] of [
  ['original changed', f => writeFileSync(join(f.repo, 'Package.swift'), 'changed')],
  ['replacement missing', f => rmSync(f.replacement)],
  ['additional source', f => writeFileSync(join(f.repo, 'Sources/new.swift'), 'new')],
  ['receipt changed', f => writeFileSync(f.receipt, '{}')],
  ['copy changed', f => writeFileSync(join(f.output, 'copies/rejected/Sources/Modaliser/Main.swift'), 'wrong')],
  ['extra copy', f => writeFileSync(join(f.output, 'copies/rejected/extra'), 'wrong')],
  ['extra output', f => writeFileSync(join(f.output, 'extra'), 'wrong')],
]) test(name + ' refuses on consumption', t => {
  const f = fixture(t), anchor = createSourceFreeze(f.spec, f.output); mutate(f);
  assert.throws(() => consume(anchor));
});
test('missing replacement mapping refuses', t => {
  const f = fixture(t); f.value.builds[0].replacements = {}; json(f.spec, f.value);
  assert.throws(() => createSourceFreeze(f.spec, f.output), /replacement coverage/);
});
test('late publication refuses', t => {
  const f = fixture(t), a = createSourceFreeze(f.spec, f.output);
  assert.throws(() => verifySourceFreeze(a, a.publishedAtMs), /late/);
});
test('changed external digest refuses', t => {
  const f = fixture(t), a = createSourceFreeze(f.spec, f.output);
  assert.throws(() => consume({ ...a, sha256: '0'.repeat(64) }), /digest/);
});
test('path traversal in receipt refuses', t => {
  const f = fixture(t), r = JSON.parse(readFileSync(f.receipt));
  r.during['../escape'] = hash('changed'); json(f.receipt, r);
  f.value.builds[0].replacements['../escape'] = f.replacement; json(f.spec, f.value);
  assert.throws(() => createSourceFreeze(f.spec, f.output), /relative source/);
});
test('exact engine insertion is checked against during digest', t => {
  const f = fixture(t), r = JSON.parse(readFileSync(f.receipt));
  r.during['Sources/Modaliser/Main.swift'] = hash('prefix\noriginal'); json(f.receipt, r);
  f.value.builds[0].replacements = {};
  f.value.builds[0].engine = { path: 'Sources/Modaliser/Main.swift', marker: 'original', insertion: 'prefix\n' };
  json(f.spec, f.value); const a = createSourceFreeze(f.spec, f.output); consume(a);
  assert.equal(readFileSync(join(f.output, 'copies/rejected/Sources/Modaliser/Main.swift'), 'utf8'), 'prefix\noriginal');
});
test('duplicate engine marker refuses', t => {
  const f = fixture(t), r = JSON.parse(readFileSync(f.receipt));
  writeFileSync(join(f.repo, 'Sources/Modaliser/Main.swift'), 'originaloriginal');
  r.before['Sources/Modaliser/Main.swift'] = hash('originaloriginal'); json(f.receipt, r);
  f.value.builds[0].replacements = {};
  f.value.builds[0].engine = { path: 'Sources/Modaliser/Main.swift', marker: 'original', insertion: 'prefix\n' };
  json(f.spec, f.value); assert.throws(() => createSourceFreeze(f.spec, f.output), /engine marker/);
});

test('self-consistent inner freeze cannot omit a required source alias', async t => {
  const { createLinkFreeze } = await import('../link-freeze/link-freeze.mjs');
  const { renameSync, symlinkSync, realpathSync } = await import('node:fs');
  const f = fixture(t), target = join(f.root, 'target.swift');
  renameSync(f.replacement, target); symlinkSync(target, f.replacement);
  const a = createSourceFreeze(f.spec, f.output), completed = JSON.parse(readFileSync(a.path));
  const plan = join(f.output, 'plan.json'), p = JSON.parse(readFileSync(plan));
  p.roots = p.roots.map(x => x === f.replacement ? realpathSync.native(x) : x);
  rmSync(join(f.output, 'freeze'), { recursive: true }); json(plan, p);
  completed.freeze = createLinkFreeze(plan, join(f.output, 'freeze')); json(a.path, completed);
  const altered = { path: a.path, sha256: hash(readFileSync(a.path)), publishedAtMs: Date.now() + 1 };
  assert.throws(() => consume(altered), /unenumerated source/);
});
test('self-consistent freeze cannot omit implementation roots', async t => {
  const { createLinkFreeze } = await import('../link-freeze/link-freeze.mjs');
  const f = fixture(t), a = createSourceFreeze(f.spec, f.output), completed = JSON.parse(readFileSync(a.path));
  const plan = join(f.output, 'plan.json'), p = JSON.parse(readFileSync(plan));
  p.roots = p.roots.filter(x => !x.endsWith('/source-inventory'));
  rmSync(join(f.output, 'freeze'), { recursive: true }); json(plan, p);
  completed.freeze = createLinkFreeze(plan, join(f.output, 'freeze')); json(a.path, completed);
  assert.throws(() => consume({ path: a.path, sha256: hash(readFileSync(a.path)), publishedAtMs: Date.now() + 1 }), /unenumerated/);
});

test('provenance-only byte changes refuse', t => {
  const f = fixture(t), provenance = join(f.root, 'mapping.json'); json(provenance, { source: f.replacement });
  f.value.provenance = [provenance]; json(f.spec, f.value);
  const a = createSourceFreeze(f.spec, f.output); writeFileSync(provenance, readFileSync(provenance, 'utf8') + '\n');
  assert.throws(() => consume(a));
});
test('historically skipped source links bind their targets', async t => {
  const { symlinkSync } = await import('node:fs');
  const f = fixture(t), target = join(f.root, 'external.swift'), link = join(f.repo, 'Sources/linked.swift');
  writeFileSync(target, 'linked'); symlinkSync(target, link);
  const a = createSourceFreeze(f.spec, f.output); assert.equal(consume(a).consistent, true);
  writeFileSync(target, 'changed'); assert.throws(() => consume(a));
});
