import assert from 'node:assert/strict';
import { readFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';

export const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');

// No implicit host link resolution, including links in a caller's root path.
export function canonicalDirectory(path) {
  path = resolve(path);
  let current = path;
  while (current !== dirname(current)) {
    assert(!lstatSync(current).isSymbolicLink(), 'link or special file refused: ' + current);
    current = dirname(current);
  }
  assert(lstatSync(path).isDirectory(), 'directory required: ' + path);
  assert.equal(realpathSync.native(path), path, 'canonical root required');
  return path;
}

export function inventory(root) {
  root = canonicalDirectory(root);
  const result = new Map(), pending = [''];
  while (pending.length) {
    const relative = pending.pop(), path = join(root, relative), st = lstatSync(path);
    assert(!st.isSymbolicLink() && (st.isDirectory() || st.isFile()), 'link or special file refused: ' + path);
    assert(result.size < 20000, 'runtime tree entry cap exceeded');
    if (st.isDirectory()) {
      result.set(relative, { kind: 'directory' });
      for (const child of readdirSync(path).sort().reverse()) pending.push(relative ? relative + '/' + child : child);
    } else {
      assert(st.size <= 64 * 1024 * 1024, 'runtime file size cap exceeded');
      result.set(relative, { kind: 'file', bytes: st.size, sha256: sha(path) });
    }
  }
  return Object.fromEntries(result);
}

export function checkTree(bundle, sys, contract) {
  assert.deepEqual(Object.keys(contract).sort(), ['fingerprint', 'readme']);
  assert(typeof contract.fingerprint === 'string' && contract.fingerprint.length > 0);
  assert(typeof contract.readme === 'string' && contract.readme.length > 0);
  const before = inventory(bundle), actual = inventory(sys);
  assert.deepEqual(readdirSync(sys).sort(), ['.bundle-fingerprint', 'README.md', 'scheme'], 'runtime sys membership differs');
  assert.deepEqual(inventory(join(sys, 'scheme')), before, 'runtime Scheme tree differs');
  assert.equal(readFileSync(join(sys, '.bundle-fingerprint'), 'utf8'), contract.fingerprint, 'runtime fingerprint differs');
  assert.equal(readFileSync(join(sys, 'README.md'), 'utf8'), contract.readme, 'runtime README differs');
  assert.deepEqual(inventory(bundle), before, 'bundle changed during check');
  assert.deepEqual(inventory(sys), actual, 'runtime sys changed during check');
  return { consistent: true, bundle: before, sys: actual,
    completeEnvironment: false, nativeAdmission: false, guestGenerationVerified: false };
}
