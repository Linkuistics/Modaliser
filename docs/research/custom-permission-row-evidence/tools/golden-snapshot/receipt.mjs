import assert from 'node:assert/strict';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { verifyGolden, inventoryGolden, requiredRoots as goldenRoots } from '../golden-inventory/check.mjs';
import { verifyLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';
import { inspectSnapshot } from './check.mjs';

export const source = dirname(fileURLToPath(import.meta.url));
export const binaries = Object.freeze({ tart: '/opt/homebrew/bin/tart', hdiutil: '/usr/bin/hdiutil',
  diskutil: '/usr/sbin/diskutil', plutil: '/usr/bin/plutil', mount_apfs: '/sbin/mount_apfs',
  mount: '/sbin/mount', umount: '/sbin/umount' });
export const parse = path => JSON.parse(readFileSync(path));
export function requiredRoots(goldenRequestPath) {
  return [source, goldenRequestPath, ...goldenRoots(), binaries.mount_apfs, binaries.mount, binaries.umount];
}
export function outputs(root) {
  const result = {};
  let count = 0;
  function walk(path, prefix = '', depth = 0) {
    assert(depth < 32, 'receipt depth limit');
    for (const name of readdirSync(path).sort()) {
      assert(++count <= 20000, 'receipt entry limit');
      const file = join(path, name), key = prefix + name, stat = lstatSync(file);
      assert(!stat.isSymbolicLink(), 'receipt link refused');
      if (stat.isDirectory()) { result[key] = { kind: 'directory' }; walk(file, key + '/', depth + 1); }
      else {
        assert(stat.isFile() && stat.size <= 64 * 1024 * 1024, 'receipt file limit');
        result[key] = { kind: 'file', sha256: hash(readFileSync(file)) };
      }
    }
  }
  walk(root); return result;
}
const fields = (v, names) => {
  assert(v && typeof v === 'object' && !Array.isArray(v), 'object required');
  assert.deepEqual(Object.keys(v).sort(), names.sort(), 'unexpected fields');
};
export function requestShape(request) {
  fields(request, ['anchor', 'originalStartupMs']);
  fields(request.anchor, ['path', 'sha256', 'publishedAtMs']);
  const { anchor, originalStartupMs } = request;
  assert(typeof anchor.path === 'string' && resolve(anchor.path) === anchor.path, 'absolute anchor required');
  assert.match(anchor.sha256, /^[a-f0-9]{64}$/);
  assert(Number.isSafeInteger(anchor.publishedAtMs) && anchor.publishedAtMs > 0 &&
    Number.isSafeInteger(originalStartupMs) && originalStartupMs > anchor.publishedAtMs, 'late or invalid consuming time');
}
export function checkTools(receipt, root) {
  assert.equal(receipt.freeze.path, join(root, 'freeze/completed.json'), 'wrong tool freeze');
  const plan = { version: 1, roots: requiredRoots(receipt.goldenRequestPath), exclusions: [] };
  assert.deepEqual(parse(join(root, 'plan.json')), plan, 'required tool roots changed');
  verifyLinkFreeze(receipt.freeze.path, receipt.freeze.sha256, receipt.startedAtMs, receipt.freeze.publishedAtMs);
  const topology = parse(join(root, 'freeze/topology.json'));
  assert.deepEqual(topology.exclusions, [], 'unexpected exclusions');
  assert.deepEqual(topology.roots.map(r => r.resolved).sort(), plan.roots.map(p => realpathSync.native(p)).sort(), 'incomplete tool roots');
}
export async function verifyRequest(request) {
  requestShape(request);
  const { anchor, originalStartupMs } = request;
  assert.equal(hash(readFileSync(anchor.path)), anchor.sha256, 'completed receipt changed');
  const root = realpathSync.native(dirname(anchor.path)), receipt = parse(anchor.path);
  assert.equal(anchor.path, join(root, 'completed.json'), 'canonical completed path required');
  fields(receipt, ['version', 'mode', 'goldenRequestPath', 'freeze', 'startedAtMs', 'completedAtMs', 'before', 'after', 'observation', 'outputs']);
  assert.equal(receipt.version, 1); assert(['synthetic', 'read-only-native'].includes(receipt.mode), 'invalid origin');
  assert([receipt.startedAtMs, receipt.completedAtMs].every(Number.isSafeInteger) &&
    receipt.freeze.publishedAtMs < receipt.startedAtMs && receipt.startedAtMs <= receipt.completedAtMs &&
    receipt.completedAtMs <= anchor.publishedAtMs && lstatSync(anchor.path).mtimeMs <= anchor.publishedAtMs &&
    anchor.publishedAtMs < originalStartupMs, 'invalid receipt chronology');
  const check = () => {
    checkTools(receipt, root);
    const current = outputs(root); delete current['completed.json'];
    assert.deepEqual(current, receipt.outputs, 'output membership/bytes changed');
    assert.deepEqual(parse(join(root, 'before.json')), receipt.before, 'raw before inventory disagrees');
    assert.deepEqual(parse(join(root, 'after.json')), receipt.after, 'raw after inventory disagrees');
    receipt.observation.commands.forEach((command, index) =>
      assert.deepEqual(parse(join(root, `command-${index}.json`)), command, 'raw command disagrees'));
    assert.equal(hash(readFileSync(anchor.path)), anchor.sha256, 'completed receipt changed');
  };
  check();
  const goldenRequest = parse(receipt.goldenRequestPath); requestShape(goldenRequest);
  assert(goldenRequest.originalStartupMs < receipt.startedAtMs, 'original golden interval must precede observation');
  const original = await verifyGolden(goldenRequest.anchor, goldenRequest.originalStartupMs);
  assert.equal(original.mode, receipt.mode, 'observation origin mismatch');
  const goldenReceipt = parse(goldenRequest.anchor.path);
  assert.deepEqual(receipt.before, goldenReceipt.before, 'golden baseline changed');
  assert.deepEqual(receipt.after, receipt.before, 'golden changed during capture');
  for (const c of receipt.observation.commands) {
    assert.equal(c.executable, binaries[c.tool], 'substituted native executable');
    assert(c.startedAtMs >= receipt.startedAtMs && c.endedAtMs <= receipt.completedAtMs, 'command outside observation');
    if (c.tool !== 'tart') assert.deepEqual(c.environment, {}, 'unexpected environment override');
  }
  const identity = inspectSnapshot(receipt.observation, receipt.before);
  assert.equal(identity.systemUUID, original.volumeUUID, 'original System volume mismatch');
  assert.equal(identity.osBuild, original.osBuild, 'original OS build mismatch');
  assert.equal(identity.osVersion, original.osVersion, 'original OS version mismatch');
  assert.deepEqual(await inventoryGolden(receipt.before.root), receipt.before, 'golden changed after consumption');
  check();
  return { consistent: true, mode: receipt.mode, goldenFiles: receipt.before.files, ...identity };
}
