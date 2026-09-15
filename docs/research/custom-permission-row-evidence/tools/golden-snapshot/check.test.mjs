import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectSnapshot } from './check.mjs';

const root = '/private/tmp/tart/vms/testanyware-golden-macos-fixture';
const mountRoot = '/private/tmp/snapshot-fixture', system = mountRoot + '/System';
const snapshotMount = mountRoot + '/snapshot', uuid = '9D9EAE53-A76C-431A-8A16-FC862603E7A9';
const name = 'com.apple.os.update-ABC';
const os = { ProductName: 'macOS', ProductVersion: '26.5', ProductBuildVersion: '25F71' };
const golden = { root, arch: 'arm64', display: { width: 1024, height: 768 } };
export function fixture() {
  const command = (tool, args, output = '') => ({ tool, args, status: 0, signal: null,
    error: null, startedAtMs: 10, endedAtMs: 10, environment: {},
    stdout: typeof output === 'string' ? output : JSON.stringify(output), stderr: '' });
  const state = { Running: false, State: 'stopped', OS: 'darwin', DiskFormat: 'raw', Display: '1024x768' };
  const c = [
    command('tart', ['get', 'testanyware-golden-macos-fixture', '--format', 'json'], state),
    command('hdiutil', ['attach', '-readonly', '-nobrowse', '-noautoopen', '-noautofsck', '-mountroot', mountRoot, '-plist', root + '/disk.img'],
      { 'system-entities': [{ 'content-hint': 'GUID_partition_scheme', 'dev-entry': '/dev/disk99' },
        { 'dev-entry': '/dev/disk100s1', 'mount-point': system }] }),
    command('diskutil', ['info', '-plist', system], { DeviceIdentifier: 'disk100s1', MountPoint: system,
      VolumeUUID: '71F6118B-C902-457B-93E5-A59D21027111', APFSVolumeGroupID: 'F4C066A9-8DF2-44AA-9B00-36E0117AFFB8',
      APFSContainerReference: 'disk100', APFSPhysicalStores: [{ APFSPhysicalStore: 'disk99s2' }],
      Writable: false, WritableMedia: false, WritableVolume: false, APFSSnapshot: false }),
    command('diskutil', ['apfs', 'listVolumeGroups', '-plist', '/dev/disk100'], { Containers: [{
      ContainerReference: 'disk100', APFSContainerUUID: '0DC1F7B0-0704-4540-A08A-E2C0B8CEA876', VolumeGroups: [{
        APFSVolumeGroupUUID: 'F4C066A9-8DF2-44AA-9B00-36E0117AFFB8', Volumes: [
          { Role: 'System', DeviceIdentifier: 'disk100s1', DiskUUID: '71F6118B-C902-457B-93E5-A59D21027111' },
          { Role: 'Data', DeviceIdentifier: 'disk100s5', DiskUUID: 'F4C066A9-8DF2-44AA-9B00-36E0117AFFB8' }] }] }] }),
    command('diskutil', ['apfs', 'listSnapshots', '-plist', '/dev/disk100s1'], { Snapshots: [
      { SnapshotUUID: uuid, SnapshotName: name, SnapshotXID: 378, RootTo: false, RevertTo: false }] }),
    command('plutil', ['-convert', 'json', '-o', '-', system + '/System/Library/CoreServices/SystemVersion.plist'], os),
    command('mount_apfs', ['-o', 'rdonly,nobrowse', '-s', name, system, snapshotMount]),
    command('mount', [], `${name}@/dev/disk100s1 on ${snapshotMount} (apfs, sealed, local, read-only, nobrowse)\n`),
    command('plutil', ['-convert', 'json', '-o', '-', snapshotMount + '/System/Library/CoreServices/SystemVersion.plist'], os),
    command('umount', [snapshotMount]), command('hdiutil', ['detach', '/dev/disk99']),
    command('tart', ['get', 'testanyware-golden-macos-fixture', '--format', 'json'], state),
  ];
  for (const i of [0, 11]) c[i].environment = { TART_HOME: '/private/tmp/tart' };
  return { mountRoot, snapshotMount, commands: c };
}
const alter = (o, i, change) => {
  const value = JSON.parse(o.commands[i].stdout); change(value); o.commands[i].stdout = JSON.stringify(value);
};
test('actual command consumer joins snapshot OS to attached golden, without selecting a boot snapshot', () => {
  const result = inspectSnapshot(fixture(), golden);
  assert.equal(result.snapshotUUID, uuid);
  assert.equal(result.osBuild, '25F71');
  assert.equal(result.bootSelectionVerified, false);
  assert.equal(result.nativeAdmission, false);
});
for (const [title, change] of [
  ['host OS substitution', o => { o.commands[8].args[4] = '/System/Library/CoreServices/SystemVersion.plist'; }],
  ['other image', o => { o.commands[1].args[8] = '/other/disk.img'; }],
  ['unrelated attached volume', o => alter(o, 1, v => { v['system-entities'][1]['dev-entry'] = '/dev/disk0s1'; })],
  ['host physical store', o => alter(o, 2, v => { v.APFSPhysicalStores[0].APFSPhysicalStore = 'disk0s2'; })],
  ['unrelated group', o => alter(o, 3, v => { v.Containers[0].VolumeGroups[0].APFSVolumeGroupUUID = uuid; })],
  ['wrong System role', o => alter(o, 3, v => { v.Containers[0].VolumeGroups[0].Volumes[0].Role = 'Data'; })],
  ['unrelated System UUID', o => alter(o, 3, v => { v.Containers[0].VolumeGroups[0].Volumes[0].DiskUUID = uuid; })],
  ['omitted snapshots', o => alter(o, 4, v => { v.Snapshots = []; })],
  ['unhandled second snapshot', o => alter(o, 4, v => { v.Snapshots.push({ ...v.Snapshots[0], SnapshotUUID: 'other' }); })],
  ['different snapshot mounted', o => { o.commands[6].args[3] = 'other'; }],
  ['base volume used as snapshot', o => { o.commands[7].stdout = `/dev/disk100s1 on ${snapshotMount} (apfs, read-only, nobrowse)\n`; }],
  ['writable snapshot mount', o => { o.commands[7].stdout = o.commands[7].stdout.replace('read-only, ', ''); }],
  ['duplicate snapshot mount evidence', o => { o.commands[7].stdout += o.commands[7].stdout; }],
  ['writable backing image', o => alter(o, 2, v => { v.WritableMedia = true; })],
  ['different snapshot build', o => alter(o, 8, v => { v.ProductBuildVersion = '25A354'; })],
  ['missing OS identity', o => alter(o, 8, v => { delete v.ProductVersion; })],
  ['failed snapshot unmount', o => { o.commands[9].status = 1; }],
  ['unrelated disk cleanup', o => { o.commands[10].args[1] = '/dev/disk0'; }],
  ['unfinished launcher', o => { o.commands[8].status = null; }],
  ['launcher error despite zero status', o => { o.commands[8].error = 'timeout'; }],
  ['reversed command time', o => { o.commands[8].endedAtMs = 9; }],
  ['missing final stopped check', o => { o.commands.pop(); }],
  ['running golden', o => alter(o, 11, v => { v.Running = true; })],
  ['borrowed golden name', o => { o.commands[0].environment.TART_HOME = '/unrelated'; }],
]) test('observation refuses ' + title, () => {
  const observation = fixture(); change(observation);
  assert.throws(() => inspectSnapshot(observation, golden));
});
