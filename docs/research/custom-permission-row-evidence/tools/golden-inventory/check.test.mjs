import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, realpathSync, readFileSync, mkdirSync, unlinkSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inventoryGolden, inspectObservation, verifyGolden, requiredRoots, outputInventory, withOwnedAttachment } from './check.mjs';
import { createLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';
import { setTimeout } from 'node:timers/promises';

async function fixture(t, roots = requiredRoots()) {
  const base = realpathSync.native(mkdtempSync(join(tmpdir(), 'golden-consumer-')));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const golden = join(base, 'vms/testanyware-golden-macos-fixture'), out = join(base, 'receipt');
  mkdirSync(golden, { recursive: true }); mkdirSync(out);
  const write = (p, value) => writeFileSync(p, JSON.stringify(value, null, 2) + '\n');
  write(join(golden, 'config.json'), { os: 'darwin', arch: 'arm64', diskFormat: 'raw', display: { width: 1024, height: 768 } });
  writeFileSync(join(golden, 'disk.img'), 'abc'); writeFileSync(join(golden, 'nvram.bin'), 'nvram');
  write(join(out, 'plan.json'), { version: 1, roots, exclusions: [] });
  const freeze = createLinkFreeze(join(out, 'plan.json'), join(out, 'freeze'));
  while (Date.now() <= freeze.publishedAtMs) await setTimeout(1);
  const startedAtMs = Date.now(), before = await inventoryGolden(golden), observed = observation();
  observed.commands[1].args[8] = join(golden, 'disk.img');
  for (const index of [0, 5]) observed.commands[index].environment = { TART_HOME: base };
  const receipt = { version: 1, mode: 'synthetic', before, after: before, observation: observed, freeze, startedAtMs };
  const path = join(out, 'completed.json');
  write(path, { ...receipt, outputs: outputInventory(out) });
  const anchor = { path, sha256: hash(readFileSync(path)), publishedAtMs: Date.now() + 1 };
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  return { golden, out, anchor, startup: Date.now() };
}
test('full consumer verifies a synthetic fixture without granting admission', async t => {
  const f = await fixture(t), result = await verifyGolden(f.anchor, f.startup);
  assert.equal(result.osBuild, '25A354'); assert.equal(result.nativeAdmission, false);
  assert.equal(result.mode, 'synthetic');
});
test('full consumer rejects a self-consistent freeze omitting its implementation', async t => {
  const f = await fixture(t, requiredRoots().slice(1));
  await assert.rejects(verifyGolden(f.anchor, f.startup), /incomplete tool roots/);
});
for (const [name, mutate] of [
  ['changed disk', f => writeFileSync(join(f.golden, 'disk.img'), 'abd')],
  ['changed NVRAM', f => writeFileSync(join(f.golden, 'nvram.bin'), 'other')],
  ['changed configuration', f => writeFileSync(join(f.golden, 'config.json'), '{}')],
  ['missing NVRAM', f => unlinkSync(join(f.golden, 'nvram.bin'))],
  ['added golden dependency', f => writeFileSync(join(f.golden, 'extra.img'), 'x')],
  ['golden symlink', f => { unlinkSync(join(f.golden, 'nvram.bin')); symlinkSync('disk.img', join(f.golden, 'nvram.bin')); }],
  ['changed receipt', f => writeFileSync(f.anchor.path, '{}')],
  ['added receipt file', f => writeFileSync(join(f.out, 'extra.json'), '{}')],
  ['late publication', f => { f.startup = f.anchor.publishedAtMs; }],
]) test('full consumer rejects ' + name, async t => {
  const f = await fixture(t); mutate(f);
  await assert.rejects(verifyGolden(f.anchor, f.startup));
});

const observation = () => ({
  name: 'testanyware-golden-macos-fixture', mountRoot: '/private/tmp/golden-mount-fixture',
  commands: [
    { tool: 'tart', environment: { TART_HOME: '/private/tmp/tart-fixture' }, args: ['get', 'testanyware-golden-macos-fixture', '--format', 'json'], status: 0, signal: null, stdout: JSON.stringify({ Running: false, State: 'stopped', OS: 'darwin', DiskFormat: 'raw', Display: '1024x768' }) },
    { tool: 'hdiutil', args: ['attach', '-readonly', '-nobrowse', '-noautoopen', '-noautofsck', '-mountroot', '/private/tmp/golden-mount-fixture', '-plist', '/private/tmp/tart-fixture/vms/testanyware-golden-macos-fixture/disk.img'], status: 0, signal: null, stdout: JSON.stringify({ 'system-entities': [{ 'dev-entry': '/dev/disk99', 'content-hint': 'GUID_partition_scheme' }, { 'dev-entry': '/dev/disk100s1', 'mount-point': '/private/tmp/golden-mount-fixture/System' }] }) },
    { tool: 'diskutil', args: ['info', '-plist', '/private/tmp/golden-mount-fixture/System'], status: 0, signal: null, stdout: JSON.stringify({ DeviceIdentifier: 'disk100s1', MountPoint: '/private/tmp/golden-mount-fixture/System', Writable: false, WritableMedia: false, WritableVolume: false, VolumeUUID: 'system-uuid' }) },
    { tool: 'plutil', args: ['-convert', 'json', '-o', '-', '/private/tmp/golden-mount-fixture/System/System/Library/CoreServices/SystemVersion.plist'], status: 0, signal: null, stdout: JSON.stringify({ ProductName: 'macOS', ProductVersion: '26.0', ProductBuildVersion: '25A354' }) },
    { tool: 'hdiutil', args: ['detach', '/dev/disk99'], status: 0, signal: null, stdout: 'ejected' },
    { tool: 'tart', environment: { TART_HOME: '/private/tmp/tart-fixture' }, args: ['get', 'testanyware-golden-macos-fixture', '--format', 'json'], status: 0, signal: null, stdout: JSON.stringify({ Running: false, State: 'stopped', OS: 'darwin', DiskFormat: 'raw', Display: '1024x768' }) },
  ],
});
const subject = { root: '/private/tmp/tart-fixture/vms/testanyware-golden-macos-fixture', display: { width: 1024, height: 768 }, arch: 'arm64' };
test('receipt I/O failure still detaches the already-owned attachment', () => {
  const detached = [];
  assert.throws(() => withOwnedAttachment(observation().commands[1],
    () => { throw new Error('ENOSPC'); }, () => { throw new Error('body must not run'); },
    disk => detached.push(disk)), /ENOSPC/);
  assert.deepEqual(detached, ['/dev/disk99']);
});
test('consumer refuses a different directory borrowing a golden name', () => {
  const value = observation();
  for (const index of [0, 5]) value.commands[index].environment = { TART_HOME: '/unrelated/tart' };
  assert.throws(() => inspectObservation(value, subject));
});
test('consumer derives OS build from the observed volume', () => {
  assert.equal(inspectObservation(observation(), subject).osBuild, '25A354');
});
for (const [name, mutate] of [
  ['running golden', o => { o.commands[0].stdout = o.commands[0].stdout.replace('false', 'true'); }],
  ['missing readonly attachment', o => { o.commands[1].args.splice(1, 1); }],
  ['wrong disk subject', o => { o.commands[1].args[8] = '/other/disk.img'; }],
  ['writable volume', o => { o.commands[2].stdout = o.commands[2].stdout.replace('false', 'true'); }],
  ['missing writable-media evidence', o => { const info = JSON.parse(o.commands[2].stdout); delete info.WritableMedia; o.commands[2].stdout = JSON.stringify(info); }],
  ['unrelated mounted volume', o => { o.commands[2].stdout = o.commands[2].stdout.replace('disk100s1', 'disk1s1'); }],
  ['missing OS build', o => { o.commands[3].stdout = '{}'; }],
  ['wrong OS source path', o => { o.commands[3].args[4] = '/System/Library/CoreServices/SystemVersion.plist'; }],
  ['failed detach', o => { o.commands[4].status = 1; }],
  ['unrelated detach', o => { o.commands[4].args[1] = '/dev/disk0'; }],
  ['missing launcher completion', o => { delete o.commands[2].status; }],
  ['signal termination', o => { o.commands[2].signal = 'SIGTERM'; }],
  ['missing final stopped check', o => { o.commands.pop(); }],
]) test('consumer rejects ' + name, () => {
  const value = observation(); mutate(value);
  assert.throws(() => inspectObservation(value, subject));
});

test('golden identity includes every disk byte and config architecture/display', async () => {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'golden-test-')));
  try {
    writeFileSync(join(root, 'disk.img'), 'abc');
    writeFileSync(join(root, 'nvram.bin'), 'nvram');
    writeFileSync(join(root, 'config.json'), JSON.stringify({ os: 'darwin', arch: 'arm64', diskFormat: 'raw', display: { width: 1024, height: 768 } }));
    const result = await inventoryGolden(root);
    assert.equal(result.files['disk.img'].sha256, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    assert.deepEqual(result.display, { width: 1024, height: 768 });
    assert.equal(result.arch, 'arm64');
    assert.deepEqual(Object.keys(result.files), ['config.json', 'disk.img', 'nvram.bin']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
