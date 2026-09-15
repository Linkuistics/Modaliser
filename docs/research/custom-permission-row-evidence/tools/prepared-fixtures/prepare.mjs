import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, lstatSync, realpathSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createMetadataFreeze, verifyMetadataFreeze } from '../large-metadata/check.mjs';
import { preparationPath, outputInventory } from '../prepared-instrument/prepare.mjs';
import { hash } from '../freeze/freeze.mjs';
import { fixtureRecipe, destination } from './recipe.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const history = resolve(source, '../../../../..', 'docs/research/custom-permission-entry-history-evidence/procedure');
const reader = join(tools, 'large-metadata-k234/metadata-reader');
export const limits = { completeEnvironment: false, nativeAdmission: false,
  nativeQualification: false, signatureTrustVerified: false, fixturesDeployed: false, guestSlotsReserved: 0 };
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const recipe = () => fixtureRecipe(readFileSync(join(history, 'actions.jsonl'), 'utf8').trim().split('\n').map(JSON.parse), history);
const roots = () => [source, join(tools, 'prepared-instrument'), join(tools, 'signing-identity'),
  join(history, 'actions.jsonl'), join(history, 'setup-archives.json'), join(history, 'config.scm'),
  join(history, 'fixture'), '/tmp/modaliser-k159-companion.tgz', '/usr/bin/tar', '/usr/bin/xattr',
  join(tools, 'large-metadata-k234/build.json')];

function inputs() {
  const plan = recipe(), archive = plan.companion.source;
  assert(lstatSync(archive).isFile(), 'companion archive must be regular');
  assert.equal(hash(readFileSync(archive)), plan.companion.sha256, 'original companion archive changed');
  assert.equal(parse(join(history, 'setup-archives.json')).archives[archive].sha256, plan.companion.sha256);
  for (const item of plan.uploads) assert(lstatSync(item.source).isFile(), 'fixture upload must be regular');
  return plan;
}
export function run(executable, args, cwd, commands) {
  const env = { PATH: '/usr/bin:/bin', LANG: 'C' }, startedAtMs = Date.now();
  const result = spawnSync(executable, args, { cwd, env, encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  const receipt = { executable, args, cwd, env, startedAtMs, completedAtMs: Date.now(), status: result.status,
    signal: result.signal, error: result.error?.message ?? null, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
  commands.push(receipt);
  assert(!result.error && result.status === 0 && result.signal === null, 'fixture command refused: ' + receipt.stderr);
  return receipt.stdout;
}
async function after(anchor) {
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  return Date.now();
}
function requireRoots(anchor, expected) {
  const receipt = parse(anchor.path);
  assert.equal(receipt.reader, reader, 'fixture reader changed');
  assert.deepEqual(parse(receipt.specPath), { version: 1, roots: expected, exclusions: [] }, 'required fixture roots changed');
}
function inspect(root) {
  const plan = inputs(), work = join(root, 'work');
  assert.deepEqual(parse(join(root, 'deployment.json')), plan, 'fixture deployment mapping changed');
  for (const item of plan.uploads) {
    const target = destination(work, item.guest);
    assert(lstatSync(target).isFile(), 'prepared upload must be regular');
    assert.deepEqual(readFileSync(target), readFileSync(item.source), 'prepared upload changed: ' + item.guest);
  }
  for (const item of plan.generated) {
    const target = destination(work, item.guest);
    assert(lstatSync(target).isFile(), 'generated fixture must be regular');
    assert.equal(readFileSync(target, 'utf8'), item.text, 'generated fixture changed');
  }
  const companion = parse(join(destination(work, plan.companion.guest), 'package.json'));
  assert(companion.name === 'modaliser-companion' && companion.publisher === 'antony', 'companion identity changed');
  const profile = parse(destination(work, '/tmp/k141-profile/User/settings.json'));
  return { uploads: plan.uploads.length, generated: plan.generated.length,
    companion: { name: companion.name, publisher: companion.publisher, version: companion.version },
    updateMode: Object.hasOwn(profile, 'update.mode') ? profile['update.mode'] : null };
}
export async function prepareFixtures(output) {
  const root = preparationPath(output);
  mkdirSync(root);
  const commands = [];
  try {
    const plan = inputs();
    write(join(root, 'inputs.json'), { version: 1, roots: roots(), exclusions: [] });
    const inputAnchor = await createMetadataFreeze(join(root, 'inputs.json'), join(root, 'input-freeze'), reader);
    const startedAtMs = await after(inputAnchor);
    verifyMetadataFreeze(inputAnchor, startedAtMs);
    const work = join(root, 'work'); mkdirSync(work);
    // Reproduce the retained upload contents and record-5 generated bytes only.
    // This path is an offline staging tree, never the host's guest destination.
    for (const item of plan.uploads) {
      const target = destination(work, item.guest); mkdirSync(dirname(target), { recursive: true });
      copyFileSync(item.source, target);
    }
    for (const item of plan.generated) {
      const target = destination(work, item.guest); mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, item.text, { flag: 'wx' });
    }
    const extension = destination(work, plan.companion.guest); mkdirSync(extension);
    // Exact retained tar extraction (record 5), redirected to the owned tree.
    run('/usr/bin/tar', ['-xzf', plan.companion.source, '-C', extension], root, commands);
    write(join(root, 'deployment.json'), plan); write(join(root, 'commands.json'), commands);
    const identity = inspect(root);
    verifyMetadataFreeze(inputAnchor, startedAtMs);
    write(join(root, 'prepared.json'), { version: 1,
      roots: [...roots(), work, join(root, 'deployment.json'), join(root, 'commands.json')], exclusions: [] });
    const preparedAnchor = await createMetadataFreeze(join(root, 'prepared.json'), join(root, 'prepared-freeze'), reader);
    const checkedAtMs = await after(preparedAnchor);
    verifyMetadataFreeze(preparedAnchor, checkedAtMs);
    assert.deepEqual(inspect(root), identity);
    verifyMetadataFreeze(inputAnchor, startedAtMs);
    const path = join(root, 'completed.json');
    write(path, { version: 1, inputAnchor, startedAtMs, preparedAnchor, checkedAtMs, identity,
      outputs: outputInventory(root), ...limits });
    return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
  } catch (error) {
    write(join(root, 'refusal.json'), { reason: error.message, commands, ...limits }); throw error;
  }
}
export function verifyFixtures(anchor, originalStartupMs) {
  const bytes = readFileSync(anchor.path);
  assert.equal(hash(bytes), anchor.sha256, 'fixture completion changed');
  const receipt = JSON.parse(bytes), root = realpathSync.native(dirname(anchor.path));
  assert.equal(anchor.path, join(root, 'completed.json'));
  assert.equal(receipt.version, 1);
  assert([originalStartupMs, anchor.publishedAtMs, receipt.startedAtMs, receipt.checkedAtMs].every(Number.isSafeInteger) &&
    receipt.startedAtMs <= receipt.checkedAtMs && receipt.checkedAtMs <= anchor.publishedAtMs &&
    lstatSync(anchor.path).mtimeMs <= anchor.publishedAtMs && anchor.publishedAtMs < originalStartupMs, 'late fixture completion');
  assert.equal(receipt.inputAnchor.path, join(root, 'input-freeze/completed.json'));
  assert.equal(receipt.preparedAnchor.path, join(root, 'prepared-freeze/completed.json'));
  const frozen = () => {
    requireRoots(receipt.inputAnchor, roots());
    requireRoots(receipt.preparedAnchor, [...roots(), join(root, 'work'), join(root, 'deployment.json'), join(root, 'commands.json')]);
    verifyMetadataFreeze(receipt.inputAnchor, receipt.startedAtMs);
    verifyMetadataFreeze(receipt.preparedAnchor, receipt.checkedAtMs);
    assert.deepEqual(outputInventory(root), receipt.outputs, 'fixture outputs changed');
  };
  frozen(); const identity = inspect(root);
  assert.deepEqual(identity, receipt.identity, 'fixture identity changed'); frozen();
  return { consistent: true, identity, ...limits };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Prepare retained fixture/profile/companion resources in owned offline scratch.
Usage: node prepare.mjs create NEW_SCRATCH_DIRECTORY
       node prepare.mjs verify REQUEST.json
Request: {anchor:{path,sha256,publishedAtMs},originalStartupMs}. Keep the original
start and external anchor. Creation is exclusive, preserves partial failures and
never launches fixture code, an app or a guest. Native commands have a one-minute
cap; unchanged k234 reader bounds apply. See FIXTURES.md for metadata limits.
Exit 0: bounded consistency; 1: JSON refusal; 2: usage.
Examples: node prepare.mjs create /tmp/new-fixtures
          node prepare.mjs verify /tmp/fixtures-request.json`);
  else if (args.length === 2 && ['create', 'verify'].includes(args[0])) {
    try {
      const request = args[0] === 'verify' ? parse(args[1]) : null;
      console.log(JSON.stringify(request ? verifyFixtures(request.anchor, request.originalStartupMs) : await prepareFixtures(args[1])));
    } catch (error) { console.error(JSON.stringify({ code: 'FIXTURES_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
