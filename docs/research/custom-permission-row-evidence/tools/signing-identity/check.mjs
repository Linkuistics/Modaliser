import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, dirname, join, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createLinkFreeze, verifyLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';
import { compareBytes } from './binary.mjs';

const source = dirname(fileURLToPath(import.meta.url));
const implementationRoots = () => [source, join(dirname(source), 'link-freeze'),
  join(dirname(source), 'freeze'), realpathSync.native(process.execPath)];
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
    absolute(path); const data = readFileSync(path), sha256 = hash(data);
    if (Object.hasOwn(files, path)) assert.equal(files[path], sha256, 'input changed during inventory');
    files[path] = sha256; return data;
  }
  const spec = JSON.parse(bytes(specPath));
  assert.equal(spec.version, 1);
  assert(Array.isArray(spec.pairs) && spec.pairs.length > 0, 'pairs required');
  for (const pair of spec.pairs) {
    assert(typeof pair.name === 'string' && /^[a-z][a-z0-9-]*$/.test(pair.name), 'pair name required');
    assert(!Object.hasOwn(pairs, pair.name), 'duplicate pair');
    const inputs = ['compiled', 'deployed'].map(side => {
      const input = pair[side];
      assert(typeof input?.sha256 === 'string' && /^[a-f0-9]{64}$/.test(input.sha256), 'SHA256 required');
      const data = bytes(input.path);
      assert.equal(hash(data), input.sha256, 'raw identity changed: ' + input.path);
      return data;
    });
    pairs[pair.name] = compareBytes(...inputs);
  }
  return { files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))),
    pairs: Object.fromEntries(Object.entries(pairs)) };
}
export function createSigningFreeze(specPath, outputDirectory) {
  specPath = resolve(specPath); const output = resolve(outputDirectory);
  const subjects = inventory(specPath);
  mkdirSync(output);
  const plan = join(output, 'plan.json');
  write(plan, { version: 1, roots: [...Object.keys(subjects.files), ...implementationRoots()], exclusions: [] });
  const freeze = createLinkFreeze(plan, join(output, 'freeze'));
  assert.deepEqual(inventory(specPath), subjects, 'signing inputs changed during freeze');
  const path = join(output, 'completed.json');
  write(path, { version: 1, specPath, subjects, freeze, ...limits });
  return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
}
export function verifySigningFreeze(receiptPath, expectedSHA256, originalStartupMs, publishedAtMs) {
  const data = readFileSync(receiptPath);
  assert.equal(hash(data), expectedSHA256, 'signing receipt changed');
  const receipt = JSON.parse(data), output = realpathSync.native(dirname(receiptPath));
  assert.equal(receipt.version, 1);
  assert(Number.isSafeInteger(originalStartupMs) && Number.isSafeInteger(publishedAtMs) && publishedAtMs >= 0 &&
    receipt.freeze.publishedAtMs <= publishedAtMs && lstatSync(receiptPath).mtimeMs <= publishedAtMs &&
    publishedAtMs < originalStartupMs, 'late freeze');
  assert.deepEqual(readdirSync(output).sort(), ['completed.json', 'freeze', 'plan.json'], 'unexpected signing receipt inventory');
  assert.equal(receipt.freeze.path, join(output, 'freeze/completed.json'), 'freeze path mismatch');
  const verify = () => verifyLinkFreeze(receipt.freeze.path, receipt.freeze.sha256, originalStartupMs, receipt.freeze.publishedAtMs);
  verify();
  const subjects = inventory(receipt.specPath);
  assert.deepEqual(subjects, receipt.subjects, 'signing inventory changed');
  const topology = parse(join(output, 'freeze/topology.json'));
  assert.deepEqual(topology.exclusions, [], 'signing freeze permits no exclusions');
  for (const path of implementationRoots()) {
    assert(topology.roots.some(root => root.path === path && root.resolved === realpathSync.native(path)), 'unenumerated implementation root: ' + path);
  }
  for (const [path, sha256] of Object.entries(subjects.files)) {
    assert(topology.roots.some(root => root.path === path && root.resolved === realpathSync.native(path)), 'unenumerated required path: ' + path);
    const entry = topology.entries[realpathSync.native(path)];
    assert(entry?.kind === 'file' && entry.sha256 === sha256, 'unenumerated required input: ' + path);
  }
  verify();
  return { consistent: true, pairs: subjects.pairs, ...limits };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Freeze and compare exact Mach-O signing-normalized identities without running a candidate.
Usage: node check.mjs create SPEC.json NEW_OUTPUT_DIRECTORY
       node check.mjs verify COMPLETED.json SHA256 ORIGINAL_STARTUP_MS PUBLICATION_MS
Spec: {version:1,pairs:[{name,compiled:{path,sha256},deployed:{path,sha256}}]}.
Paths are normalized absolute paths; names are unique lowercase slugs.
Only a trailing signature and LC_CODE_SIGNATURE.datasize / __LINKEDIT.filesize
may differ. Raw hashes remain bound; a later permitted tail change still refuses.
Creation is exclusive, preserves partial failures, and returns an external anchor.
Verify is read-only. Pass the original consuming start, never a retry's time.
This is byte identity, not signature trust, deployed provenance or native admission.
Exit 0: bounded consistency; 1: JSON refusal; 2: usage. See SIGNING.md.
Examples: node check.mjs create /tmp/signing-spec.json /tmp/new-signing-freeze
          node check.mjs verify /tmp/new-signing-freeze/completed.json <sha256> <start-ms> <publication-ms>`);
  else if ((args[0] === 'create' && args.length === 3) || (args[0] === 'verify' && args.length === 5)) {
    try { console.log(JSON.stringify(args[0] === 'create' ? createSigningFreeze(args[1], args[2]) :
      verifySigningFreeze(resolve(args[1]), args[2], Number(args[3]), Number(args[4])))); }
    catch (error) { console.error(JSON.stringify({ code: 'SIGNING_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
