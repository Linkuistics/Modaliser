import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream, lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { verifyLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';

export const source = dirname(fileURLToPath(import.meta.url));
export const binaries = { tart: '/opt/homebrew/bin/tart', hdiutil: '/usr/bin/hdiutil', diskutil: '/usr/sbin/diskutil', plutil: '/usr/bin/plutil' };
export const requiredRoots = () => [source, join(dirname(source), 'link-freeze'), join(dirname(source), 'freeze'),
  realpathSync.native(process.execPath), ...Object.values(binaries)];

export function outputInventory(root) {
  const files = {};
  function walk(path, prefix) {
    for (const name of readdirSync(path).sort()) {
      const file = join(path, name), key = prefix + name, stat = lstatSync(file);
      assert(!stat.isSymbolicLink(), 'output symlink');
      if (stat.isDirectory()) walk(file, key + '/');
      else { assert(stat.isFile(), 'nonregular output'); files[key] = hash(readFileSync(file)); }
    }
  }
  walk(root, ''); return files;
}

const names = ['config.json', 'disk.img', 'nvram.bin'];
export async function inventoryGolden(root) {
  root = resolve(root);
  assert.equal(realpathSync.native(root), root, 'golden root must have no aliases');
  assert.deepEqual(readdirSync(root).sort(), names, 'unexpected golden directory membership');
  const files = {};
  for (const name of names) {
    const path = join(root, name), before = lstatSync(path);
    assert(before.isFile() && !before.isSymbolicLink(), 'regular golden file required: ' + name);
    const digest = createHash('sha256');
    let bytes = 0;
    for await (const chunk of createReadStream(path)) { digest.update(chunk); bytes += chunk.length; }
    const after = lstatSync(path);
    for (const field of ['dev', 'ino', 'size', 'mtimeMs', 'ctimeMs', 'mode', 'uid', 'gid'])
      assert.equal(after[field], before[field], 'golden changed during read: ' + name);
    assert.equal(bytes, before.size, 'incomplete golden read');
    files[name] = { bytes, sha256: digest.digest('hex'), mode: before.mode, uid: before.uid, gid: before.gid };
  }
  assert.deepEqual(readdirSync(root).sort(), names, 'golden membership changed');
  const configBytes = readFileSync(join(root, 'config.json'));
  assert.equal(createHash('sha256').update(configBytes).digest('hex'), files['config.json'].sha256, 'config changed');
  const config = JSON.parse(configBytes);
  assert(config.os === 'darwin' && config.arch === 'arm64' && config.diskFormat === 'raw', 'unsupported golden format');
  assert(Number.isSafeInteger(config.display?.width) && config.display.width > 0 &&
    Number.isSafeInteger(config.display?.height) && config.display.height > 0, 'invalid golden display');
  return { root, files, arch: config.arch, display: config.display };
}

export function plist(text) {
  const child = spawnSync('/usr/bin/plutil', ['-convert', 'json', '-o', '-', '--', '-'], { input: text, encoding: 'utf8' });
  assert.equal(child.status, 0, 'invalid plist: ' + child.stderr);
  return JSON.parse(child.stdout);
}
export function withOwnedAttachment(result, persist, body, cleanup) {
  let entities, disk;
  try {
    entities = plist(result.stdout)['system-entities'];
    const disks = entities.filter(e => e['content-hint'] === 'GUID_partition_scheme');
    assert(disks.length === 1 && /^\/dev\/disk\d+$/.test(disks[0]['dev-entry']), 'cannot identify owned attachment');
    disk = disks[0]['dev-entry'];
  } catch (error) { persist(result); throw error; }
  // Ownership precedes every fallible receipt write; cleanup never depends on it.
  try { persist(result); return body(entities); }
  finally { cleanup(disk); }
}
export function inspectObservation(observation, subject) {
  const { commands: c, name, mountRoot } = observation;
  assert(typeof name === 'string' && /^testanyware-golden-macos-[a-z0-9-]+$/.test(name), 'golden name required');
  assert(typeof mountRoot === 'string' && resolve(mountRoot) === mountRoot, 'absolute mount root required');
  assert.equal(c.length, 6, 'complete command sequence required');
  for (const command of c) {
    assert.equal(command.status, 0, 'failed or incomplete command');
    assert.equal(command.signal, null, 'signalled command');
  }
  const exact = (index, tool, args) => {
    assert.equal(c[index].tool, tool, 'wrong command tool');
    assert.deepEqual(c[index].args, args, 'wrong command arguments');
  };
  for (const index of [0, 5]) {
    exact(index, 'tart', ['get', name, '--format', 'json']);
    // Tart 2.32.1 resolves local names beneath TART_HOME/vms; bind that exact root.
    // https://github.com/cirruslabs/tart/blob/2.32.1/Sources/tart/VMStorageLocal.swift
    const home = c[index].environment?.TART_HOME;
    assert(typeof home === 'string' && resolve(home) === home && join(home, 'vms', name) === subject.root, 'Tart subject root mismatch');
    const state = JSON.parse(c[index].stdout);
    assert(state.Running === false && state.State === 'stopped', 'golden must be stopped');
    assert(state.OS === 'darwin' && state.DiskFormat === 'raw', 'wrong golden format');
    assert.equal(state.Display, `${subject.display.width}x${subject.display.height}`, 'display mismatch');
  }
  assert.deepEqual(JSON.parse(c[0].stdout), JSON.parse(c[5].stdout), 'golden state/configuration changed');
  exact(1, 'hdiutil', ['attach', '-readonly', '-nobrowse', '-noautoopen', '-noautofsck', '-mountroot', mountRoot, '-plist', join(subject.root, 'disk.img')]);
  const entities = plist(c[1].stdout)['system-entities'];
  const disks = entities.filter(e => e['content-hint'] === 'GUID_partition_scheme');
  assert(disks.length === 1 && /^\/dev\/disk\d+$/.test(disks[0]['dev-entry']), 'unique owned attachment required');
  const info = plist(c[2].stdout), mount = info.MountPoint;
  assert(typeof mount === 'string' && mount.startsWith(mountRoot + '/') && resolve(mount) === mount, 'mount outside owned root');
  assert.equal(entities.filter(e => e['dev-entry'] === '/dev/' + info.DeviceIdentifier && e['mount-point'] === mount).length, 1, 'volume not in owned attachment');
  exact(2, 'diskutil', ['info', '-plist', mount]);
  assert(info.Writable === false && info.WritableMedia === false && info.WritableVolume === false, 'writable image or volume');
  assert(typeof info.VolumeUUID === 'string' && info.VolumeUUID.length > 0, 'missing volume identity');
  exact(3, 'plutil', ['-convert', 'json', '-o', '-', join(mount, 'System/Library/CoreServices/SystemVersion.plist')]);
  const system = JSON.parse(c[3].stdout);
  assert(system.ProductName === 'macOS' && /^\d+(\.\d+)*$/.test(system.ProductVersion) &&
    typeof system.ProductBuildVersion === 'string' && /^[0-9]+[A-Z][0-9]+[a-z]?$/.test(system.ProductBuildVersion), 'missing OS identity');
  exact(4, 'hdiutil', ['detach', disks[0]['dev-entry']]);
  return { osBuild: system.ProductBuildVersion, osVersion: system.ProductVersion,
    volumeUUID: info.VolumeUUID, arch: subject.arch, display: subject.display,
    completeEnvironment: false, nativeAdmission: false, nativeQualification: false };
}

export async function verifyGolden(anchor, originalStartupMs) {
  const bytes = readFileSync(anchor.path);
  assert.equal(hash(bytes), anchor.sha256, 'golden receipt changed');
  const receipt = JSON.parse(bytes), out = realpathSync.native(dirname(anchor.path));
  assert.equal(anchor.path, join(out, 'completed.json'), 'canonical completed receipt required');
  assert.equal(receipt.version, 1);
  assert(['synthetic', 'read-only-native'].includes(receipt.mode), 'unknown observation origin');
  assert(Number.isSafeInteger(originalStartupMs) && Number.isSafeInteger(anchor.publishedAtMs) &&
    Number.isSafeInteger(receipt.startedAtMs) && receipt.freeze.publishedAtMs < receipt.startedAtMs &&
    receipt.startedAtMs <= anchor.publishedAtMs && lstatSync(anchor.path).mtimeMs <= anchor.publishedAtMs &&
    anchor.publishedAtMs < originalStartupMs, 'late golden receipt');
  assert.equal(receipt.freeze.path, join(out, 'freeze/completed.json'), 'wrong tool freeze');
  const verifyTools = () => {
    verifyLinkFreeze(receipt.freeze.path, receipt.freeze.sha256, receipt.startedAtMs, receipt.freeze.publishedAtMs);
    const topology = JSON.parse(readFileSync(join(out, 'freeze/topology.json')));
    assert.deepEqual(topology.exclusions, [], 'golden tools permit no exclusions');
    assert.deepEqual(topology.roots.map(r => r.resolved).sort(), requiredRoots().map(p => realpathSync.native(p)).sort(), 'incomplete tool roots');
  };
  verifyTools();
  const outputs = outputInventory(out); delete outputs['completed.json'];
  assert.deepEqual(outputs, receipt.outputs, 'golden output inventory changed');
  assert.deepEqual(receipt.after, receipt.before, 'golden changed during observation');
  assert.equal(receipt.observation.name, receipt.before.root.split('/').at(-1), 'golden name/path mismatch');
  const result = inspectObservation(receipt.observation, receipt.before);
  const current = await inventoryGolden(receipt.before.root);
  assert.deepEqual(current, receipt.before, 'golden input changed');
  verifyTools();
  assert.equal(hash(readFileSync(anchor.path)), anchor.sha256, 'receipt changed during consumption');
  const finalOutputs = outputInventory(out); delete finalOutputs['completed.json'];
  assert.deepEqual(finalOutputs, receipt.outputs, 'outputs changed during consumption');
  return { consistent: true, mode: receipt.mode, ...result, files: current.files };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Verify frozen golden disk, config, NVRAM and read-only OS-volume evidence.
Usage: node check.mjs ANCHOR.json ORIGINAL_STARTUP_MS
ANCHOR contains path, sha256 and publishedAtMs outside completed.json.
Reads the entire disk; does not mount, boot or allocate a guest. Tools and the
original golden must remain available and quiescent. Failure keeps admission closed;
do not replace a retained root or compensate by starting a guest.
Exit 0: bounded consistency; 1: refusal; 2: usage. Data/errors are JSON.
Example: node check.mjs /tmp/golden-anchor.json 1800000000000
See GOLDEN.md for retained commands and the origin/metadata limitations.`);
  else if (args.length === 2) {
    try { console.log(JSON.stringify(await verifyGolden(JSON.parse(readFileSync(resolve(args[0]))), Number(args[1])))); }
    catch (error) { console.error(JSON.stringify({ code: 'GOLDEN_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
