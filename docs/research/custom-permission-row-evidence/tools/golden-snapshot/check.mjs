import assert from 'node:assert/strict';
import { basename, dirname, join, resolve } from 'node:path';
import { plist } from '../golden-inventory/check.mjs';

export const limits = Object.freeze({ bootSelectionVerified: false, completeEnvironment: false,
  nativeAdmission: false, guestBootVerified: false, guestSlotsReserved: 0 });
const uuid = value => assert(typeof value === 'string' && /^[A-F0-9]{8}(?:-[A-F0-9]{4}){3}-[A-F0-9]{12}$/.test(value), 'UUID required');
const absolute = value => assert(typeof value === 'string' && resolve(value) === value, 'canonical absolute path required');
export function inspectSnapshot(observation, golden) {
  const { commands: c, mountRoot, snapshotMount } = observation;
  absolute(mountRoot); absolute(snapshotMount);
  assert.equal(snapshotMount, join(mountRoot, 'snapshot'), 'owned snapshot mount required');
  assert.equal(c.length, 12, 'complete observation sequence required');
  let previous = 0;
  for (const command of c) {
    assert(command.status === 0 && command.signal === null && command.error === null, 'failed/incomplete launcher');
    assert(Number.isSafeInteger(command.startedAtMs) && Number.isSafeInteger(command.endedAtMs) &&
      command.startedAtMs >= previous && command.endedAtMs >= command.startedAtMs, 'invalid command chronology');
    previous = command.endedAtMs;
  }
  const exact = (i, tool, args) => {
    assert.equal(c[i].tool, tool, 'unexpected command tool');
    assert.deepEqual(c[i].args, args, 'unexpected command arguments');
  };
  for (const i of [0, 11]) {
    exact(i, 'tart', ['get', basename(golden.root), '--format', 'json']);
    assert.deepEqual(c[i].environment, { TART_HOME: dirname(dirname(golden.root)) }, 'Tart root mismatch');
    const s = JSON.parse(c[i].stdout);
    assert(s.Running === false && s.State === 'stopped' && s.OS === 'darwin' && s.DiskFormat === 'raw', 'stopped macOS golden required');
    assert.equal(s.Display, `${golden.display.width}x${golden.display.height}`, 'golden display mismatch');
  }
  assert.deepEqual(JSON.parse(c[0].stdout), JSON.parse(c[11].stdout), 'golden state changed');
  exact(1, 'hdiutil', ['attach', '-readonly', '-nobrowse', '-noautoopen', '-noautofsck', '-mountroot', mountRoot, '-plist', join(golden.root, 'disk.img')]);
  const entities = plist(c[1].stdout)['system-entities'];
  const disks = entities.filter(e => e['content-hint'] === 'GUID_partition_scheme');
  assert(disks.length === 1 && /^\/dev\/disk\d+$/.test(disks[0]['dev-entry']), 'unique owned disk required');
  const disk = disks[0]['dev-entry'], info = plist(c[2].stdout), system = info.MountPoint;
  absolute(system); assert(system.startsWith(mountRoot + '/') && system !== snapshotMount, 'owned base mount required');
  assert.equal(entities.filter(e => e['dev-entry'] === '/dev/' + info.DeviceIdentifier && e['mount-point'] === system).length, 1, 'unrelated System volume');
  exact(2, 'diskutil', ['info', '-plist', system]);
  assert(info.Writable === false && info.WritableVolume === false && info.WritableMedia === false && info.APFSSnapshot === false,
    'read-only base volume required');
  assert.deepEqual(info.APFSPhysicalStores, [{ APFSPhysicalStore: basename(disk) + 's2' }], 'unexpected physical store');
  assert(/^disk\d+$/.test(info.APFSContainerReference), 'container required');
  exact(3, 'diskutil', ['apfs', 'listVolumeGroups', '-plist', '/dev/' + info.APFSContainerReference]);
  const containers = plist(c[3].stdout).Containers;
  assert.equal(containers.length, 1, 'one container required');
  const container = containers[0];
  assert.equal(container.ContainerReference, info.APFSContainerReference, 'container mismatch');
  uuid(container.APFSContainerUUID); uuid(info.VolumeUUID); uuid(info.APFSVolumeGroupID);
  const groups = container.VolumeGroups.filter(g => g.APFSVolumeGroupUUID === info.APFSVolumeGroupID);
  assert.equal(groups.length, 1, 'unique volume group required');
  const volumes = groups[0].Volumes, systems = volumes.filter(v => v.Role === 'System');
  assert.equal(systems.length, 1, 'unique System role required');
  assert.equal(systems[0].DeviceIdentifier, info.DeviceIdentifier, 'System device mismatch');
  assert.equal(systems[0].DiskUUID, info.VolumeUUID, 'System UUID mismatch');
  const data = volumes.filter(v => v.Role === 'Data');
  assert.equal(data.length, 1, 'unique Data role required'); uuid(data[0].DiskUUID);
  exact(4, 'diskutil', ['apfs', 'listSnapshots', '-plist', '/dev/' + info.DeviceIdentifier]);
  const snapshots = plist(c[4].stdout).Snapshots;
  // This instrument observes the current one-snapshot golden; extra snapshots refuse.
  assert.equal(snapshots.length, 1, 'exactly one observed snapshot required');
  const snapshot = snapshots[0]; uuid(snapshot.SnapshotUUID);
  assert(/^com\.apple\.os\.update-[A-F0-9]+$/.test(snapshot.SnapshotName), 'unsupported snapshot name');
  assert(Number.isSafeInteger(snapshot.SnapshotXID) && snapshot.SnapshotXID > 0, 'snapshot transaction required');
  const osPath = mount => join(mount, 'System/Library/CoreServices/SystemVersion.plist');
  exact(5, 'plutil', ['-convert', 'json', '-o', '-', osPath(system)]);
  // Installed mount_apfs(8): -s takes the snapshot name and mounted base path.
  exact(6, 'mount_apfs', ['-o', 'rdonly,nobrowse', '-s', snapshot.SnapshotName, system, snapshotMount]);
  exact(7, 'mount', []);
  const mounted = c[7].stdout.split('\n').filter(line => line.includes(' on ' + snapshotMount + ' ('));
  assert.equal(mounted.length, 1, 'unique snapshot mount observation required');
  const prefix = `${snapshot.SnapshotName}@/dev/${info.DeviceIdentifier} on ${snapshotMount} (`;
  assert(mounted[0].startsWith(prefix) && mounted[0].endsWith(')'), 'snapshot mount identity mismatch');
  const options = mounted[0].slice(prefix.length, -1).split(', ');
  for (const flag of ['apfs', 'read-only', 'nobrowse']) assert(options.includes(flag), 'snapshot mount protection missing');
  exact(8, 'plutil', ['-convert', 'json', '-o', '-', osPath(snapshotMount)]);
  const base = JSON.parse(c[5].stdout), os = JSON.parse(c[8].stdout);
  assert.deepEqual(os, base, 'snapshot/base OS differs');
  assert(os.ProductName === 'macOS' && /^\d+(\.\d+)*$/.test(os.ProductVersion) &&
    /^[0-9]+[A-Z][0-9]+[a-z]?$/.test(os.ProductBuildVersion), 'OS identity required');
  exact(9, 'umount', [snapshotMount]); exact(10, 'hdiutil', ['detach', disk]);
  // A mounted snapshot is not boot policy or signature verification:
  // https://support.apple.com/guide/security/secd698747c9/web
  return { systemUUID: info.VolumeUUID, groupUUID: info.APFSVolumeGroupID,
    dataUUID: data[0].DiskUUID, containerUUID: container.APFSContainerUUID,
    snapshotUUID: snapshot.SnapshotUUID, snapshotName: snapshot.SnapshotName, snapshotXID: snapshot.SnapshotXID,
    osVersion: os.ProductVersion, osBuild: os.ProductBuildVersion, arch: golden.arch,
    display: golden.display, ...limits };
}
