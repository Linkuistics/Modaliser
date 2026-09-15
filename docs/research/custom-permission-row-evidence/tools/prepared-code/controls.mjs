import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, renameSync, rmSync,
  chmodSync, lstatSync, readdirSync, cpSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { prepareCode, verifyCode, limits } from './prepare.mjs';
import { outputInventory } from '../prepared-instrument/prepare.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const parse = path => JSON.parse(readFileSync(path));
const write = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
function run(executable, args, root, name, timeout = 1200000) {
  const startedAtMs = Date.now();
  const child = spawnSync(executable, args, { encoding: 'utf8', timeout, maxBuffer: 16 * 1024 * 1024 });
  const receipt = { executable, args, cwd: process.cwd(), startedAtMs, completedAtMs: Date.now(),
    status: child.status, signal: child.signal, error: child.error?.message ?? null,
    stdout: child.stdout ?? '', stderr: child.stderr ?? '' };
  write(join(root, name + '.json'), receipt);
  assert(!child.error && child.status === 0 && child.signal === null, name + ' failed: ' + receipt.stderr);
  return receipt.stdout;
}
async function controls(root) {
  const scratch = mkdtempSync('/tmp/k244-code-controls-');
  const anchor = await prepareCode(join(scratch, 'prepared'));
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const request = { anchor, originalStartupMs: Date.now() };
  write(join(root, 'request.json'), request);
  const consume = () => verifyCode(anchor, request.originalStartupMs);
  const before = consume(); write(join(root, 'before.json'), before);
  const cases = ['complete expanded Code 1.137.0 consumes'];
  const prepared = dirname(anchor.path), app = join(prepared, 'work/Visual Studio Code.app');
  const resource = join(app, 'Contents/Resources/app/package.json');
  function rejects(name, change, restore, pattern = /changed/) {
    try { change(); assert.throws(consume, pattern); cases.push(name); }
    finally { restore(); }
  }
  const bytes = readFileSync(resource);
  rejects('changed Code resource refuses', () => writeFileSync(resource, Buffer.concat([bytes, Buffer.from(' ')])),
    () => writeFileSync(resource, bytes));
  const held = join(scratch, 'held-package');
  rejects('missing Code resource refuses', () => renameSync(resource, held), () => renameSync(held, resource), /ENOENT|changed/);
  const extra = join(app, 'Contents/Resources/unlisted-k244');
  rejects('unenumerated Code resource refuses', () => writeFileSync(extra, 'new dependency'), () => rmSync(extra));
  const mode = lstatSync(resource).mode & 0o7777;
  rejects('changed Code mode refuses', () => chmodSync(resource, mode ^ 0o100), () => chmodSync(resource, mode));
  rejects('changed Code xattr refuses',
    () => run('/usr/bin/xattr', ['-w', 'dev.modaliser.k244', 'changed', resource], root, 'xattr-add', 60000),
    () => run('/usr/bin/xattr', ['-d', 'dev.modaliser.k244', resource], root, 'xattr-remove', 60000));
  const spec = join(prepared, 'prepared.json'), originalSpec = readFileSync(spec);
  rejects('late undeclared Code input refuses', () => {
    const changed = parse(spec); changed.roots.push('/tmp/late-k244'); writeFileSync(spec, JSON.stringify(changed));
  }, () => writeFileSync(spec, originalSpec), /required Code roots changed/);
  assert.throws(() => verifyCode(anchor, anchor.publishedAtMs), /late Code completion/);
  cases.push('Code completion at original start refuses');
  assert.throws(() => verifyCode({ ...anchor, sha256: '0'.repeat(64) }, request.originalStartupMs), /Code completion changed/);
  cases.push('replaced external Code digest refuses');
  const after = consume();
  assert.deepEqual(after.identity, before.identity);
  write(join(root, 'after.json'), after);
  const unit = run(process.execPath, ['--test', '--test-reporter=tap', join(source, 'check.test.mjs')], root, 'unit-tests');
  const unitCases = unit.split('\n').filter(line => /^(?:not )?ok \d+ - /.test(line));
  assert(unitCases.length > 0 && unitCases.every(line => line.startsWith('ok ') && !/# (SKIP|TODO)/.test(line)));
  cases.push(...unitCases);
  const snapshots = join(root, 'prepared-receipts'); mkdirSync(snapshots);
  for (const name of readdirSync(prepared)) if (name !== 'work') cpSync(join(prepared, name), join(snapshots, name), { recursive: true });
  return { request, identity: after.identity, cases };
}
function predecessor(root) {
  return JSON.parse(run(process.execPath, [join(tools, 'prepared-instrument/controls.mjs'), '--verify', join(tools, 'prepared-k242')], root, 'predecessor'));
}
async function generate(root) {
  mkdirSync(root);
  const previous = predecessor(root), checked = await controls(root);
  write(join(root, 'result.json'), { version: 1, predecessorCases: previous.cases, checked,
    outputs: outputInventory(root, 'result.json'), ...limits });
  return { generated: true, checked, ...limits };
}
async function verify(root) {
  const original = parse(join(root, 'result.json'));
  assert.deepEqual(outputInventory(root, 'result.json'), original.outputs, 'retained Code control outputs changed');
  assert.deepEqual(verifyCode(original.checked.request.anchor, original.checked.request.originalStartupMs).identity, original.checked.identity);
  const replay = mkdtempSync('/tmp/k244-code-replay-');
  const previous = predecessor(replay);
  assert.deepEqual(previous.cases, original.predecessorCases, 'predecessor named outcomes changed');
  const repeated = await controls(replay);
  assert.deepEqual(repeated.cases, original.checked.cases, 'Code named outcomes changed');
  assert.deepEqual(repeated.identity, original.checked.identity, 'actual Code identity changed');
  assert.deepEqual(verifyCode(original.checked.request.anchor, original.checked.request.originalStartupMs).identity,
    original.checked.identity, 'retained Code subject changed during replay');
  assert.deepEqual(outputInventory(root, 'result.json'), original.outputs, 'retained evidence changed during replay');
  return { revalidated: true, cases: repeated.cases, identity: repeated.identity, replay, ...limits };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Revalidate k242 and consume actual expanded Code resources with mutation controls.
Usage: node controls.mjs NEW_EVIDENCE_DIRECTORY
       node controls.mjs --verify RETAINED_EVIDENCE_DIRECTORY
Every replay makes a new scratch subject, preserving the retained one. All child
launchers have a twenty-minute cap; direct metadata readers retain k234 bounds.
Creation is exclusive and preserves failures. Payload stays at request.json's
exact scratch path; prepared-receipts retains its metadata in VCS. result.json
is the external output manifest and must be retained separately. No Code launch,
guest allocation or native admission. Exit 0: consistency; 1: refusal; 2: usage.
Examples: node controls.mjs /tmp/new-code-controls
          node controls.mjs --verify /tmp/new-code-controls
See CODE.md for exact scope and original-condition crosswalk.`);
else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? await verify(resolve(args[1])) : await generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'CODE_CONTROLS_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
