import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, lstatSync, realpathSync } from 'node:fs';
import { dirname, join, resolve, isAbsolute, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout } from 'node:timers/promises';
import { createMetadataFreeze, verifyMetadataFreeze } from '../large-metadata/check.mjs';
import { verifyPrepared, preparationPath, outputInventory } from '../prepared-instrument/prepare.mjs';
import { verifyCode } from '../prepared-code/prepare.mjs';
import { verifyFixtures } from '../prepared-fixtures/prepare.mjs';
import { verifyObservers } from '../prepared-observers/prepare.mjs';
import { hash } from '../freeze/freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const reader = join(tools, 'large-metadata-k234/metadata-reader');
const consumers = { observers: verifyObservers, fixtures: verifyFixtures, code: verifyCode, instrument: verifyPrepared };
const names = Object.keys(consumers);
export const limits = Object.freeze({ completeEnvironment: false, nativeAdmission: false,
  nativeQualification: false, signatureTrustVerified: false, guestDeploymentVerified: false, guestSlotsReserved: 0 });
const parse = path => JSON.parse(readFileSync(path));
const sha = path => hash(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const fields = (value, expected, message = 'unexpected fields') => {
  assert(value && typeof value === 'object' && !Array.isArray(value), message);
  assert.deepEqual(Object.keys(value).sort(), [...expected].sort(), message);
};
function anchorShape(anchor) {
  fields(anchor, ['path', 'sha256', 'publishedAtMs']);
  assert(typeof anchor.path === 'string' && isAbsolute(anchor.path) && normalize(anchor.path) === anchor.path,
    'normalized absolute anchor path required');
  assert.match(anchor.sha256, /^[a-f0-9]{64}$/, 'anchor digest required');
  assert(Number.isSafeInteger(anchor.publishedAtMs) && anchor.publishedAtMs > 0, 'anchor time required');
}
export function validateSpec(spec) {
  fields(spec, ['version', 'resources']); assert.equal(spec.version, 1, 'unsupported version');
  fields(spec.resources, names, 'exactly four prepared resources required');
  const paths = [];
  for (const name of names) {
    const request = spec.resources[name];
    fields(request, ['anchor', 'originalStartupMs']); anchorShape(request.anchor);
    assert(Number.isSafeInteger(request.originalStartupMs) && request.anchor.publishedAtMs < request.originalStartupMs,
      'resource completion must precede original consuming time');
    paths.push(request.anchor.path);
  }
  assert.equal(new Set(paths).size, names.length, 'distinct resource anchors required');
  return spec;
}
const roots = (specPath, spec) => [specPath, source,
  ...['prepared-observers', 'prepared-fixtures', 'prepared-code', 'prepared-instrument', 'signing-identity']
    .map(name => join(tools, name)),
  join(tools, 'large-metadata-k234/build.json'), ...names.map(name => spec.resources[name].anchor.path)];
function consume(spec, startedAtMs) {
  const identities = {};
  for (const name of names) {
    const request = spec.resources[name];
    assert(request.originalStartupMs < startedAtMs, 'resource consuming time must precede composition');
    const result = consumers[name](request.anchor, request.originalStartupMs);
    assert.equal(result.consistent, true, name + ' consistency required');
    assert.equal(result.nativeAdmission, false, 'prepared resource cannot grant admission');
    identities[name] = result.identity;
  }
  return identities;
}
async function after(anchor) {
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  return Date.now();
}
function frozen(anchor, startedAtMs, specPath, spec) {
  const receipt = parse(anchor.path);
  assert.equal(receipt.reader, reader, 'composition metadata reader changed');
  assert.deepEqual(parse(receipt.specPath), { version: 1, roots: roots(specPath, spec), exclusions: [] },
    'required composition roots changed');
  verifyMetadataFreeze(anchor, startedAtMs);
}
export async function createComposition(specPath, output) {
  specPath = realpathSync.native(specPath);
  const spec = validateSpec(parse(specPath));
  const root = preparationPath(output); mkdirSync(root);
  try {
    write(join(root, 'inputs.json'), { version: 1, roots: roots(specPath, spec), exclusions: [] });
    const inputAnchor = await createMetadataFreeze(join(root, 'inputs.json'), join(root, 'input-freeze'), reader);
    const startedAtMs = await after(inputAnchor);
    frozen(inputAnchor, startedAtMs, specPath, spec);
    const identity = consume(spec, startedAtMs);
    frozen(inputAnchor, startedAtMs, specPath, spec);
    assert.deepEqual(consume(spec, startedAtMs), identity, 'prepared resources changed during composition');
    frozen(inputAnchor, startedAtMs, specPath, spec);
    const checkedAtMs = Date.now(), path = join(root, 'completed.json');
    write(path, { version: 1, specPath, inputAnchor, startedAtMs, checkedAtMs, identity,
      outputs: outputInventory(root), ...limits });
    return { path, sha256: sha(path), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
  } catch (error) {
    write(join(root, 'refusal.json'), { reason: error.message, ...limits }); throw error;
  }
}
export function verifyComposition(anchor, originalStartupMs) {
  anchorShape(anchor);
  assert.equal(sha(anchor.path), anchor.sha256, 'composition completion changed');
  const receipt = parse(anchor.path), root = realpathSync.native(dirname(anchor.path));
  assert.equal(anchor.path, join(root, 'completed.json'));
  assert.equal(receipt.version, 1);
  for (const [key, value] of Object.entries(limits)) assert.equal(receipt[key], value, 'composition limit changed');
  assert([originalStartupMs, receipt.startedAtMs, receipt.checkedAtMs].every(Number.isSafeInteger) &&
    receipt.startedAtMs <= receipt.checkedAtMs && receipt.checkedAtMs <= anchor.publishedAtMs &&
    lstatSync(anchor.path).mtimeMs <= anchor.publishedAtMs && anchor.publishedAtMs < originalStartupMs,
    'late composition completion');
  assert.equal(receipt.inputAnchor.path, join(root, 'input-freeze/completed.json'));
  const spec = validateSpec(parse(receipt.specPath));
  const check = () => {
    frozen(receipt.inputAnchor, receipt.startedAtMs, receipt.specPath, spec);
    assert.deepEqual(outputInventory(root), receipt.outputs, 'composition output membership changed');
  };
  check();
  const identity = consume(spec, receipt.startedAtMs);
  assert.deepEqual(identity, receipt.identity, 'composed identity changed');
  check(); assert.deepEqual(consume(spec, receipt.startedAtMs), identity); check();
  return { consistent: true, identity, ...limits };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Consume the four actual offline prepared resources together.
Usage: node check.mjs create SPEC.json NEW_SCRATCH_DIRECTORY
       node check.mjs verify REQUEST.json
SPEC: {version:1,resources:{observers,fixtures,code,instrument}}; each resource
is its original {anchor:{path,sha256,publishedAtMs},originalStartupMs} request.
REQUEST has the same shape, using the completed composition's external anchor.
All resources and original times are mandatory. Creation is exclusive in scratch;
preserve partial failures and never replace an anchor or original time to retry.
Checks use the unchanged metadata/resource readers; no guest or application runs.
This is prepared-resource consistency, not full environment or driver admission.
Exit 0: bounded consistency; 1: JSON refusal; 2: usage. See COMPOSITION.md.
Examples: node check.mjs create /tmp/resources.json /tmp/new-composition
          node check.mjs verify /tmp/composition-request.json`);
  else if ((args[0] === 'create' && args.length === 3) || (args[0] === 'verify' && args.length === 2)) {
    try {
      const request = args[0] === 'verify' ? parse(args[1]) : null;
      console.log(JSON.stringify(request ? verifyComposition(request.anchor, request.originalStartupMs) : await createComposition(args[1], args[2])));
    } catch (error) { console.error(JSON.stringify({ code: 'COMPOSITION_REFUSED', reason: error.message,
      action: 'Preserve this evidence; inspect the named input. Do not replace original anchors or times.', ...limits })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
