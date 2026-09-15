import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, realpathSync, existsSync, rmdirSync, lstatSync } from 'node:fs';
import { resolve, join, basename, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createLinkFreeze, verifyLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';
import { inventoryGolden, inspectObservation, plist, binaries, source, requiredRoots, outputInventory, verifyGolden, withOwnedAttachment } from './check.mjs';

const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const laterThan = async time => { while (Date.now() <= time) await setTimeout(1); };
function run(executable, args, environment = {}) {
  const startedAtMs = Date.now();
  const child = spawnSync(executable, args, { env: { ...process.env, ...environment }, encoding: 'utf8', timeout: 60000, maxBuffer: 32 * 1024 * 1024 });
  return { executable, args, environment, startedAtMs, endedAtMs: Date.now(), status: child.status, signal: child.signal,
    error: child.error?.message ?? null, stdout: child.stdout ?? '', stderr: child.stderr ?? '' };
}
function passed(result) { assert(result.status === 0 && result.signal === null && !result.error, 'command failed: ' + JSON.stringify(result)); return result; }
function prerequisite() {
  return run(process.execPath, [join(dirname(source), 'reference-inventory/controls.mjs'), '--verify', join(dirname(source), 'reference-inventory-k226')]);
}
function tests() { return run(process.execPath, ['--test', '--test-reporter=tap', join(source, 'check.test.mjs')]); }
const cases = result => result.stdout.split('\n').filter(line => /^(?:not )?ok \d+ - /.test(line));

async function capture(root, out) {
  assert.equal(process.platform, 'darwin', 'read-only capture requires macOS');
  root = resolve(root); out = resolve(out);
  assert.equal(realpathSync.native(root), root, 'canonical golden root required');
  assert.equal(basename(dirname(root)), 'vms', 'golden must be a local Tart vms directory');
  assert(!out.startsWith(root + '/') && out !== root, 'outputs must be outside golden');
  mkdirSync(out);
  out = realpathSync.native(out);
  const predecessor = prerequisite(); write(join(out, 'predecessor.json'), predecessor); passed(predecessor);
  write(join(out, 'plan.json'), { version: 1, roots: requiredRoots(), exclusions: [] });
  const freeze = createLinkFreeze(join(out, 'plan.json'), join(out, 'freeze'));
  await laterThan(freeze.publishedAtMs);
  const startedAtMs = Date.now();
  const checks = tests(); write(join(out, 'tests.json'), checks); passed(checks);
  assert(cases(checks).length > 0 && cases(checks).every(c => c.startsWith('ok ')), 'missing passing controls');
  const name = basename(root), mountRoot = realpathSync.native(mkdtempSync(join(tmpdir(), 'golden-readonly-')));
  const observation = { name, mountRoot, commands: [] };
  const record = result => {
    write(join(out, `command-${observation.commands.length}.json`), result);
    observation.commands.push(result); return passed(result);
  };
  const command = (tool, args) => record({ tool, ...run(binaries[tool], args,
    tool === 'tart' ? { TART_HOME: dirname(dirname(root)) } : {}) });
  let detached = false, attachedAttempted = false, before, after;
  try {
    const stopped = JSON.parse(command('tart', ['get', name, '--format', 'json']).stdout);
    assert(stopped.Running === false && stopped.State === 'stopped', 'golden running');
    before = await inventoryGolden(root); write(join(out, 'before.json'), before);
    // Installed hdiutil(1): -readonly forces the backing image read-only;
    // -noautofsck/-noautoopen/-nobrowse prevent repair and Finder interaction.
    attachedAttempted = true;
    const attachment = { tool: 'hdiutil', ...run(binaries.hdiutil, ['attach', '-readonly', '-nobrowse', '-noautoopen', '-noautofsck', '-mountroot', mountRoot, '-plist', join(root, 'disk.img')]) };
    withOwnedAttachment(attachment, record, entities => {
      const systems = entities.filter(e => typeof e['mount-point'] === 'string' &&
        e['mount-point'].startsWith(mountRoot + '/') && existsSync(join(e['mount-point'], 'System/Library/CoreServices/SystemVersion.plist')));
      assert.equal(systems.length, 1, 'unique mounted OS SystemVersion required');
      const mount = systems[0]['mount-point'];
      const info = plist(command('diskutil', ['info', '-plist', mount]).stdout);
      assert(info.Writable === false && info.WritableMedia === false && info.WritableVolume === false, 'writable mount refused');
      command('plutil', ['-convert', 'json', '-o', '-', join(mount, 'System/Library/CoreServices/SystemVersion.plist')]);
    }, ownedDisk => {
      const cleanup = { tool: 'hdiutil', ...run(binaries.hdiutil, ['detach', ownedDisk]) };
      detached = cleanup.status === 0 && cleanup.signal === null && !cleanup.error;
      record(cleanup);
    });
    after = await inventoryGolden(root); write(join(out, 'after.json'), after);
    command('tart', ['get', name, '--format', 'json']);
    assert.deepEqual(after, before, 'golden bytes changed during observation');
    inspectObservation(observation, before);
  } finally {
    if (detached || !attachedAttempted) rmdirSync(mountRoot);
  }
  verifyLinkFreeze(freeze.path, freeze.sha256, startedAtMs, freeze.publishedAtMs);
  const path = join(out, 'completed.json');
  write(path, { version: 1, mode: 'read-only-native', startedAtMs, freeze, before, after, observation,
    outputs: outputInventory(out), completeEnvironment: false, nativeAdmission: false, nativeQualification: false });
  return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
}

async function verify(requestPath) {
  const { anchor, originalStartupMs: startup } = JSON.parse(readFileSync(requestPath)), out = dirname(anchor.path);
  const before = await verifyGolden(anchor, startup);
  const predecessor = passed(prerequisite()), checks = passed(tests());
  const retainedPredecessor = JSON.parse(readFileSync(join(out, 'predecessor.json')));
  assert.equal(predecessor.stdout, retainedPredecessor.stdout, 'predecessor replay changed');
  assert.deepEqual(cases(checks), cases(JSON.parse(readFileSync(join(out, 'tests.json')))), 'per-case replay changed');
  assert.deepEqual(await verifyGolden(anchor, startup), before, 'replay inputs changed');
  return { revalidated: true, cases: cases(checks).length, ...before };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Capture or revalidate stopped macOS golden identity without starting a guest.
Usage: node capture.mjs GOLDEN_DIRECTORY NEW_OUTPUT_DIRECTORY
       node capture.mjs --verify REQUEST.json
Creation is exclusive and retains partial failures. Uses one owned read-only
disk attachment, detaches it, reads every disk byte before/after, runs synthetic
controls and revalidates k226. stdout returns an external anchor: save it OUTSIDE
the output directory. REQUEST contains that anchor and originalStartupMs (the
original consuming start, after publication). Revalidation reads files without
mounting or allocating. Never replace the original start with a retry's time.
Exit 0: bounded consistency; 1: refusal; 2: usage. Errors and data are JSON.
Examples: node capture.mjs ~/.tart/vms/testanyware-golden-macos-tahoe /tmp/new-golden
          node capture.mjs --verify /tmp/golden-verification-request.json
No native admission, deployed closure, boot attestation or metadata-completeness
claim follows. A failed detach remains an explicit cleanup limit in the receipt.`);
else if (args.length === 2) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? await verify(resolve(args[1])) : await capture(args[0], args[1]))); }
  catch (error) { console.error(JSON.stringify({ code: 'GOLDEN_CAPTURE_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
