import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, dirname, join, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createLinkFreeze, verifyLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';
import { loadCommands } from './binary.mjs';

const source = dirname(fileURLToPath(import.meta.url));
const implementationRoots = () => [source, join(dirname(source), 'link-freeze'),
  join(dirname(source), 'freeze'), realpathSync.native(process.execPath), '/usr/bin/mkfifo'];
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const parse = path => JSON.parse(readFileSync(path));
const limits = { completeEnvironment: false, nativeAdmission: false, nativeQualification: false, signatureTrustVerified: false };
function absolute(path) {
  assert(typeof path === 'string' && isAbsolute(path) && resolve(path) === path, 'normalized absolute path required');
  return path;
}
function inventory(specPath) {
  const files = Object.create(null), pairs = Object.create(null);
  function bytes(path) {
    absolute(path);
    const stat = lstatSync(realpathSync.native(path));
    assert(stat.isFile(), 'regular file required: ' + path);
    assert(stat.size <= 256 * 1024 * 1024, 'input exceeds 256 MiB cap');
    const data = readFileSync(path), sha256 = hash(data);
    if (Object.hasOwn(files, path)) assert.equal(files[path], sha256, 'input changed during inventory');
    files[path] = sha256; return data;
  }
  const spec = JSON.parse(bytes(specPath));
  assert.deepEqual(Object.keys(spec).sort(), ['binaries', 'provenance', 'version'], 'unexpected specification fields');
  assert.equal(spec.version, 1);
  assert(Array.isArray(spec.binaries) && spec.binaries.length > 0 && spec.binaries.length <= 128, '1..128 binaries required');
  assert(Array.isArray(spec.provenance) && spec.provenance.length <= 128, 'provenance paths required');
  for (const input of spec.binaries) {
    assert.deepEqual(Object.keys(input).sort(), ['name', 'path', 'sha256'], 'unexpected binary fields');
    assert(typeof input.name === 'string' && /^[a-z][a-z0-9-]*$/.test(input.name), 'binary name required');
    assert(!Object.hasOwn(pairs, input.name), 'duplicate binary');
    assert(typeof input.sha256 === 'string' && /^[a-f0-9]{64}$/.test(input.sha256), 'SHA256 required');
    const data = bytes(input.path);
    assert.equal(hash(data), input.sha256, 'raw identity changed: ' + input.path);
    pairs[input.name] = loadCommands(data);
  }
  for (const path of spec.provenance) bytes(path);
  return { files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))),
    binaries: Object.fromEntries(Object.entries(pairs)) };
}

export function createLoadFreeze(specPath, outputDirectory) {
  specPath = resolve(specPath); const output = resolve(outputDirectory);
  const subjects = inventory(specPath);
  mkdirSync(output);
  const plan = join(output, 'plan.json');
  write(plan, { version: 1, roots: [...Object.keys(subjects.files), ...implementationRoots()], exclusions: [] });
  const freeze = createLinkFreeze(plan, join(output, 'freeze'));
  assert.deepEqual(inventory(specPath), subjects, 'load inputs changed during freeze');
  const path = join(output, 'completed.json');
  write(path, { version: 1, specPath, subjects, freeze, ...limits });
  return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
}
export function verifyLoadFreeze(anchor, originalStartupMs) {
  const { path: receiptPath, sha256: expectedSHA256, publishedAtMs } = anchor;
  const data = readFileSync(receiptPath);
  assert.equal(hash(data), expectedSHA256, 'load receipt changed');
  const receipt = JSON.parse(data), output = realpathSync.native(dirname(receiptPath));
  assert.equal(receipt.version, 1);
  assert(Number.isSafeInteger(originalStartupMs) && Number.isSafeInteger(publishedAtMs) && publishedAtMs >= 0 &&
    receipt.freeze.publishedAtMs <= publishedAtMs && lstatSync(receiptPath).mtimeMs <= publishedAtMs &&
    publishedAtMs < originalStartupMs, 'late freeze');
  assert.deepEqual(readdirSync(output).sort(), ['completed.json', 'freeze', 'plan.json'], 'unexpected load receipt inventory');
  assert.equal(receipt.freeze.path, join(output, 'freeze/completed.json'), 'freeze path mismatch');
  const verify = () => verifyLinkFreeze(receipt.freeze.path, receipt.freeze.sha256, originalStartupMs, receipt.freeze.publishedAtMs);
  verify();
  const subjects = inventory(receipt.specPath);
  assert.deepEqual(subjects, receipt.subjects, 'load inventory changed');
  const topology = parse(join(output, 'freeze/topology.json'));
  assert.deepEqual(topology.exclusions, [], 'load freeze permits no exclusions');
  for (const path of implementationRoots()) {
    assert(topology.roots.some(root => root.path === path && root.resolved === realpathSync.native(path)), 'unenumerated implementation root: ' + path);
  }
  for (const [path, sha256] of Object.entries(subjects.files)) {
    assert(topology.roots.some(root => root.path === path && root.resolved === realpathSync.native(path)), 'unenumerated required path: ' + path);
    const entry = topology.entries[realpathSync.native(path)];
    assert(entry?.kind === 'file' && entry.sha256 === sha256, 'unenumerated required input: ' + path);
  }
  verify();
  return { consistent: true, binaries: subjects.binaries, ...limits };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Inventory static Mach-O load commands without running or resolving a candidate.
Usage: node check.mjs create SPEC.json NEW_OUTPUT_DIRECTORY
       node check.mjs verify REQUEST.json
Spec: {version:1,binaries:[{name,path,sha256}],provenance:[absolutePath]}.
Request: {anchor:{path,sha256,publishedAtMs},originalStartupMs}.
Paths are normalized absolute paths; binary names are unique lowercase slugs.
Thin little-endian arm64 executables, dylibs, loaders and bundles only.
Every command is retained; opaque commands remain unclassified. Dependencies
are NOT resolved: no shared-cache, transitive, dynamic or deployment claim.
All admission and signature-trust flags stay false. See LOADS.md.
Creation is exclusive, preserves partial failure, returns an external anchor.
Verification uses the original consuming start and requires quiescent inputs.
Limits: 128 binaries, 128 provenance paths, 256 MiB per input; no exclusions.
Exit 0: bounded consistency; 1: JSON refusal; 2: usage.
Examples: node check.mjs create /tmp/load-spec.json /tmp/new-load-freeze
          node check.mjs verify /tmp/load-request.json`);
  else if ((args[0] === 'create' && args.length === 3) || (args[0] === 'verify' && args.length === 2)) {
    try {
      const request = args[0] === 'verify' ? parse(resolve(args[1])) : null;
      console.log(JSON.stringify(request ? verifyLoadFreeze(request.anchor, request.originalStartupMs) : createLoadFreeze(args[1], args[2])));
    } catch (error) { console.error(JSON.stringify({ code: 'LOAD_INVENTORY_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
