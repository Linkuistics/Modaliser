import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkIdentity, verifyCode } from './prepare.mjs';

const plist = { CFBundleIdentifier: 'com.microsoft.VSCode', CFBundleExecutable: 'Code',
  CFBundleShortVersionString: '1.137.0', CFBundleVersion: '1.137.0' };
const pkg = { name: 'Code', version: '1.137.0' };

test('the retained Code version must agree in both bundle and package identity', () => {
  assert.equal(checkIdentity(plist, pkg).version, '1.137.0');
  for (const key of ['CFBundleShortVersionString', 'CFBundleVersion']) {
    assert.throws(() => checkIdentity({ ...plist, [key]: '1.136.0' }, pkg), /Code identity/);
  }
  assert.throws(() => checkIdentity(plist, { ...pkg, version: '1.136.0' }), /Code identity/);
});

test('a same-version substitute app cannot supply Code identity', () => {
  assert.throws(() => checkIdentity({ ...plist, CFBundleIdentifier: 'other.app' }, pkg), /Code identity/);
  assert.throws(() => checkIdentity({ ...plist, CFBundleExecutable: '../Code' }, pkg), /Code identity/);
});

test('a missing completion refuses before native inspection', () => {
  assert.throws(() => verifyCode({ path: '/nonexistent/k244/completed.json', sha256: '0'.repeat(64), publishedAtMs: 1 }, 2), /ENOENT/);
});
