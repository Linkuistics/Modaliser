import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, dirname, join, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createLinkFreeze, verifyLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';

export const bootstrapPaths = Object.freeze(['LifecycleLibrary.swift', 'PermissionOnboardingWindow.swift',
  'RequiredPermission.swift', 'ModaliserAppDelegate.swift', 'main.swift', 'Scheme/root.scm'].map(p => 'Sources/Modaliser/' + p));
const source = dirname(fileURLToPath(import.meta.url));
const implementationRoots = () => [source, join(dirname(source), 'link-freeze'),
  join(dirname(source), 'freeze'), realpathSync.native(process.execPath)];
const write = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
const parse = path => JSON.parse(readFileSync(path));
function absolute(path) {
  assert(typeof path === 'string' && isAbsolute(path) && resolve(path) === path, 'normalized absolute input path required');
  return path;
}
function digest(value) { assert(typeof value === 'string' && /^[a-f0-9]{64}$/.test(value), 'SHA256 required'); return value; }

// This deliberately enumerates reference/receipt reads, not transitive build or runtime closure.
function inventory(specPath) {
  const files = {};
  function bytes(path) {
    absolute(path);
    const data = readFileSync(path), sha256 = hash(data);
    if (files[path]) assert.equal(files[path], sha256, 'input changed during inventory: ' + path);
    files[path] = sha256; return data;
  }
  const json = path => JSON.parse(bytes(path));
  const spec = json(specPath);
  assert.equal(spec.version, 1); absolute(spec.repo);
  const originals = {}, binaries = {};
  function binary(role, record) {
    const expected = digest(spec.expected[role]);
    assert.equal(record.binarySHA256, expected, role + ' reference identity');
    assert.equal(hash(bytes(record.binary)), expected, role + ' executable identity: ' + record.binary);
    binaries[role] = { path: record.binary, sha256: expected };
  }
  for (const role of ['rejected', 'repaired']) {
    const receiptBytes = bytes(spec[role + 'Receipt']);
    assert.equal(hash(bytes(spec[role + 'Copy'])), hash(receiptBytes), role + ' copied receipt mismatch');
    const receipt = JSON.parse(receiptBytes);
    assert.equal(receipt.status, 0, role + ' build failed');
    binary(role, receipt); originals[role] = receipt;
  }
  const instrument = json(spec.instrumentResult), build = json(spec.instrumentBuild);
  assert.equal(instrument.passed, true, 'instrument failed'); assert.equal(build.passed, true, 'instrument build failed');
  binary('instrumented', instrument);
  assert.equal(build.result.binary, instrument.binary, 'instrument build path mismatch');
  assert.equal(build.result.binarySHA256, instrument.binarySHA256, 'instrument build identity mismatch');
  const before = json(spec.instrumentBefore), during = json(spec.instrumentDuring), replacements = json(spec.replacements);
  assert(replacements.sourceMap && typeof replacements.sourceMap === 'object' && !Array.isArray(replacements.sourceMap), 'replacement map required');
  for (const target of Object.keys(replacements.sourceMap)) {
    assert(!bootstrapPaths.includes(target), 'bootstrap replacement: ' + target);
    const entry = replacements.sourceMap[target];
    assert.equal(hash(bytes(entry.source)), digest(entry.sha256), 'replacement source changed: ' + target);
  }
  assert(!bootstrapPaths.includes(replacements.engine?.path), 'bootstrap replacement by engine');
  const bootstrap = bootstrapPaths.map(path => {
    const sha256 = hash(bytes(join(spec.repo, path)));
    for (const map of [originals.rejected.before, originals.rejected.during, originals.repaired.before,
      originals.repaired.during, before, during]) assert.equal(map?.[path], sha256, 'bootstrap mismatch: ' + path);
    return { path, sha256 };
  });
  assert.deepEqual(instrument.bootstrap, bootstrap, 'instrument bootstrap mismatch');
  assert.deepEqual(build.result.bootstrap, bootstrap, 'instrument build bootstrap mismatch');
  return { binaries, bootstrap, files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) };
}
export function createReferenceFreeze(specPath, outputDirectory) {
  specPath = resolve(specPath); const output = resolve(outputDirectory);
  const subjects = inventory(specPath);
  mkdirSync(output); // Exclusive; partial evidence is never overwritten.
  const plan = join(output, 'plan.json');
  write(plan, { version: 1, roots: [...Object.keys(subjects.files), ...implementationRoots()], exclusions: [] });
  const freeze = createLinkFreeze(plan, join(output, 'freeze'));
  assert.deepEqual(inventory(specPath), subjects, 'reference inputs changed during freeze');
  const path = join(output, 'completed.json');
  write(path, { version: 1, specPath, subjects, freeze, completeEnvironment: false, nativeAdmission: false });
  return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
}
export function verifyReferenceFreeze(receiptPath, expectedSHA256, originalStartupMs, publishedAtMs) {
  const data = readFileSync(receiptPath);
  assert.equal(hash(data), expectedSHA256, 'reference receipt changed');
  const receipt = JSON.parse(data), output = realpathSync.native(dirname(receiptPath));
  assert.equal(receipt.version, 1);
  assert(Number.isSafeInteger(originalStartupMs) && Number.isSafeInteger(publishedAtMs) && publishedAtMs >= 0 &&
    receipt.freeze.publishedAtMs <= publishedAtMs && lstatSync(receiptPath).mtimeMs <= publishedAtMs &&
    publishedAtMs < originalStartupMs, 'late freeze');
  assert.deepEqual(readdirSync(output).sort(), ['completed.json', 'freeze', 'plan.json'], 'unexpected reference receipt inventory');
  assert.equal(receipt.freeze.path, join(output, 'freeze/completed.json'), 'freeze path mismatch');
  const verify = () => verifyLinkFreeze(receipt.freeze.path, receipt.freeze.sha256, originalStartupMs, receipt.freeze.publishedAtMs);
  verify();
  const subjects = inventory(receipt.specPath);
  assert.deepEqual(subjects, receipt.subjects, 'reference inventory changed');
  const topology = parse(join(output, 'freeze/topology.json'));
  assert.deepEqual(topology.exclusions, [], 'reference freeze permits no exclusions');
  for (const path of implementationRoots()) {
    const canonical = realpathSync.native(path);
    assert(topology.roots.some(root => root.resolved === canonical), 'unenumerated implementation root: ' + path);
  }
  for (const [path, sha256] of Object.entries(subjects.files)) {
    const entry = topology.entries[realpathSync.native(path)];
    assert(entry?.kind === 'file' && entry.sha256 === sha256, 'unenumerated required input: ' + path);
  }
  verify();
  return { consistent: true, binaries: subjects.binaries, bootstrap: subjects.bootstrap,
    completeEnvironment: false, nativeAdmission: false, nativeQualification: false };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Freeze and check exact reference executable and bootstrap identities without a guest.
Usage: node check.mjs create SPEC.json NEW_OUTPUT_DIRECTORY
       node check.mjs verify COMPLETED.json SHA256 ORIGINAL_STARTUP_MS PUBLICATION_MS
All data and errors are JSON. Creation is exclusive and preserves partial failure;
verify is read-only. Keep the returned digest/publication anchor externally.
This checks reference availability, copied receipts, replacement sources and six
bootstrap files. It does not prove complete environment closure or signing identity.
See REFERENCES.md for the spec fields and retained actual commands.
Exit 0: bounded consistency; 1: non-admission/refusal; 2: usage.
Examples: node check.mjs create /tmp/reference-spec.json /tmp/new-reference-freeze
          node check.mjs verify /tmp/new-reference-freeze/completed.json <sha256> <start-ms> <publication-ms>`);
  else if ((args[0] === 'create' && args.length === 3) || (args[0] === 'verify' && args.length === 5)) {
    try { console.log(JSON.stringify(args[0] === 'create' ? createReferenceFreeze(args[1], args[2]) :
      verifyReferenceFreeze(resolve(args[1]), args[2], Number(args[3]), Number(args[4])))); }
    catch (error) { console.error(JSON.stringify({ code: 'REFERENCE_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
