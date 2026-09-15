import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, realpathSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyPrepared, preparationPath, outputInventory, designatedRequirementFrom } from './prepare.mjs';

test('native implicit ad hoc requirement remains an explicit identity', () => {
  const line = '# designated => cdhash H"5201f0dd505d6b439dc56b59de6083b78fc60645"';
  assert.equal(designatedRequirementFrom(line + '\n'), line);
  assert.throws(() => designatedRequirementFrom(''), /designated requirement/);
});

test('control output inventory excludes only its own result manifest', () => {
  const root = mkdtempSync(join(tmpdir(), 'prepared-membership-'));
  try {
    writeFileSync(join(root, 'result.json'), '{}');
    writeFileSync(join(root, 'completed.json'), 'unexpected');
    assert.deepEqual(Object.keys(outputInventory(root, 'result.json')), ['completed.json']);
  } finally { rmSync(root, { recursive: true }); }
});

test('preparation canonicalizes a scratch output before writing', () => {
  assert.equal(preparationPath(join(tmpdir(), 'k242-new')), join(realpathSync.native(tmpdir()), 'k242-new'));
});

test('preparation refuses an installed-app directory and its alias before writing', () => {
  assert.throws(() => preparationPath('/Applications/k242-never-create'), /scratch directory/);
  const scratch = mkdtempSync(join(tmpdir(), 'prepared-alias-'));
  try {
    symlinkSync('/Applications', join(scratch, 'apps'));
    assert.throws(() => preparationPath(join(scratch, 'apps/k242-never-create')), /scratch directory/);
  } finally { rmSync(scratch, { recursive: true }); }
});

test('missing completion refuses before any native command', () => {
  const root = mkdtempSync(join(tmpdir(), 'prepared-missing-'));
  try { assert.throws(() => verifyPrepared({ path: join(root, 'completed.json'), sha256: '0'.repeat(64), publishedAtMs: 1 }, 2), /ENOENT/); }
  finally { rmSync(root, { recursive: true }); }
});

test('replacement completion refuses at external digest', () => {
  const root = mkdtempSync(join(tmpdir(), 'prepared-replaced-'));
  try {
    writeFileSync(join(root, 'completed.json'), '{}');
    assert.throws(() => verifyPrepared({ path: join(root, 'completed.json'), sha256: '0'.repeat(64), publishedAtMs: 1 }, 2), /receipt changed/);
  } finally { rmSync(root, { recursive: true }); }
});
