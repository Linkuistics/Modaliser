import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, realpathSync, rmSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout } from 'node:timers/promises';
import { fixture } from './check.test.mjs';
import { verifyRequest, requiredRoots } from './receipt.mjs';
import { inventoryGolden, outputInventory, requiredRoots as goldenRoots } from '../golden-inventory/check.mjs';
import { createLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';

const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
const later = async time => { while (Date.now() <= time) await setTimeout(1); return Date.now(); };
async function subject(t, omitRoot = false, beforePublication = () => {}) {
  const base = realpathSync.native(mkdtempSync(join(tmpdir(), 'snapshot-consumer-')));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const golden = join(base, 'vms/testanyware-golden-macos-fixture'), baseline = join(base, 'baseline'), out = join(base, 'receipt');
  mkdirSync(golden, { recursive: true }); mkdirSync(baseline); mkdirSync(out);
  write(join(golden, 'config.json'), { os: 'darwin', arch: 'arm64', diskFormat: 'raw', display: { width: 1024, height: 768 } });
  writeFileSync(join(golden, 'disk.img'), 'disk'); writeFileSync(join(golden, 'nvram.bin'), 'nvram');
  const before = await inventoryGolden(golden), observation = fixture();
  observation.commands[1].args[8] = join(golden, 'disk.img');
  for (const i of [0, 11]) observation.commands[i].environment.TART_HOME = base;
  write(join(baseline, 'plan.json'), { version: 1, roots: goldenRoots(), exclusions: [] });
  const f = createLinkFreeze(join(baseline, 'plan.json'), join(baseline, 'freeze'));
  const start = await later(f.publishedAtMs);
  const oldObservation = { name: 'testanyware-golden-macos-fixture', mountRoot: observation.mountRoot,
    commands: [0, 1, 2, 5, 10, 11].map(i => observation.commands[i]) };
  write(join(baseline, 'completed.json'), { version: 1, mode: 'synthetic', startedAtMs: start, freeze: f,
    before, after: before, observation: oldObservation, outputs: outputInventory(baseline) });
  const oldAnchor = { path: join(baseline, 'completed.json'), sha256: hash(readFileSync(join(baseline, 'completed.json'))), publishedAtMs: Date.now() + 1 };
  const goldenRequest = { anchor: oldAnchor, originalStartupMs: await later(oldAnchor.publishedAtMs) };
  const requestPath = join(base, 'golden-request.json'); write(requestPath, goldenRequest);
  const roots = requiredRoots(requestPath);
  write(join(out, 'plan.json'), { version: 1, roots: omitRoot ? roots.slice(1) : roots, exclusions: [] });
  const freeze = createLinkFreeze(join(out, 'plan.json'), join(out, 'freeze'));
  const startedAtMs = await later(freeze.publishedAtMs);
  const binaries = { tart: '/opt/homebrew/bin/tart', hdiutil: '/usr/bin/hdiutil', diskutil: '/usr/sbin/diskutil',
    plutil: '/usr/bin/plutil', mount_apfs: '/sbin/mount_apfs', mount: '/sbin/mount', umount: '/sbin/umount' };
  for (const c of observation.commands) { c.executable = binaries[c.tool]; c.startedAtMs = startedAtMs; c.endedAtMs = startedAtMs; }
  const receipt = { version: 1, mode: 'synthetic', goldenRequestPath: requestPath, freeze, startedAtMs,
    completedAtMs: Date.now(), before, after: before, observation, outputs: {} };
  write(join(out, 'before.json'), before); write(join(out, 'after.json'), before);
  observation.commands.forEach((c, i) => write(join(out, `command-${i}.json`), c));
  beforePublication(receipt, out);
  // Include directory membership as well as files; expected values are independent
  // of the production inventory helper.
  function inventory(path, prefix = '') {
    const files = {};
    for (const [key, digest] of Object.entries(outputInventory(path))) files[prefix + key] = { kind: 'file', sha256: digest };
    const { readdirSync, lstatSync } = fs;
    function dirs(p, key = '') {
      for (const name of readdirSync(p)) if (lstatSync(join(p, name)).isDirectory()) {
        files[key + name] = { kind: 'directory' }; dirs(join(p, name), key + name + '/');
      }
    }
    dirs(path); return files;
  }
  receipt.outputs = inventory(out);
  const path = join(out, 'completed.json'); write(path, receipt);
  const anchor = { path, sha256: hash(readFileSync(path)), publishedAtMs: Date.now() + 1 };
  const request = { anchor, originalStartupMs: await later(anchor.publishedAtMs) };
  return { request, golden, out, receipt, requestPath };
}
import * as fs from 'node:fs';

test('completed consumer binds the original golden and snapshot observation', async t => {
  const s = await subject(t), result = await verifyRequest(s.request);
  assert.equal(result.consistent, true); assert.equal(result.mode, 'synthetic');
  assert.equal(result.osBuild, '25F71'); assert.equal(result.bootSelectionVerified, false);
});
for (const [name, mutate] of [
  ['changed golden bytes', s => writeFileSync(join(s.golden, 'disk.img'), 'changed')],
  ['missing golden bytes', s => unlinkSync(join(s.golden, 'nvram.bin'))],
  ['unenumerated golden file', s => writeFileSync(join(s.golden, 'extra'), 'added')],
  ['changed completed receipt', s => write(s.request.anchor.path, {})],
  ['added output file', s => write(join(s.out, 'extra.json'), {})],
  ['added empty output directory', s => mkdirSync(join(s.out, 'empty'))],
  ['late completion', s => { s.request.originalStartupMs = s.request.anchor.publishedAtMs; }],
  ['noninteger consuming time', s => { s.request.originalStartupMs += 0.5; }],
  ['unknown request field', s => { s.request.bootSelectionVerified = true; }],
  ['renewed original golden request', s => { const r = JSON.parse(readFileSync(s.requestPath)); r.originalStartupMs++; write(s.requestPath, r); }],
]) test('completed consumer refuses ' + name, async t => {
  const s = await subject(t); mutate(s); await assert.rejects(verifyRequest(s.request));
});
test('self-consistent omitted tool root refuses', async t => {
  const s = await subject(t, true); await assert.rejects(verifyRequest(s.request), /tool roots/);
});
for (const [name, mutate] of [
  ['missing raw command', (_r, out) => unlinkSync(join(out, 'command-8.json'))],
  ['contradictory raw command', (_r, out) => write(join(out, 'command-8.json'), { status: 1 })],
  ['missing raw before inventory', (_r, out) => unlinkSync(join(out, 'before.json'))],
  ['contradictory raw after inventory', (_r, out) => write(join(out, 'after.json'), {})],
]) test('self-consistent retained evidence refuses ' + name, async t => {
  const s = await subject(t, false, mutate); await assert.rejects(verifyRequest(s.request));
});
