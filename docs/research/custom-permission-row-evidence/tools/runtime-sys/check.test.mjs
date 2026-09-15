import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkTree, inventory } from './check.mjs';

test('checks all generated contents independently of a matching cached fingerprint', () => {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'sys-check-test-')));
  const bundle = join(root, 'bundle'), sys = join(root, 'sys');
  const contract = { fingerprint: 'root.scm:123.0', readme: 'generated README' };
  try {
    mkdirSync(bundle); mkdirSync(sys); mkdirSync(join(sys, 'scheme'));
    writeFileSync(join(bundle, 'root.scm'), '(display "original")');
    writeFileSync(join(sys, 'scheme/root.scm'), '(display "original")');
    writeFileSync(join(sys, '.bundle-fingerprint'), contract.fingerprint);
    writeFileSync(join(sys, 'README.md'), contract.readme);
    assert.equal(checkTree(bundle, sys, contract).consistent, true);
    writeFileSync(join(sys, 'scheme/root.scm'), '(display "changed")');
    assert.throws(() => checkTree(bundle, sys, contract), /runtime Scheme tree differs/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('retains a file literally named __proto__ in the inventory', () => {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'sys-names-test-')));
  try {
    writeFileSync(join(root, '__proto__'), 'must be inventoried');
    assert.equal(Object.hasOwn(inventory(root), '__proto__'), true);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('refuses links instead of reading an undeclared target', () => {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'sys-link-test-')));
  try {
    mkdirSync(join(root, 'bundle')); mkdirSync(join(root, 'sys'));
    writeFileSync(join(root, 'outside'), 'data');
    symlinkSync('../outside', join(root, 'bundle/root.scm'));
    assert.throws(() => checkTree(join(root, 'bundle'), join(root, 'sys'),
      { fingerprint: 'x', readme: 'x' }), /link or special file refused/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
