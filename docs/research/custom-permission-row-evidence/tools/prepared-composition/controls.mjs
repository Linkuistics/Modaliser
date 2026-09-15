import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, renameSync, rmSync,
  chmodSync, lstatSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createComposition, verifyComposition, validateSpec, limits } from './check.mjs';
import { prepareObservers } from '../prepared-observers/prepare.mjs';
import { outputInventory } from '../prepared-instrument/prepare.mjs';
import { hash } from '../freeze/freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const requestPaths = { observers: 'observers-k250/request.json', fixtures: 'fixtures-k246/request.json',
  code: 'code-k244/request.json', instrument: 'prepared-k242/retained-request.json' };
const originalSpec = () => ({ version: 1, resources: Object.fromEntries(
  Object.entries(requestPaths).map(([name, path]) => [name, parse(join(tools, path))])) });
const inputDigests = () => Object.fromEntries([...Object.values(requestPaths).map(path => join(tools, path)),
  ...['check.mjs', 'check.test.mjs', 'controls.mjs', 'COMPOSITION.md'].map(path => join(source, path))]
  .map(path => [path, hash(readFileSync(path))]));
async function requestFor(anchor) {
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  return { anchor, originalStartupMs: Date.now() };
}
function command(script, retained, root, name) {
  const executable = process.execPath, args = [join(tools, script), '--verify', join(tools, retained)];
  const cwd = resolve(tools, '../../../..'), env = { PATH: '/usr/bin:/bin', LANG: 'C' }, startedAtMs = Date.now();
  const result = spawnSync(executable, args, { cwd, env, encoding: 'utf8', timeout: 1200000, maxBuffer: 16 * 1024 * 1024 });
  write(join(root, name + '.json'), { executable, args, cwd, env, startedAtMs, completedAtMs: Date.now(),
    status: result.status, signal: result.signal, error: result.error?.message ?? null,
    stdout: result.stdout ?? '', stderr: result.stderr ?? '' });
  assert(!result.error && result.status === 0 && result.signal === null, name + ' replay refused: ' + result.stderr);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.revalidated, true); assert.equal(parsed.nativeAdmission, false);
  return { cases: parsed.cases, identity: parsed.identity };
}
function predecessors(root) {
  return {
    observers: command('prepared-observers/controls.mjs', 'observers-k250', root, 'observer-predecessors'),
    fixtures: command('prepared-fixtures/controls.mjs', 'fixtures-k246', root, 'fixture-predecessors'),
  };
}
async function controls(root) {
  const scratch = realpathSync.native(mkdtempSync('/tmp/k252-composition-controls-'));
  const original = originalSpec(), originalPath = join(scratch, 'original-resources.json');
  write(originalPath, original);
  const retainedRequest = await requestFor(await createComposition(originalPath, join(scratch, 'retained')));
  const before = verifyComposition(retainedRequest.anchor, retainedRequest.originalStartupMs);
  write(join(root, 'retained-request.json'), retainedRequest);
  write(join(root, 'before.json'), before);
  const cases = ['all four original prepared resources consume together'];

  // Only this newly owned observer payload is mutated; original resources remain untouched.
  const spec = originalSpec(); spec.resources.observers = await requestFor(await prepareObservers(join(scratch, 'observers')));
  const specPath = join(scratch, 'resources.json'); write(specPath, spec);
  const request = await requestFor(await createComposition(specPath, join(scratch, 'composition')));
  write(join(root, 'mutation-request.json'), request);
  const consume = () => verifyComposition(request.anchor, request.originalStartupMs);
  assert.deepEqual(consume().identity, before.identity);
  cases.push('independent owned observer composes with retained resource identities');
  const work = join(dirname(spec.resources.observers.anchor.path), 'work');
  function rejects(name, change, restore, pattern = /changed|ENOENT/) {
    try { change(); assert.throws(consume, pattern); cases.push(name); }
    finally { restore(); }
  }
  const helper = join(work, 'helper-capture/helper.mjs'), bytes = readFileSync(helper);
  rejects('actual old helper substitution refuses', () => writeFileSync(helper, readFileSync(join(tools, 'helper.mjs'))),
    () => writeFileSync(helper, bytes));
  const monitor = join(work, 'bin/monitor'), held = join(scratch, 'held-monitor');
  rejects('actual missing monitor refuses', () => renameSync(monitor, held), () => renameSync(held, monitor));
  const extra = join(work, 'unenumerated');
  rejects('actual unenumerated observer refuses', () => writeFileSync(extra, 'extra'), () => rmSync(extra));
  const mode = lstatSync(monitor).mode & 0o7777;
  rejects('actual executable metadata change refuses', () => chmodSync(monitor, 0o644), () => chmodSync(monitor, mode));
  const originalBytes = readFileSync(specPath);
  for (const name of Object.keys(spec.resources)) {
    const changed = structuredClone(spec); delete changed.resources[name];
    rejects('missing resource request refuses: ' + name, () => writeFileSync(specPath, JSON.stringify(changed)),
      () => writeFileSync(specPath, originalBytes), /exactly/);
  }
  const added = structuredClone(spec); added.resources.runtime = added.resources.code;
  rejects('unenumerated resource request refuses', () => writeFileSync(specPath, JSON.stringify(added)),
    () => writeFileSync(specPath, originalBytes), /exactly/);
  const replaced = structuredClone(spec); replaced.resources.code = replaced.resources.instrument;
  rejects('substituted resource request refuses', () => writeFileSync(specPath, JSON.stringify(replaced)),
    () => writeFileSync(specPath, originalBytes), /distinct/);
  const late = structuredClone(spec); late.resources.observers.originalStartupMs = late.resources.observers.anchor.publishedAtMs;
  rejects('resource completion at original start refuses', () => writeFileSync(specPath, JSON.stringify(late)),
    () => writeFileSync(specPath, originalBytes), /time/);
  assert.throws(() => verifyComposition(request.anchor, request.anchor.publishedAtMs), /late/);
  cases.push('composition completion at original start refuses');
  assert.throws(() => verifyComposition({ ...request.anchor, sha256: '0'.repeat(64) }, request.originalStartupMs), /changed/);
  cases.push('changed external composition anchor refuses');
  const extraReceipt = join(dirname(request.anchor.path), 'late.json');
  rejects('late composition output refuses', () => writeFileSync(extraReceipt, '{}'), () => rmSync(extraReceipt), /membership/);
  await assert.rejects(createComposition(specPath, dirname(request.anchor.path)), /EEXIST/);
  cases.push('existing composition refuses overwrite');
  validateSpec(spec);
  assert.deepEqual(consume().identity, before.identity);
  const after = verifyComposition(retainedRequest.anchor, retainedRequest.originalStartupMs);
  assert.deepEqual(after.identity, before.identity); write(join(root, 'after.json'), after);
  return { retainedRequest, mutationRequest: request, identity: after.identity, cases };
}
async function generate(root) {
  mkdirSync(root);
  const before = inputDigests(); write(join(root, 'inputs-before.json'), before);
  const predecessorResults = predecessors(root), checked = await controls(root);
  const after = inputDigests(); assert.deepEqual(after, before); write(join(root, 'inputs-after.json'), after);
  write(join(root, 'result.json'), { version: 1, checked, predecessorResults,
    outputs: outputInventory(root, 'result.json'), ...limits });
  return { generated: true, cases: checked.cases, ...limits };
}
async function verify(root) {
  const original = parse(join(root, 'result.json'));
  const check = () => {
    assert.deepEqual(outputInventory(root, 'result.json'), original.outputs, 'retained composition evidence changed');
    assert.deepEqual(inputDigests(), parse(join(root, 'inputs-before.json')), 'composition inputs changed');
    assert.deepEqual(parse(join(root, 'inputs-before.json')), parse(join(root, 'inputs-after.json')));
    for (const request of [original.checked.retainedRequest, original.checked.mutationRequest])
      assert.deepEqual(verifyComposition(request.anchor, request.originalStartupMs).identity, original.checked.identity);
  };
  check();
  const replay = mkdtempSync('/tmp/k252-composition-replay-');
  const predecessorResults = predecessors(replay), repeated = await controls(replay);
  assert.deepEqual(predecessorResults, original.predecessorResults, 'predecessor named outcomes changed');
  assert.deepEqual(repeated.cases, original.checked.cases, 'composition named outcomes changed');
  assert.deepEqual(repeated.identity, original.checked.identity, 'composition identities changed');
  check();
  return { revalidated: true, cases: repeated.cases, replay, ...limits };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Exercise real prepared-resource composition and replay both original predecessor chains.
Usage: node controls.mjs NEW_EVIDENCE_DIRECTORY
       node controls.mjs --verify RETAINED_EVIDENCE_DIRECTORY
Preserve result.json separately as the trusted output anchor. Creation refuses an
existing output; partial failures remain. Replay checks every named outcome and
identity, with actual payload checks before and after. Only fresh owned observer
copies are mutated. Prepared helpers/monitors/apps never launch; readers use
read-only metadata/plist/signature tools. No guest, slot or native admission.
Predecessor commands have twenty-minute caps; unchanged reader bounds also apply.
Exit 0: bounded consistency; 1: JSON refusal; 2: usage. See COMPOSITION.md.
Examples: node controls.mjs /tmp/new-composition-controls
          node controls.mjs --verify /tmp/new-composition-controls`);
else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? await verify(resolve(args[1])) : await generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'COMPOSITION_CONTROLS_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
