import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, join, dirname, isAbsolute, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createLinkFreeze, verifyLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const implementations = () => [here, join(dirname(here), 'link-freeze'), join(dirname(here), 'freeze'), realpathSync.native(process.execPath)];
const write = (p, v) => writeFileSync(p, JSON.stringify(v, null, 2) + '\n', { flag: 'wx' });
const parse = p => JSON.parse(readFileSync(p));
const sorted = obj => Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
function absolute(p) {
  assert(typeof p === 'string' && isAbsolute(p) && resolve(p) === p, 'normalized absolute path required'); return p;
}
function logical(p) {
  assert(typeof p === 'string' && p.length > 0 && !isAbsolute(p) && !p.includes('\\') &&
    p.split('/').every(x => x && x !== '.' && x !== '..'), 'normalized relative source path required'); return p;
}
function object(v) { assert(v && typeof v === 'object' && !Array.isArray(v), 'object required'); return v; }
function map(v) {
  object(v); assert(Object.keys(v).length > 0, 'nonempty source map required');
  for (const [p, digest] of Object.entries(v)) {
    logical(p); assert(typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest), 'source SHA256 required');
  }
  return sorted(v);
}
function inventory(specPath, copyRoot) {
  const files = {}, copies = {}, builds = {};
  function bytes(p) {
    absolute(p); const b = readFileSync(p), sha256 = hash(b);
    if (Object.hasOwn(files, p)) assert.equal(files[p], sha256, 'input changed during inventory: ' + p);
    files[p] = sha256; return b;
  }
  const json = p => JSON.parse(bytes(p));
  const spec = json(specPath); assert.equal(spec.version, 1); absolute(spec.repo);
  assert(Array.isArray(spec.builds) && spec.builds.length > 0, 'builds required');
  assert(spec.provenance === undefined || Array.isArray(spec.provenance), 'provenance paths required');
  for (const p of spec.provenance ?? []) bytes(p);
  // Match the retained recipes' source scope. Excluded directory names are
  // historical boundaries, never a claim of complete compiler dependencies.
  const current = {}, linkContainers = new Set();
  function scan(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (['.git', '.build'].includes(entry.name)) continue;
      const p = join(dir, entry.name);
      if (entry.isDirectory()) scan(p);
      else if (entry.isSymbolicLink()) linkContainers.add(dir);
      else { assert(entry.isFile(), 'unsupported source entry: ' + p); current[relative(spec.repo, p)] = hash(bytes(p)); }
    }
  }
  scan(join(spec.repo, 'Sources')); scan(join(spec.repo, '.build/checkouts'));
  for (const p of ['Package.swift', 'Package.resolved', '.build/workspace-state.json']) current[p] = hash(bytes(join(spec.repo, p)));
  for (const build of spec.builds) {
    assert(/^[a-z][a-z0-9-]*$/.test(build.name) && !Object.hasOwn(builds, build.name), 'unique build name required');
    const receipt = json(build.receipt);
    let before, during;
    if (build.before || build.during) {
      assert.equal(receipt.passed, true, 'instrument build failed');
      before = map(json(build.before)); during = map(json(build.during));
    } else {
      assert.equal(receipt.status, 0, 'reference build failed'); before = map(receipt.before); during = map(receipt.during);
    }
    assert.deepEqual(sorted(current), before, 'original source membership or bytes changed: ' + build.name);
    for (const p of Object.keys(before)) assert(Object.hasOwn(during, p), 'removed original source: ' + p);
    const replacements = object(build.replacements);
    const changed = Object.keys(during).filter(p => before[p] !== during[p]).sort();
    const mapped = Object.keys(replacements).map(logical);
    if (build.engine) {
      logical(build.engine.path); assert(!mapped.includes(build.engine.path), 'duplicate engine mapping'); mapped.push(build.engine.path);
    }
    assert.deepEqual(mapped.sort(), changed, 'replacement coverage must equal changed/added sources');
    const entries = {};
    for (const [p, sha256] of Object.entries(during)) {
      if (before[p] === sha256) { entries[p] = { path: join(spec.repo, p), sha256, copied: false }; continue; }
      let b;
      if (p === build.engine?.path) {
        const { marker, insertion } = build.engine;
        assert(typeof marker === 'string' && marker && typeof insertion === 'string' && insertion, 'engine insertion required');
        const original = bytes(join(spec.repo, p)).toString('utf8');
        assert.equal(original.split(marker).length, 2, 'engine marker must occur exactly once');
        b = Buffer.from(original.replace(marker, insertion + marker));
      } else b = bytes(replacements[p]);
      assert.equal(hash(b), sha256, 'source identity: ' + build.name + '/' + p);
      const destination = join(copyRoot, build.name, p); copies[destination] = b;
      entries[p] = { path: destination, sha256, copied: true };
    }
    builds[build.name] = { entries: sorted(entries), receipt: build.receipt };
  }
  return { subjects: { files: sorted(files), builds: sorted(builds),
    scanExclusions: ['.git', '.build'], linkContainers: [...linkContainers].sort() }, copies };
}
function roots(subjects, copies) {
  const candidates = [...new Set([...implementations(), copies, ...subjects.linkContainers])];
  const direct = candidates.filter(p => !candidates.some(d => p !== d && p.startsWith(d + sep)));
  return [...new Set([...direct, ...Object.keys(subjects.files).filter(p => !direct.some(d => p === d || p.startsWith(d + sep)))])];
}
function checkCopies(copies) {
  for (const [p, b] of Object.entries(copies)) assert.equal(hash(readFileSync(p)), hash(b), 'reconstructed copy changed: ' + p);
}
export function createSourceFreeze(specPath, outputDirectory) {
  specPath = absolute(resolve(specPath));
  const output = join(realpathSync.native(dirname(resolve(outputDirectory))), resolve(outputDirectory).split(sep).at(-1));
  const copyRoot = join(output, 'copies');
  const first = inventory(specPath, copyRoot);
  mkdirSync(output); mkdirSync(copyRoot);
  for (const [p, b] of Object.entries(first.copies)) {
    mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, b, { flag: 'wx' });
  }
  const plan = join(output, 'plan.json');
  write(plan, { version: 1, roots: roots(first.subjects, copyRoot), exclusions: [] });
  const freeze = createLinkFreeze(plan, join(output, 'freeze'));
  const second = inventory(specPath, copyRoot);
  assert.deepEqual(second.subjects, first.subjects, 'source inputs changed during freeze'); checkCopies(second.copies);
  const path = join(output, 'completed.json');
  write(path, { version: 1, specPath, subjects: first.subjects, freeze,
    completeEnvironment: false, nativeAdmission: false });
  return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
}
export function verifySourceFreeze(anchor, originalStartupMs) {
  const data = readFileSync(absolute(anchor.path)); assert.equal(hash(data), anchor.sha256, 'source receipt digest changed');
  const receipt = JSON.parse(data), output = realpathSync.native(dirname(anchor.path));
  assert.equal(receipt.version, 1);
  assert(Number.isSafeInteger(anchor.publishedAtMs) && anchor.publishedAtMs >= 0 && Number.isSafeInteger(originalStartupMs) &&
    receipt.freeze.publishedAtMs <= anchor.publishedAtMs && lstatSync(anchor.path).mtimeMs <= anchor.publishedAtMs &&
    anchor.publishedAtMs < originalStartupMs, 'late source freeze');
  assert.deepEqual(readdirSync(output).sort(), ['completed.json', 'copies', 'freeze', 'plan.json'], 'source output membership changed');
  assert.equal(receipt.freeze.path, join(output, 'freeze/completed.json'), 'freeze path mismatch');
  const verify = () => verifyLinkFreeze(receipt.freeze.path, receipt.freeze.sha256, originalStartupMs, receipt.freeze.publishedAtMs);
  verify();
  const copyRoot = join(output, 'copies'), current = inventory(receipt.specPath, copyRoot);
  assert.deepEqual(current.subjects, receipt.subjects, 'source inventory changed'); checkCopies(current.copies);
  const topology = parse(join(output, 'freeze/topology.json'));
  assert.deepEqual(topology.exclusions, [], 'source freeze permits no exclusions');
  // Require original aliases as well as resolved identities; a target-only freeze
  // is insufficient even when its ordinary bytes match every semantic read.
  for (const p of roots(current.subjects, copyRoot)) assert(topology.roots.some(r =>
    r.path === p && r.resolved === realpathSync.native(p)), 'unenumerated source/implementation root: ' + p);
  verify();
  return { consistent: true, builds: Object.fromEntries(Object.entries(current.subjects.builds).map(([name, b]) =>
    [name, { entries: Object.keys(b.entries).length, copied: Object.values(b.entries).filter(e => e.copied).length }])),
    completeEnvironment: false, nativeAdmission: false, nativeQualification: false, signatureTrustVerified: false };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Reconstruct and freeze recorded build source maps without a build or guest.
Usage: node check.mjs create SPEC.json NEW_DIRECTORY
       node check.mjs verify REQUEST.json
REQUEST contains {anchor:{path,sha256,publishedAtMs},originalStartupMs}.
Creation is exclusive; preserve failed outputs and use a new directory.
Verification reads current originals, receipts, copied sources and tools.
Missing/changed input refuses; never replace the original startup time.
See SOURCE.md for the source-only scope and actual spec. JSON results/errors.
Exit 0: bounded consistency; 1: refusal; 2: usage.
Examples: node check.mjs create /tmp/source-spec.json /tmp/new-source-freeze
          node check.mjs verify /tmp/source-request.json`);
  else if ((args[0] === 'create' && args.length === 3) || (args[0] === 'verify' && args.length === 2)) {
    try {
      const request = args[0] === 'verify' ? parse(args[1]) : null;
      console.log(JSON.stringify(request ? verifySourceFreeze(request.anchor, request.originalStartupMs) : createSourceFreeze(args[1], args[2])));
    } catch (e) { console.error(JSON.stringify({ code: 'SOURCE_REFUSED', reason: e.message, nativeAdmission: false })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
