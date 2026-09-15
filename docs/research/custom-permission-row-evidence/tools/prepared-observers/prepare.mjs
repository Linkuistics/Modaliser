import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, lstatSync, realpathSync, copyFileSync, chmodSync, constants } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout } from 'node:timers/promises';
import { createMetadataFreeze, verifyMetadataFreeze } from '../large-metadata/check.mjs';
import { preparationPath, outputInventory } from '../prepared-instrument/prepare.mjs';
import { hash } from '../freeze/freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const repo = resolve(tools, '../../../..');
const reader = join(tools, 'large-metadata-k234/metadata-reader');
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const sha = path => hash(readFileSync(path));
export const limits = { completeEnvironment: false, nativeAdmission: false, nativeQualification: false,
  signatureTrustVerified: false, observersDeployed: false, guestSlotsReserved: 0 };
const receipts = ['helper-result.json', 'receipts-k207/build.json', 'helper-capture-k218/result.json',
  'composition-k213/result.json', 'lifecycle-k220/result.json', 'lifecycle-k220/build-receipt.json'];
const modules = ['lifecycle/record.mjs', 'lifecycle/read.mjs', 'lifecycle/check.mjs',
  'archive/archive.mjs', 'archive/snapshot.mjs', 'archive/read.mjs',
  'archive/oracles/witness-oracle.mjs', 'archive/oracles/causal-oracle.mjs'];

// Fixed inspected deployment layout preserves the launcher's relative imports.
// This is local module/resource preparation, not guest Node or loader closure.
export function observerSubjects() {
  const capture = parse(join(tools, receipts[2])), helper = parse(join(tools, receipts[0]));
  const lifecycle = parse(join(tools, receipts[4])), build = parse(join(tools, receipts[5]));
  assert.equal(capture.wholeLauncherExercised, true, 'whole-launcher receipt required');
  assert.equal(helper.passed, true, 'checked native helper receipt required');
  assert.equal(parse(join(tools, receipts[1])).status, 0, 'native helper build failed');
  assert.equal(build.binary, 'monitor', 'monitor build subject changed');
  assert.equal(build.sha256, lifecycle.outputs.monitor, 'monitor build digest changed');
  assert.equal(sha(join(tools, receipts[5])), lifecycle.outputs['build-receipt.json'], 'monitor build receipt changed');
  assert.equal(sha(join(tools, receipts[1])), helper.files[relative(repo, join(tools, receipts[1]))], 'helper build receipt changed');
  const items = [];
  const add = (input, output, digest, mode = 0o644) => {
    const path = join(tools, input);
    assert(lstatSync(path).isFile(), 'observer source must be regular: ' + input);
    assert.match(digest ?? '', /^[a-f0-9]{64}$/, 'missing original digest: ' + input);
    assert.equal(sha(path), digest, 'original observer changed: ' + input);
    items.push({ source: path, output, sha256: digest, mode, transformation: 'copy bytes; set declared mode; freeze resulting metadata' });
  };
  for (const name of ['helper-capture/helper.mjs', 'composition/settings-helper.mjs', 'native-receipt.mjs']) {
    const path = join(tools, name);
    assert.equal(capture.before[path], capture.after[path], 'launcher measurement changed');
    add(name, name, capture.before[path]);
  }
  for (const name of modules) add(name, name, lifecycle.inputs[join(tools, name)]);
  add('receipts-k207/SettingsAX', 'bin/SettingsAX', helper.files[relative(repo, join(tools, 'receipts-k207/SettingsAX'))], 0o755);
  add('lifecycle-k220/monitor', 'bin/monitor', build.sha256, 0o755);
  assert.equal(sha(join(tools, 'SettingsAX.swift')), helper.files[relative(repo, join(tools, 'SettingsAX.swift'))], 'SettingsAX source changed');
  assert.equal(sha(join(tools, 'lifecycle/Monitor.swift')), lifecycle.inputs[join(tools, 'lifecycle/Monitor.swift')], 'monitor source changed');
  return items;
}
const roots = () => [source, ...observerSubjects().map(item => item.source),
  ...receipts.map(name => join(tools, name)), join(tools, 'SettingsAX.swift'), join(tools, 'lifecycle/Monitor.swift'),
  join(tools, 'prepared-instrument'), join(tools, 'signing-identity'), join(tools, 'large-metadata-k234/build.json')];
async function after(anchor) {
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  return Date.now();
}
function requireRoots(anchor, expected) {
  const receipt = parse(anchor.path);
  assert.equal(receipt.reader, reader, 'observer reader changed');
  assert.deepEqual(parse(receipt.specPath), { version: 1, roots: expected, exclusions: [] }, 'required observer roots changed');
}
function inspect(root) {
  const subjects = observerSubjects();
  assert.deepEqual(parse(join(root, 'deployment.json')), subjects, 'observer deployment mapping changed');
  for (const item of subjects) {
    const target = join(root, 'work', item.output), info = lstatSync(target);
    assert(info.isFile(), 'prepared observer must be regular');
    assert.equal(sha(target), item.sha256, 'prepared observer changed: ' + item.output);
    assert.equal(info.mode & 0o7777, item.mode, 'prepared observer mode changed: ' + item.output);
  }
  return Object.fromEntries(subjects.map(({ output, sha256, mode }) => [output, { sha256, mode }]));
}
export async function prepareObservers(output) {
  const root = preparationPath(output); mkdirSync(root);
  try {
    const subjects = observerSubjects();
    write(join(root, 'inputs.json'), { version: 1, roots: roots(), exclusions: [] });
    const inputAnchor = await createMetadataFreeze(join(root, 'inputs.json'), join(root, 'input-freeze'), reader);
    const startedAtMs = await after(inputAnchor);
    verifyMetadataFreeze(inputAnchor, startedAtMs);
    mkdirSync(join(root, 'work'));
    for (const item of subjects) {
      const target = join(root, 'work', item.output);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(item.source, target, constants.COPYFILE_EXCL);
      chmodSync(target, item.mode);
    }
    write(join(root, 'deployment.json'), subjects);
    const identity = inspect(root);
    verifyMetadataFreeze(inputAnchor, startedAtMs);
    write(join(root, 'prepared.json'), { version: 1,
      roots: [...roots(), join(root, 'work'), join(root, 'deployment.json')], exclusions: [] });
    const preparedAnchor = await createMetadataFreeze(join(root, 'prepared.json'), join(root, 'prepared-freeze'), reader);
    const checkedAtMs = await after(preparedAnchor);
    verifyMetadataFreeze(preparedAnchor, checkedAtMs);
    assert.deepEqual(inspect(root), identity);
    verifyMetadataFreeze(inputAnchor, startedAtMs);
    const path = join(root, 'completed.json');
    write(path, { version: 1, inputAnchor, startedAtMs, preparedAnchor, checkedAtMs, identity,
      outputs: outputInventory(root), ...limits });
    return { path, sha256: sha(path), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
  } catch (error) {
    write(join(root, 'refusal.json'), { reason: error.message, ...limits }); throw error;
  }
}
export function verifyObservers(anchor, originalStartupMs) {
  const bytes = readFileSync(anchor.path);
  assert.equal(hash(bytes), anchor.sha256, 'observer completion changed');
  const receipt = JSON.parse(bytes), root = realpathSync.native(dirname(anchor.path));
  assert.equal(anchor.path, join(root, 'completed.json'));
  assert.equal(receipt.version, 1);
  assert([originalStartupMs, anchor.publishedAtMs, receipt.startedAtMs, receipt.checkedAtMs].every(Number.isSafeInteger) &&
    receipt.startedAtMs <= receipt.checkedAtMs && receipt.checkedAtMs <= anchor.publishedAtMs &&
    lstatSync(anchor.path).mtimeMs <= anchor.publishedAtMs && anchor.publishedAtMs < originalStartupMs, 'late observer completion');
  assert.equal(receipt.inputAnchor.path, join(root, 'input-freeze/completed.json'));
  assert.equal(receipt.preparedAnchor.path, join(root, 'prepared-freeze/completed.json'));
  const frozen = () => {
    requireRoots(receipt.inputAnchor, roots());
    requireRoots(receipt.preparedAnchor, [...roots(), join(root, 'work'), join(root, 'deployment.json')]);
    verifyMetadataFreeze(receipt.inputAnchor, receipt.startedAtMs);
    verifyMetadataFreeze(receipt.preparedAnchor, receipt.checkedAtMs);
    assert.deepEqual(outputInventory(root), receipt.outputs, 'observer outputs changed');
  };
  frozen(); const identity = inspect(root);
  assert.deepEqual(identity, receipt.identity, 'observer identity changed'); frozen();
  return { consistent: true, identity, ...limits };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Prepare the checked helper and lifecycle observer as an offline resource.
Usage: node prepare.mjs create NEW_SCRATCH_DIRECTORY
       node prepare.mjs verify REQUEST.json
Request: {anchor:{path,sha256,publishedAtMs},originalStartupMs}. Retain the original
start and external anchor. Creation is exclusive under system scratch, copies
bytes and sets declared modes, preserves failures and never executes these tools.
Verification runs only the unchanged k234 read-only metadata reader with its
original bounds. Guest deployment, Node/loader closure and trust remain separate.
Exit 0: bounded consistency; 1: JSON refusal (preserve evidence); 2: usage.
Examples: node prepare.mjs create /tmp/new-observers
          node prepare.mjs verify /tmp/observers-request.json
See OBSERVERS.md for original receipt replays and metadata limits.`);
  else if (args.length === 2 && ['create', 'verify'].includes(args[0])) {
    try {
      const request = args[0] === 'verify' ? parse(args[1]) : null;
      console.log(JSON.stringify(request ? verifyObservers(request.anchor, request.originalStartupMs) : await prepareObservers(args[1])));
    } catch (error) { console.error(JSON.stringify({ code: 'OBSERVERS_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
