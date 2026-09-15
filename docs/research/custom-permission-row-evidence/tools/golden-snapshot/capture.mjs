import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, realpathSync, existsSync, rmdirSync, lstatSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { inventoryGolden, verifyGolden, plist, withOwnedAttachment } from '../golden-inventory/check.mjs';
import { createLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';
import { inspectSnapshot, limits } from './check.mjs';
import { binaries, parse, requiredRoots, outputs, verifyRequest, checkTools, requestShape } from './receipt.mjs';

const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function run(tool, args, environment = {}) {
  const executable = binaries[tool], startedAtMs = Date.now();
  const c = spawnSync(executable, args, { encoding: 'utf8', timeout: 60000, maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, ...environment } });
  return { tool, executable, args, environment, startedAtMs, endedAtMs: Date.now(), status: c.status,
    signal: c.signal, error: c.error?.message ?? null, stdout: c.stdout ?? '', stderr: c.stderr ?? '' };
}
async function capture(goldenRequestPath, target) {
  assert.equal(process.platform, 'darwin');
  goldenRequestPath = realpathSync.native(goldenRequestPath);
  const request = parse(goldenRequestPath); requestShape(request);
  const original = await verifyGolden(request.anchor, request.originalStartupMs);
  assert.equal(original.mode, 'read-only-native', 'native golden evidence required');
  const expected = parse(request.anchor.path).before, root = expected.root;
  target = resolve(target);
  assert(!target.startsWith(root + '/') && target !== root, 'output outside golden required');
  assert.equal(realpathSync.native(dirname(target)), dirname(target), 'canonical output parent required');
  mkdirSync(target); const out = realpathSync.native(target);
  write(join(out, 'plan.json'), { version: 1, roots: requiredRoots(goldenRequestPath), exclusions: [] });
  const freeze = createLinkFreeze(join(out, 'plan.json'), join(out, 'freeze'));
  while (Date.now() <= freeze.publishedAtMs) await setTimeout(1);
  const startedAtMs = Date.now(), mountRoot = realpathSync.native(mkdtempSync(join(tmpdir(), 'golden-snapshot-')));
  const snapshotMount = join(mountRoot, 'snapshot'); mkdirSync(snapshotMount);
  const observation = { mountRoot, snapshotMount, commands: [] };
  const record = result => {
    write(join(out, `command-${observation.commands.length}.json`), result);
    observation.commands.push(result);
    assert(result.status === 0 && result.signal === null && result.error === null, 'command failed: ' + result.tool);
    return result;
  };
  const command = (tool, args, env) => record(run(tool, args, env));
  const stopped = () => {
    const c = command('tart', ['get', basename(root), '--format', 'json'], { TART_HOME: dirname(dirname(root)) });
    const s = JSON.parse(c.stdout); assert(s.Running === false && s.State === 'stopped', 'golden running');
  };
  let detached = false, attachedAttempted = false;
  try {
    stopped();
    const before = await inventoryGolden(root); assert.deepEqual(before, expected, 'golden changed before observation');
    write(join(out, 'before.json'), before);
    attachedAttempted = true;
    const attachment = run('hdiutil', ['attach', '-readonly', '-nobrowse', '-noautoopen', '-noautofsck', '-mountroot', mountRoot, '-plist', join(root, 'disk.img')]);
    withOwnedAttachment(attachment, record, entities => {
      const systems = entities.filter(e => typeof e['mount-point'] === 'string' &&
        e['mount-point'].startsWith(mountRoot + '/') && existsSync(join(e['mount-point'], 'System/Library/CoreServices/SystemVersion.plist')));
      assert.equal(systems.length, 1, 'unique mounted System volume required');
      const system = systems[0]['mount-point'];
      const info = plist(command('diskutil', ['info', '-plist', system]).stdout);
      assert(info.Writable === false && info.WritableMedia === false && info.WritableVolume === false, 'writable mount refused');
      command('diskutil', ['apfs', 'listVolumeGroups', '-plist', '/dev/' + info.APFSContainerReference]);
      const list = plist(command('diskutil', ['apfs', 'listSnapshots', '-plist', '/dev/' + info.DeviceIdentifier]).stdout);
      assert.equal(list.Snapshots.length, 1, 'exactly one snapshot required by this bounded instrument');
      const name = list.Snapshots[0].SnapshotName;
      command('plutil', ['-convert', 'json', '-o', '-', join(system, 'System/Library/CoreServices/SystemVersion.plist')]);
      // Installed mount_apfs(8) names -s SNAPSHOT BASE_MOUNT DESTINATION;
      // read-only snapshot observation does not establish secure boot policy:
      // https://support.apple.com/guide/security/secd698747c9/web
      const mounted = run('mount_apfs', ['-o', 'rdonly,nobrowse', '-s', name, system, snapshotMount]);
      const ownsSnapshot = mounted.status === 0 && mounted.signal === null && mounted.error === null;
      try {
        record(mounted);
        command('mount', []);
        command('plutil', ['-convert', 'json', '-o', '-', join(snapshotMount, 'System/Library/CoreServices/SystemVersion.plist')]);
      } finally {
        if (ownsSnapshot) command('umount', [snapshotMount]);
      }
    }, disk => {
      const cleanup = run('hdiutil', ['detach', disk]);
      detached = cleanup.status === 0 && cleanup.signal === null && cleanup.error === null;
      record(cleanup);
    });
    const after = await inventoryGolden(root); write(join(out, 'after.json'), after);
    assert.deepEqual(after, before, 'golden changed during observation'); stopped();
    const receipt = { version: 1, mode: 'read-only-native', goldenRequestPath, freeze, startedAtMs,
      completedAtMs: Date.now(), before, after, observation };
    inspectSnapshot(observation, before); checkTools(receipt, out);
    const path = join(out, 'completed.json'); write(path, { ...receipt, outputs: outputs(out) });
    return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
  } catch (error) {
    write(join(out, 'refusal.json'), { reason: error.message, mountRoot, attachedAttempted, detached, ...limits }); throw error;
  } finally {
    if (detached || !attachedAttempted) { rmdirSync(snapshotMount); rmdirSync(mountRoot); }
  }
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Observe a stopped golden's single System snapshot without booting a guest.
Usage: node capture.mjs create GOLDEN_REQUEST.json NEW_OUTPUT_DIRECTORY
       node capture.mjs --verify REQUEST.json
Creation consumes the original k228 request and freezes tools, reads every golden
byte before/after, mounts the one snapshot read-only, and cleans up owned mounts.
Outputs are exclusive: keep partial failures; use a new directory for a new run.
stdout is an external anchor. Save {anchor,originalStartupMs} outside the output
directory after publication. Verification reads original bytes and never mounts.
Exit 0: bounded consistency; 1: JSON refusal; 2: usage. See SNAPSHOT.md.
Neither path selects a boot snapshot or grants guest/native admission.
Examples: node capture.mjs create /tmp/golden-request.json /private/tmp/new-snapshot
          node capture.mjs --verify /tmp/snapshot-request.json`);
else if ((args[0] === 'create' && args.length === 3) || (args[0] === '--verify' && args.length === 2)) {
  try { console.log(JSON.stringify(args[0] === 'create' ? await capture(args[1], args[2]) : await verifyRequest(parse(args[1])))); }
  catch (error) { console.error(JSON.stringify({ code: 'SNAPSHOT_REFUSED', reason: error.message,
    action: 'Preserve the original inputs/anchors and any partial cleanup evidence; do not compensate with a guest.', ...limits })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
