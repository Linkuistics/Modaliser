import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, symlinkSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

import { createFreeze, verifyFreeze } from './freeze.mjs';
const digest = p => createHash('sha256').update(readFileSync(p)).digest('hex');
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'freeze-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const input = join(root, 'input'), output = join(root, 'freeze'), plan = join(root, 'plan.json');
  mkdirSync(input); writeFileSync(join(input, 'subject'), 'original');
  const value = { version: 1, roots: [input], exclusions: [join(input, 'outputs')] };
  const save = () => writeFileSync(plan, JSON.stringify(value));
  save();
  const freeze = () => createFreeze(plan, output);
  const verify = receipt => verifyFreeze(receipt.path, receipt.sha256, Date.now() + 2, receipt.publishedAtMs);
  return { root, input, output, plan, value, save, freeze, verify };
}
test('freeze writer and verifier are executable', () => {
  assert.equal(typeof createFreeze, 'function'); assert.equal(typeof verifyFreeze, 'function');
});
test('real inputs verify before and after excluded output creation', t => {
  const f = fixture(t), receipt = f.freeze();
  assert.equal(f.verify(receipt).consistent, true);
  assert.equal(f.verify(receipt).nativeAdmission, false);
  assert.throws(f.freeze, /exist/i);
  mkdirSync(join(f.input, 'outputs')); writeFileSync(join(f.input, 'outputs', 'result'), 'new');
  assert.equal(f.verify(receipt).consistent, true);
  assert.equal(digest(receipt.path), receipt.sha256);
});
for (const [name, mutate] of [
  ['changed', f => writeFileSync(join(f.input, 'subject'), 'other')],
  ['missing', f => rmSync(join(f.input, 'subject'))],
  ['added', f => writeFileSync(join(f.input, 'late'), 'new')],
  ['empty directory added', f => mkdirSync(join(f.input, 'late'))],
  ['mode changed', f => chmodSync(join(f.input, 'subject'), 0o700)],
  ['symlink substituted', f => { rmSync(join(f.input, 'subject')); symlinkSync(f.plan, join(f.input, 'subject')); }],
  ['plan changed', f => { f.value.exclusions.push(join(f.input, 'subject')); f.save(); }],
]) test('refuses ' + name + ' input after freeze', t => {
  const f = fixture(t), receipt = f.freeze(); mutate(f);
  assert.throws(() => f.verify(receipt), /changed|inventory|symlink|ENOENT/);
});
test('refuses receipt without trusted digest or before startup completion', t => {
  const f = fixture(t), receipt = f.freeze();
  assert.throws(() => verifyFreeze(receipt.path, '0'.repeat(64), Date.now(), receipt.publishedAtMs), /receipt digest/);
  assert.throws(() => verifyFreeze(receipt.path, receipt.sha256, 0, receipt.publishedAtMs), /late freeze/);
  assert.throws(() => verifyFreeze(receipt.path, receipt.sha256, NaN, receipt.publishedAtMs), /startup/);
});
test('completion anchor is published after receipt exists and must precede startup', t => {
  const f = fixture(t), receipt = f.freeze();
  assert(Number.isSafeInteger(receipt.publishedAtMs), 'post-publication timestamp missing');
  assert.throws(() => verifyFreeze(receipt.path, receipt.sha256, receipt.publishedAtMs, receipt.publishedAtMs), /late freeze/);
  assert.throws(() => verifyFreeze(receipt.path, receipt.sha256, Date.now() + 2), /publication/);
});
test('refuses changed manifest and missing external completion', t => {
  const f = fixture(t), receipt = f.freeze();
  writeFileSync(join(f.output, 'before.json'), '{}');
  assert.throws(() => f.verify(receipt), /manifest/);
  rmSync(receipt.path);
  assert.throws(() => f.verify(receipt), /ENOENT/);
});
for (const [name, change] of [
  ['self-referential output', f => { f.output = join(f.input, 'freeze'); }],
  ['overlapping roots', f => { f.value.roots.push(join(f.input, 'subject')); f.save(); }],
  ['root exclusion', f => { f.value.exclusions = [f.input]; f.save(); }],
  ['existing excluded input', f => { f.value.exclusions = [join(f.input, 'subject')]; f.save(); }],
  ['symlink input', f => symlinkSync(f.plan, join(f.input, 'link'))],
  ['dangling symlink exclusion', f => symlinkSync(join(f.root, 'missing'), join(f.input, 'outputs'))],
]) test('refuses ' + name + ' when creating freeze', t => {
  const f = fixture(t); change(f);
  assert.throws(() => createFreeze(f.plan, f.output), /external|overlap|exclusion|symlink/);
});
