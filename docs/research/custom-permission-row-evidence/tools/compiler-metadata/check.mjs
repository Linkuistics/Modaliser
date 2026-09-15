import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, dirname, join, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createLinkFreeze, verifyLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';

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
function specAt(path) {
  const spec = parse(path);
  assert.equal(spec.version, 1);
  assert(Array.isArray(spec.roots) && spec.roots.length > 0, 'nonempty roots required');
  spec.roots.forEach(absolute);
  assert.deepEqual(spec.exclusions, [], 'metadata freeze permits no exclusions');
  return spec;
}
function pathsOf(topology) {
  // Ancestor aliases can resolve to a directory that is not a visited root.
  return [...new Set([...Object.keys(topology.entries), ...Object.values(topology.entries)
    .filter(entry => entry.kind === 'link').map(entry => entry.resolved)])].sort();
}
function metadata(topology, reader) {
  return Object.fromEntries(pathsOf(topology).map(path => {
    const child = spawnSync(reader, [path], { encoding: 'utf8', timeout: 30000, maxBuffer: 72 * 1024 * 1024 });
    assert(!child.error && child.status === 0 && child.signal === null && child.stderr === '',
      'metadata reader failed: ' + path + ': ' + (child.error?.message ?? child.stderr));
    const value = JSON.parse(child.stdout);
    assert.equal(value.version, 2, 'native digest protocol version required');
    assert.deepEqual(Object.keys(value).sort(), ['acl', 'flags', 'gid', 'mode', 'uid', 'version', 'xattrs']);
    for (const key of ['mode', 'uid', 'gid', 'flags']) assert(Number.isSafeInteger(value[key]) && value[key] >= 0, 'invalid metadata integer');
    assert(typeof value.acl === 'string' && /^(?:[a-f0-9]{2})*$/.test(value.acl), 'invalid ACL bytes');
    assert(Array.isArray(value.xattrs), 'xattrs required');
    const names = new Set();
    let total = 0, nameBytes = 0;
    assert(value.acl.length <= 32 * 1024 * 1024, 'ACL exceeds 16 MiB');
    value.xattrs = value.xattrs.map(attr => {
      assert(attr && typeof attr === 'object' && !Array.isArray(attr), 'invalid xattr record');
      assert.deepEqual(Object.keys(attr).sort(), ['bytes', 'nameHex', 'sha256']);
      assert(typeof attr.nameHex === 'string' && /^(?:[a-f0-9]{2})+$/.test(attr.nameHex), 'invalid xattr name');
      assert(!Buffer.from(attr.nameHex, 'hex').includes(0) && !names.has(attr.nameHex), 'duplicate/NUL xattr name');
      names.add(attr.nameHex);
      assert(Number.isSafeInteger(attr.bytes) && attr.bytes >= 0 && attr.bytes <= 128 * 1024 * 1024, 'invalid xattr length');
      assert(typeof attr.sha256 === 'string' && /^[a-f0-9]{64}$/.test(attr.sha256), 'invalid xattr digest');
      total += attr.bytes; nameBytes += attr.nameHex.length / 2 + 1;
      assert(total <= 256 * 1024 * 1024 && nameBytes <= 16 * 1024 * 1024, 'aggregate metadata limit');
      return attr;
    }).sort((a, b) => a.nameHex.localeCompare(b.nameHex));
    return [path, value];
  }));
}
function checkRoots(topology, specPath, reader) {
  const expected = [...specAt(specPath).roots, specPath, reader, ...implementationRoots()];
  assert.deepEqual(topology.exclusions, [], 'metadata freeze permits no exclusions');
  assert.equal(topology.roots.length, expected.length, 'unexpected root set');
  for (const path of expected) assert(topology.roots.some(root => root.path === path && root.resolved === realpathSync.native(path)), 'unenumerated required root: ' + path);
}
export async function createMetadataFreeze(specPath, outputDirectory, readerPath) {
  specPath = absolute(resolve(specPath)); const reader = absolute(readerPath), output = resolve(outputDirectory);
  const spec = specAt(specPath);
  mkdirSync(output);
  const plan = join(output, 'plan.json');
  write(plan, { version: 1, roots: [...spec.roots, specPath, reader, ...implementationRoots()], exclusions: [] });
  const freeze = createLinkFreeze(plan, join(output, 'freeze'));
  while (Date.now() <= freeze.publishedAtMs) await setTimeout(1);
  const start = Date.now();
  const verify = () => verifyLinkFreeze(freeze.path, freeze.sha256, start, freeze.publishedAtMs);
  verify();
  const topology = parse(join(output, 'freeze/topology.json'));
  checkRoots(topology, specPath, reader);
  const before = metadata(topology, reader);
  verify();
  assert.deepEqual(metadata(topology, reader), before, 'metadata changed during creation');
  verify();
  const path = join(output, 'completed.json');
  write(path, { version: 2, specPath, reader, freeze, metadata: before, ...limits });
  return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
}
export function verifyMetadataFreeze(anchor, originalStartupMs) {
  const { path, sha256, publishedAtMs } = anchor, data = readFileSync(path);
  assert.equal(hash(data), sha256, 'metadata receipt changed');
  const receipt = JSON.parse(data), output = realpathSync.native(dirname(path));
  assert.equal(receipt.version, 2);
  absolute(receipt.specPath); absolute(receipt.reader);
  assert.equal(realpathSync.native(path), join(output, 'completed.json'), 'receipt path mismatch');
  assert(Number.isSafeInteger(originalStartupMs) && Number.isSafeInteger(publishedAtMs) && publishedAtMs >= 0 &&
    receipt.freeze.publishedAtMs <= publishedAtMs && lstatSync(path).mtimeMs <= publishedAtMs &&
    publishedAtMs < originalStartupMs, 'late freeze');
  assert.deepEqual(readdirSync(output).sort(), ['completed.json', 'freeze', 'plan.json'], 'unexpected metadata receipt inventory');
  assert.equal(receipt.freeze.path, join(output, 'freeze/completed.json'), 'freeze path mismatch');
  const verify = () => verifyLinkFreeze(receipt.freeze.path, receipt.freeze.sha256, originalStartupMs, receipt.freeze.publishedAtMs);
  verify();
  const topology = parse(join(output, 'freeze/topology.json'));
  checkRoots(topology, receipt.specPath, receipt.reader);
  assert.deepEqual(metadata(topology, receipt.reader), receipt.metadata, 'metadata changed');
  verify();
  assert.deepEqual(metadata(topology, receipt.reader), receipt.metadata, 'metadata changed during consumption');
  verify();
  return { consistent: true, paths: pathsOf(topology).length, ...limits };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Freeze macOS metadata with unchanged link/file freezes. See COMPILER-METADATA.md.
Usage: node check.mjs create SPEC.json NEW_OUTPUT_DIRECTORY READER
       node check.mjs verify REQUEST.json
Spec: {version:1,roots:[normalized absolute paths],exclusions:[]}.
Request: {anchor:{path,sha256,publishedAtMs},originalStartupMs}.
Creation is exclusive and preserves partial failures. Verification runs only the
frozen read-only reader; it does not create a guest or execute a candidate.
Pass original startup and external publication times, never a retry's time.
Exit 0: bounded consistency; 1: refusal; 2: usage.
Example: node check.mjs create /tmp/resources.json /tmp/new-freeze /tmp/metadata-reader`);
  else if ((args[0] === 'create' && args.length === 4) || (args[0] === 'verify' && args.length === 2)) {
    try {
      if (args[0] === 'create') console.log(JSON.stringify(await createMetadataFreeze(args[1], args[2], args[3])));
      else { const request = parse(args[1]); console.log(JSON.stringify(verifyMetadataFreeze(request.anchor, request.originalStartupMs))); }
    } catch (error) { console.error(JSON.stringify({ code: 'METADATA_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
