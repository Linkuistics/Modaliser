import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, renameSync, rmSync,
  chmodSync, lstatSync, readdirSync, cpSync, symlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { prepareObservers, verifyObservers, limits } from './prepare.mjs';
import { outputInventory } from '../prepared-instrument/prepare.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function command(executable, args, root, name, timeout = 1200000) {
  const env = { PATH: '/usr/bin:/bin', LANG: 'C' }, cwd = resolve(tools, '../../../..');
  const startedAtMs = Date.now(), result = spawnSync(executable, args,
    { cwd, env, encoding: 'utf8', timeout, maxBuffer: 16 * 1024 * 1024 });
  write(join(root, name + '.json'), { executable, args, cwd, env, startedAtMs, completedAtMs: Date.now(),
    status: result.status, signal: result.signal, error: result.error?.message ?? null,
    stdout: result.stdout ?? '', stderr: result.stderr ?? '' });
  assert(!result.error && result.status === 0 && result.signal === null, name + ' refused: ' + result.stderr);
  return result.stdout;
}
function predecessors(root) {
  const observations = {};
  for (const [name, script, retained] of [
    ['capture', 'helper-capture/check.mjs', 'helper-capture-k218'],
    ['composition', 'composition/check.mjs', 'composition-k213'],
    ['lifecycle', 'lifecycle/controls.mjs', 'lifecycle-k220'],
  ]) {
    const result = JSON.parse(command(process.execPath, [join(tools, script), '--verify', join(tools, retained)], root, name));
    assert.equal(result.nativeAdmission, false);
    // Capture replay returns a fresh scratch path; all semantic outcomes repeat.
    const { root: scratch, ...stable } = result;
    observations[name] = stable;
  }
  return observations;
}
async function controls(root) {
  const scratch = mkdtempSync('/tmp/k250-observer-controls-');
  const anchor = await prepareObservers(join(scratch, 'prepared'));
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const request = { anchor, originalStartupMs: Date.now() };
  write(join(root, 'request.json'), request);
  const consume = () => verifyObservers(anchor, request.originalStartupMs);
  const before = consume(); write(join(root, 'before.json'), before);
  const cases = ['complete prepared observers consume'];
  const prepared = dirname(anchor.path), work = join(prepared, 'work');
  function rejects(name, change, restore, pattern = /changed/) {
    try { change(); assert.throws(consume, pattern); cases.push(name); }
    finally { restore(); }
  }
  for (const [name, replacement] of [
    ['helper-capture/helper.mjs', readFileSync(join(tools, 'helper.mjs'))],
    ['composition/settings-helper.mjs', readFileSync(join(tools, 'settings-helper.mjs'))],
    ['bin/SettingsAX', Buffer.from('wrong native helper')],
    ['bin/monitor', Buffer.from('wrong monitor')],
    ['archive/oracles/causal-oracle.mjs', Buffer.from('// omitted oracle')],
  ]) {
    const target = join(work, name), bytes = readFileSync(target);
    rejects('substitution refuses: ' + name, () => writeFileSync(target, replacement), () => writeFileSync(target, bytes));
  }
  for (const name of ['native-receipt.mjs', 'bin/monitor', 'archive/oracles/witness-oracle.mjs']) {
    const target = join(work, name), held = join(scratch, 'held');
    rejects('missing resource refuses: ' + name, () => renameSync(target, held), () => renameSync(held, target), /ENOENT|changed/);
  }
  const extra = join(work, 'extra');
  rejects('unenumerated observer refuses', () => writeFileSync(extra, 'extra'), () => rmSync(extra));
  const target = join(work, 'bin/monitor'), mode = lstatSync(target).mode & 0o7777;
  rejects('changed executable mode refuses', () => chmodSync(target, 0o644), () => chmodSync(target, mode));
  rejects('changed observer xattr refuses',
    () => command('/usr/bin/xattr', ['-w', 'dev.modaliser.k250', 'changed', target], root, 'xattr-add', 60000),
    () => command('/usr/bin/xattr', ['-d', 'dev.modaliser.k250', target], root, 'xattr-remove', 60000));
  const helper = join(work, 'helper-capture/helper.mjs'), held = join(scratch, 'held-link');
  rejects('same-byte external link refuses', () => {
    renameSync(helper, held); symlinkSync(join(tools, 'helper-capture/helper.mjs'), helper);
  }, () => { rmSync(helper); renameSync(held, helper); });
  const spec = join(prepared, 'prepared.json'), originalSpec = readFileSync(spec);
  rejects('late undeclared observer root refuses', () => {
    const changed = parse(spec); changed.roots.push('/tmp/late-k250'); writeFileSync(spec, JSON.stringify(changed));
  }, () => writeFileSync(spec, originalSpec), /required observer roots changed/);
  assert.throws(() => verifyObservers(anchor, anchor.publishedAtMs), /late observer completion/);
  cases.push('completion at original startup refuses');
  assert.throws(() => verifyObservers({ ...anchor, sha256: '0'.repeat(64) }, request.originalStartupMs), /observer completion changed/);
  cases.push('replaced external observer digest refuses');
  await assert.rejects(prepareObservers(prepared), /EEXIST/);
  cases.push('existing prepared subject refuses overwrite');
  // Help paths load the actual copied ESM graph but return before any native call.
  for (const [name, pattern] of [['helper-capture/helper.mjs', /Guest-only Settings semantic helper/],
    ['lifecycle/record.mjs', /Archive lifecycle JSONL/], ['lifecycle/check.mjs', /Check composed lifecycle/]]) {
    assert.match(command(process.execPath, [join(work, name), '--help'], root, 'load-' + name.replaceAll('/', '-'), 60000), pattern);
    cases.push('prepared local modules load: ' + name);
  }
  const after = consume(); assert.deepEqual(after.identity, before.identity);
  write(join(root, 'after.json'), after);
  const snapshots = join(root, 'prepared-receipts'); mkdirSync(snapshots);
  for (const name of readdirSync(prepared)) if (name !== 'work') cpSync(join(prepared, name), join(snapshots, name), { recursive: true });
  return { request, identity: after.identity, cases };
}
async function generate(root) {
  mkdirSync(root);
  const predecessorResults = predecessors(root), checked = await controls(root);
  write(join(root, 'result.json'), { version: 1, predecessorResults, checked,
    outputs: outputInventory(root, 'result.json'), ...limits });
  return { generated: true, checked, ...limits };
}
async function verify(root) {
  const original = parse(join(root, 'result.json'));
  assert.deepEqual(outputInventory(root, 'result.json'), original.outputs, 'retained observer outputs changed');
  assert.deepEqual(verifyObservers(original.checked.request.anchor, original.checked.request.originalStartupMs).identity, original.checked.identity);
  const replay = mkdtempSync('/tmp/k250-observer-replay-');
  assert.deepEqual(predecessors(replay), original.predecessorResults, 'predecessor named outcomes changed');
  const repeated = await controls(replay);
  assert.deepEqual(repeated.cases, original.checked.cases, 'observer named outcomes changed');
  assert.deepEqual(repeated.identity, original.checked.identity, 'observer identity changed');
  assert.deepEqual(verifyObservers(original.checked.request.anchor, original.checked.request.originalStartupMs).identity, original.checked.identity);
  assert.deepEqual(outputInventory(root, 'result.json'), original.outputs, 'retained observer evidence changed during replay');
  return { revalidated: true, cases: repeated.cases, identity: repeated.identity, replay, ...limits };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Revalidate k218/k213/k220 and exercise the actual prepared observer consumer.
Usage: node controls.mjs NEW_EVIDENCE_DIRECTORY
       node controls.mjs --verify RETAINED_EVIDENCE_DIRECTORY
Each replay prepares a separate scratch mutation subject, preserving retained
inputs. The k246/k244/k242 replay is separate: use FIXTURES.md's exact command.
Predecessor launchers have a twenty-minute cap; help and xattr commands one minute;
metadata reader bounds remain unchanged. Exclusive creation preserves failures.
Native helper/monitor never execute here; their original replay tools are inert.
No guest, slot, permission, native action or admission. Preserve result.json as a
separate trusted external manifest. See OBSERVERS.md for scope and exclusions.
Exit 0: consistency; 1: refusal; 2: usage.
Examples: node controls.mjs /tmp/new-observer-controls
          node controls.mjs --verify /tmp/new-observer-controls`);
else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? await verify(resolve(args[1])) : await generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'OBSERVER_CONTROLS_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
