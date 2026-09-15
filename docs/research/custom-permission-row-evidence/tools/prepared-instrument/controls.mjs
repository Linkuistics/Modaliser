import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync, renameSync,
  chmodSync, lstatSync, readdirSync, cpSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { prepare, verifyPrepared, outputInventory } from './prepare.mjs';
import { hash } from '../freeze/freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function run(executable, args, root, name) {
  const startedAtMs = Date.now();
  const child = spawnSync(executable, args, { encoding: 'utf8', timeout: 600000, maxBuffer: 16 * 1024 * 1024 });
  const receipt = { executable, args, cwd: process.cwd(), startedAtMs, completedAtMs: Date.now(),
    status: child.status, signal: child.signal, error: child.error?.message ?? null,
    stdout: child.stdout ?? '', stderr: child.stderr ?? '' };
  write(join(root, name + '.json'), receipt);
  assert(!child.error && child.status === 0 && child.signal === null, name + ' failed: ' + receipt.stderr);
  return receipt.stdout;
}
async function controls(root) {
  const scratch = mkdtempSync('/tmp/k242-prepared-controls-');
  const anchor = await prepare(join(scratch, 'candidate'));
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const originalStartupMs = Date.now(), request = { anchor, originalStartupMs };
  write(join(root, 'request.json'), request);
  const consume = () => verifyPrepared(anchor, originalStartupMs);
  const before = consume(); write(join(root, 'before.json'), before);
  const cases = ['actual prepared bundle consumes with unchanged normalized prefix'];
  const prepared = dirname(anchor.path);
  const app = join(prepared, 'work/Modaliser.app');
  const resource = join(app, 'Contents/Info.plist'), executable = join(app, 'Contents/MacOS/Modaliser');
  function rejects(name, change, restore, pattern) {
    try { change(); assert.throws(consume, pattern); cases.push(name); }
    finally { restore(); }
  }
  const original = readFileSync(resource);
  rejects('changed bundle resource refuses', () => writeFileSync(resource, Buffer.concat([original, Buffer.from(' ')])),
    () => writeFileSync(resource, original), /changed/);
  const moved = join(scratch, 'held-plist');
  rejects('missing bundle resource refuses', () => renameSync(resource, moved), () => renameSync(moved, resource), /ENOENT|changed/);
  const extra = join(app, 'Contents/Resources/unenumerated-k242');
  rejects('added bundle resource refuses', () => writeFileSync(extra, 'new dependency'), () => rmSync(extra), /changed/);
  const mode = lstatSync(resource).mode & 0o7777;
  rejects('bundle mode mutation refuses', () => chmodSync(resource, mode ^ 0o100), () => chmodSync(resource, mode), /changed/);
  const binary = readFileSync(executable);
  for (const [name, offset] of [['signature-tail mutation refuses', binary.length - 1], ['executable-prefix mutation refuses', 0]]) {
    const changed = Buffer.from(binary); changed[offset] ^= 1;
    rejects(name, () => writeFileSync(executable, changed), () => writeFileSync(executable, binary), /changed/);
  }
  const metadataSpec = join(prepared, 'prepared.json'), oldSpec = readFileSync(metadataSpec);
  rejects('late undeclared input refuses', () => {
    const spec = parse(metadataSpec); spec.roots.push('/tmp/late-k242-dependency'); writeFileSync(metadataSpec, JSON.stringify(spec));
  }, () => writeFileSync(metadataSpec, oldSpec), /required prepared roots changed/);
  assert.throws(() => verifyPrepared(anchor, anchor.publishedAtMs), /late prepared completion/);
  cases.push('completion at original start refuses');
  const receiptBytes = readFileSync(anchor.path);
  rejects('changed completion refuses', () => writeFileSync(anchor.path, Buffer.concat([receiptBytes, Buffer.from(' ')])),
    () => writeFileSync(anchor.path, receiptBytes), /receipt changed/);
  // Restoring the receipt bytes changes its mtime, so retain its original publication metadata.
  // This scratch-only mutation is tested separately from the immutable final subject below.
  const afterMutation = parse(anchor.path);
  assert.equal(hash(readFileSync(anchor.path)), anchor.sha256);
  // A rewritten completion must remain refused even after its bytes are restored.
  assert.throws(consume, /late prepared completion/);
  cases.push('restored receipt bytes cannot erase late publication');
  write(join(root, 'mutation-request.json'), request);
  write(join(root, 'mutation-completion.json'), afterMutation);
  // Publish a separate untouched actual subject for later consumers; never repair the tested receipt.
  const finalAnchor = await prepare(join(scratch, 'retained'));
  while (Date.now() <= finalAnchor.publishedAtMs) await setTimeout(1);
  const finalRequest = { anchor: finalAnchor, originalStartupMs: Date.now() };
  const after = verifyPrepared(finalAnchor, finalRequest.originalStartupMs);
  assert.deepEqual(after.identity, before.identity, 'separate preparation identity changed');
  write(join(root, 'retained-request.json'), finalRequest);
  write(join(root, 'after.json'), after);
  const unit = run(process.execPath, ['--test', '--test-reporter=tap', join(source, 'check.test.mjs')], root, 'unit-tests');
  const unitCases = unit.split('\n').filter(line => /^(?:not )?ok \d+ - /.test(line));
  assert(unitCases.length > 0 && unitCases.every(line => line.startsWith('ok ') && !/# (SKIP|TODO)/.test(line)));
  cases.push(...unitCases);
  // Copy immutable receipts into VCS-sized evidence; prepared payload stays at its exact scratch path.
  const snapshots = join(root, 'retained-receipts'); mkdirSync(snapshots);
  for (const name of readdirSync(dirname(finalAnchor.path))) if (name !== 'work') {
    cpSync(join(dirname(finalAnchor.path), name), join(snapshots, name), { recursive: true });
  }
  return { cases, request: finalRequest, identity: after.identity };
}
async function generate(root) {
  mkdirSync(root);
  const predecessor = JSON.parse(run(process.execPath, [join(tools, 'load-inventory/controls.mjs'), '--verify', join(tools, 'loads-k238')], root, 'predecessor'));
  const checked = await controls(root);
  write(join(root, 'result.json'), { version: 1, predecessor, checked, outputs: outputInventory(root, 'result.json'),
    completeEnvironment: false, nativeAdmission: false, guestSlotsReserved: 0 });
  return { generated: true, cases: checked.cases, request: checked.request, identity: checked.identity };
}
async function verify(root) {
  const result = parse(join(root, 'result.json'));
  const outputs = outputInventory(root, 'result.json');
  assert.deepEqual(outputs, result.outputs, 'retained controls changed');
  assert.deepEqual(verifyPrepared(result.checked.request.anchor, result.checked.request.originalStartupMs).identity, result.checked.identity);
  const replay = mkdtempSync('/tmp/k242-controls-replay-');
  const predecessor = JSON.parse(run(process.execPath, [join(tools, 'load-inventory/controls.mjs'), '--verify', join(tools, 'loads-k238')], replay, 'predecessor'));
  assert.deepEqual(predecessor, result.predecessor, 'predecessor outcomes changed');
  const repeated = await controls(replay);
  assert.deepEqual(repeated.cases, result.checked.cases, 'per-case replay changed');
  assert.deepEqual(repeated.identity, result.checked.identity, 'actual prepared identity changed');
  const finalOutputs = outputInventory(root, 'result.json');
  assert.deepEqual(finalOutputs, result.outputs, 'retained evidence changed during replay');
  return { revalidated: true, cases: repeated.cases, replay, completeEnvironment: false, nativeAdmission: false };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Prepare and mutation-test offline k203 bundles; no candidate executes.
Usage: node controls.mjs NEW_EVIDENCE_DIRECTORY
       node controls.mjs --verify RETAINED_EVIDENCE_DIRECTORY
Replays k238 and predecessors, then prepares only owned scratch bundles. Every
launcher has a ten-minute cap; partial failures and their scratch roots survive.
Verification never mutates the retained subject; controls use new scratch copies.
The result.json is the external manifest; retain it separately from its outputs.
Exit 0: bounded consistency; 1: refusal; 2: usage. See PREPARED.md.
Example: node controls.mjs /tmp/new-prepared-controls
         node controls.mjs --verify /tmp/new-prepared-controls`);
else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? await verify(resolve(args[1])) : await generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'PREPARED_CONTROLS_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
