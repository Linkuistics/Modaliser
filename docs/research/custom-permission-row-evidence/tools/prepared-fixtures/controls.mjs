import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, renameSync, rmSync,
  chmodSync, lstatSync, readdirSync, cpSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { prepareFixtures, verifyFixtures, limits, run } from './prepare.mjs';
import { outputInventory } from '../prepared-instrument/prepare.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function child(args, root, name, timeout = 1200000) {
  const startedAtMs = Date.now(), result = spawnSync(process.execPath, args,
    { encoding: 'utf8', timeout, maxBuffer: 16 * 1024 * 1024 });
  const receipt = { executable: process.execPath, args, cwd: process.cwd(), startedAtMs, completedAtMs: Date.now(),
    status: result.status, signal: result.signal, error: result.error?.message ?? null,
    stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
  write(join(root, name + '.json'), receipt);
  assert(!result.error && result.status === 0 && result.signal === null, name + ' refused: ' + receipt.stderr);
  return receipt.stdout;
}
async function controls(root) {
  const scratch = mkdtempSync('/tmp/k246-fixture-controls-');
  const anchor = await prepareFixtures(join(scratch, 'prepared'));
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const request = { anchor, originalStartupMs: Date.now() };
  write(join(root, 'request.json'), request);
  const consume = () => verifyFixtures(anchor, request.originalStartupMs);
  const before = consume(); write(join(root, 'before.json'), before);
  const cases = ['complete prepared fixtures consume'];
  const prepared = dirname(anchor.path), work = join(prepared, 'work');
  const resource = join(work, 'tmp/k141-profile/User/settings.json');
  function rejects(name, change, restore, pattern = /changed/) {
    try { change(); assert.throws(consume, pattern); cases.push(name); }
    finally { restore(); }
  }
  const bytes = readFileSync(resource);
  rejects('changed profile refuses', () => writeFileSync(resource, Buffer.concat([bytes, Buffer.from(' ')])),
    () => writeFileSync(resource, bytes));
  const held = join(scratch, 'held-profile');
  rejects('missing profile refuses', () => renameSync(resource, held), () => renameSync(held, resource), /ENOENT|changed/);
  const extra = join(work, 'tmp/unlisted-k246');
  rejects('unenumerated fixture refuses', () => writeFileSync(extra, 'extra'), () => rmSync(extra));
  const companion = join(work, 'tmp/k141-extensions/antony.modaliser-companion-dev/package.json');
  const companionBytes = readFileSync(companion);
  rejects('changed companion resource refuses', () => writeFileSync(companion, '{}'), () => writeFileSync(companion, companionBytes));
  const mode = lstatSync(resource).mode & 0o7777;
  rejects('changed profile mode refuses', () => chmodSync(resource, mode ^ 0o100), () => chmodSync(resource, mode));
  const commands = [];
  rejects('changed profile xattr refuses',
    () => run('/usr/bin/xattr', ['-w', 'dev.modaliser.k246', 'changed', resource], root, commands),
    () => run('/usr/bin/xattr', ['-d', 'dev.modaliser.k246', resource], root, commands));
  write(join(root, 'mutation-commands.json'), commands);
  const spec = join(prepared, 'prepared.json'), originalSpec = readFileSync(spec);
  rejects('late undeclared fixture root refuses', () => {
    const changed = parse(spec); changed.roots.push('/tmp/late-k246'); writeFileSync(spec, JSON.stringify(changed));
  }, () => writeFileSync(spec, originalSpec), /required fixture roots changed/);
  assert.throws(() => verifyFixtures(anchor, anchor.publishedAtMs), /late fixture completion/);
  cases.push('fixture completion at original start refuses');
  assert.throws(() => verifyFixtures({ ...anchor, sha256: '0'.repeat(64) }, request.originalStartupMs), /fixture completion changed/);
  cases.push('replaced external fixture digest refuses');
  const after = consume(); assert.deepEqual(after.identity, before.identity);
  write(join(root, 'after.json'), after);
  const unit = child(['--test', '--test-reporter=tap', join(source, 'recipe.test.mjs')], root, 'unit-tests');
  const unitCases = unit.split('\n').filter(line => /^(?:not )?ok \d+ - /.test(line));
  assert(unitCases.length > 0 && unitCases.every(line => line.startsWith('ok ') && !/# (SKIP|TODO)/.test(line)));
  cases.push(...unitCases);
  const snapshots = join(root, 'prepared-receipts'); mkdirSync(snapshots);
  for (const name of readdirSync(prepared)) if (name !== 'work') cpSync(join(prepared, name), join(snapshots, name), { recursive: true });
  return { request, identity: after.identity, cases };
}
function predecessor(root) {
  return JSON.parse(child([join(tools, 'prepared-code/controls.mjs'), '--verify', join(tools, 'code-k244')], root, 'predecessor'));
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
  assert.deepEqual(outputInventory(root, 'result.json'), original.outputs, 'retained fixture outputs changed');
  assert.deepEqual(verifyFixtures(original.checked.request.anchor, original.checked.request.originalStartupMs).identity, original.checked.identity);
  const replay = mkdtempSync('/tmp/k246-fixture-replay-');
  const previous = predecessor(replay);
  assert.deepEqual(previous.cases, original.predecessorCases, 'predecessor named outcomes changed');
  const repeated = await controls(replay);
  assert.deepEqual(repeated.cases, original.checked.cases, 'fixture named outcomes changed');
  assert.deepEqual(repeated.identity, original.checked.identity, 'fixture identity changed');
  assert.deepEqual(verifyFixtures(original.checked.request.anchor, original.checked.request.originalStartupMs).identity, original.checked.identity);
  assert.deepEqual(outputInventory(root, 'result.json'), original.outputs, 'retained fixture evidence changed during replay');
  return { revalidated: true, cases: repeated.cases, identity: repeated.identity, replay, ...limits };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Revalidate k244/k242 and exercise the actual prepared fixture consumer.
Usage: node controls.mjs NEW_EVIDENCE_DIRECTORY
       node controls.mjs --verify RETAINED_EVIDENCE_DIRECTORY
Each replay prepares a separate scratch mutation subject, preserving retained
inputs. Predecessor launchers have a twenty-minute cap; metadata reader bounds
remain unchanged. Creation is exclusive and partial failures remain as evidence.
No fixture execution, application launch, guest allocation or native admission.
Preserve result.json separately as the external manifest. See FIXTURES.md.
Exit 0: consistency; 1: refusal; 2: usage.
Examples: node controls.mjs /tmp/new-fixture-controls
          node controls.mjs --verify /tmp/new-fixture-controls`);
else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? await verify(resolve(args[1])) : await generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'FIXTURE_CONTROLS_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
