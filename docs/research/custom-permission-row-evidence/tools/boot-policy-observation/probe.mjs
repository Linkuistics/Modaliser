// Read-only diagnostic; this does not implement either environment admission gate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { inventoryGolden, plist, withOwnedAttachment } from '../golden-inventory/check.mjs';

const source = dirname(fileURLToPath(import.meta.url));
const toolsRoot = dirname(source);
const binaries = ['/opt/homebrew/bin/tart', '/usr/bin/hdiutil', '/usr/sbin/diskutil', '/usr/sbin/bless', '/usr/bin/what', '/usr/bin/plutil'];
const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const args = process.argv.slice(2);
if (args.length !== 1 || args[0] === '--help') {
  console.log('Usage: node probe.mjs NEW_OUTPUT_DIRECTORY\nRead-only diagnostic of the original k258 golden. Never starts a VM or changes boot policy.\nRequires existing original golden bytes. Retains failures; output must be new.\nExit 0: observation completed, NOT boot selection or admission; 1: refusal; 2: usage.');
  process.exit(args[0] === '--help' ? 0 : 2);
}
const expectedPath = join(toolsRoot, 'golden-snapshot-k258/capture/before.json');
const expected = JSON.parse(readFileSync(expectedPath));
const out = resolve(args[0]);
assert.equal(realpathSync.native(dirname(out)), dirname(out), 'canonical output parent required');
assert(out !== expected.root && !out.startsWith(expected.root + '/'), 'output outside golden required');
mkdirSync(out);
const write = (name, value) => writeFileSync(join(out, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const subjects = [fileURLToPath(import.meta.url), expectedPath, process.execPath, ...binaries,
  ...['golden-inventory/check.mjs', 'link-freeze/link-freeze.mjs', 'freeze/freeze.mjs',
    'boot-policy-k260/handleInfo.c', 'boot-policy-k260/BLHandleAPFSBlessData.c', 'boot-policy-k260/bless.c'].map(p => join(toolsRoot, p))];
const identities = () => subjects.map(path => ({ path, resolved: realpathSync.native(path), sha256: sha256(path) }));
const inputs = identities();
write('inputs-before.json', inputs);
let ordinal = 0;
function run(executable, argv, environment = {}) {
  const startedAtMs = Date.now();
  const c = spawnSync(executable, argv, { encoding: 'utf8', timeout: 60000, maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, ...environment } });
  return { executable, argv, environment, startedAtMs, endedAtMs: Date.now(), status: c.status,
    signal: c.signal, error: c.error?.message ?? null, stdout: c.stdout ?? '', stderr: c.stderr ?? '' };
}
function record(c) {
  write(`command-${ordinal++}.json`, c);
  assert(c.status === 0 && c.signal === null && c.error === null, 'command refused: ' + c.executable);
  return c;
}
const command = (exe, argv, env) => record(run(exe, argv, env));
const stopped = () => {
  const c = command(binaries[0], ['get', basename(expected.root), '--format', 'json'], { TART_HOME: dirname(dirname(expected.root)) });
  const s = JSON.parse(c.stdout);
  assert(s.Running === false && s.State === 'stopped', 'golden must be stopped');
};
const mountRoot = realpathSync.native(mkdtempSync(join(tmpdir(), 'boot-policy-k260-')));
let attached = false, detached = false;
try {
  stopped();
  command('/usr/bin/what', ['/usr/sbin/bless']);
  const before = await inventoryGolden(expected.root);
  write('before.json', before); assert.deepEqual(before, expected);
  attached = true;
  withOwnedAttachment(run('/usr/bin/hdiutil', ['attach', '-readonly', '-nobrowse', '-noautoopen', '-noautofsck', '-mountroot', mountRoot, '-plist', join(expected.root, 'disk.img')]), record, entities => {
    const mounts = entities.filter(e => typeof e['mount-point'] === 'string' && e['mount-point'].startsWith(mountRoot + '/'));
    const systems = mounts.filter(e => existsSync(join(e['mount-point'], 'System/Library/CoreServices/SystemVersion.plist')));
    assert.equal(systems.length, 1);
    const system = systems[0]['mount-point'];
    const info = plist(command('/usr/sbin/diskutil', ['info', '-plist', system]).stdout);
    const peers = mounts.filter(e => e['dev-entry'].startsWith('/dev/' + info.APFSContainerReference + 's'));
    const volumes = peers.map(e => ({ mount: e['mount-point'], info: plist(command('/usr/sbin/diskutil', ['info', '-plist', e['mount-point']]).stdout) }));
    const preboot = volumes.filter(v => v.info.APFSVolumeRole === 'Preboot' || v.info.Roles?.includes('Preboot') || v.info.VolumeName === 'Preboot');
    assert.equal(preboot.length, 1, 'unique same-container Preboot required');
    for (const v of [{ mount: system, info }, preboot[0]]) {
      assert(v.info.Writable === false && v.info.WritableMedia === false && v.info.WritableVolume === false);
      assert.equal(v.info.APFSContainerReference, info.APFSContainerReference);
      // Exact installed source: plist skips the APFS snapshot lookup; plain output
      // only reaches it after resolving a nonempty blessed path to a mounted volume.
      // https://github.com/apple-oss-distributions/bless/blob/bless-331.100.3/handleInfo.c
      command('/usr/sbin/bless', ['--info', v.mount]);
      command('/usr/sbin/bless', ['--info', v.mount, '--plist']);
    }
  }, disk => {
    const c = run('/usr/bin/hdiutil', ['detach', disk]);
    detached = c.status === 0 && c.signal === null && c.error === null;
    record(c);
  });
  const after = await inventoryGolden(expected.root);
  write('after.json', after); assert.deepEqual(after, before);
  stopped();
  const afterInputs = identities(); write('inputs-after.json', afterInputs); assert.deepEqual(afterInputs, inputs);
  write('result.json', { observationCompleted: true, commandCount: ordinal, mountRoot, detached,
    bootSelectionVerified: false, guestBootVerified: false, completeEnvironment: false, nativeAdmission: false,
    guestSlots: 0, exclusions: ['transitive tool/runtime dependencies', 'filesystem metadata beyond golden inventory',
      'VM boot policy and snapshot-root state not emitted by queried commands', 'actual guest evidence'], completedAtMs: Date.now() });
  console.log(JSON.stringify({ observationCompleted: true, out, bootSelectionVerified: false, nativeAdmission: false }));
} catch (error) {
  write('refusal.json', { reason: error.message, mountRoot, attached, detached });
  throw error;
} finally {
  if (!attached || detached) rmdirSync(mountRoot);
}
