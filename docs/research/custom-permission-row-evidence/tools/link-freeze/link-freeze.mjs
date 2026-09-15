import assert from 'node:assert/strict';
import { lstatSync, readFileSync, readlinkSync, readdirSync, realpathSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, basename, join, isAbsolute, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createFreeze, verifyFreeze, hash } from '../freeze/freeze.mjs';

const read = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const inside = (path, root) => path === root || path.startsWith(root === sep ? root : root + sep);
const mode = stat => Number(stat.mode & 0o7777n);
function normalized(path) {
  assert(typeof path === 'string' && isAbsolute(path) && resolve(path) === path, 'normalized absolute path required');
  return path;
}
function optionalStat(path) {
  try { return lstatSync(path, { bigint: true }); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
function unchanged(before, after, path) {
  for (const key of ['dev', 'ino', 'size', 'mtimeNs', 'ctimeNs', 'mode'])
    assert.equal(after[key], before[key], 'input changed during read: ' + path);
}
function outputAt(path) {
  normalized(path);
  assert(!optionalStat(path)?.isSymbolicLink(), 'output cannot be a symlink');
  return join(realpathSync.native(dirname(path)), basename(path));
}

// Filesystem closure only: callers still own discovery of runtime/build inputs.
function enumerate(specPath, output, creating) {
  const entries = Object.create(null);
  let exclusions = [];
  function resolveLinks(path, missing = false) {
    let parts = [], pending = path.split(sep).filter(Boolean), hops = 0;
    while (pending.length) {
      const component = pending.shift();
      if (component === '.') continue;
      if (component === '..') { parts.pop(); continue; }
      const next = join(sep, ...parts, component), stat = optionalStat(next);
      if (!stat && missing) return resolve(next, ...pending);
      assert(stat, 'missing input: ' + next);
      if (stat.isSymbolicLink()) {
        assert(++hops <= 40, 'link resolution exceeds 40 hops: ' + path);
        // Native realpath preserves kernel link/.. order; Node 26.8.2's JS
        // variant fails the dot-dot control. https://nodejs.org/docs/v26.8.2/api/fs.html#fsrealpathsyncnativepath-options
        const target = readlinkSync(next), resolved = realpathSync.native(next);
        assert(!exclusions.some(e => inside(resolved, e)), 'link targets excluded output: ' + next);
        const resolvedStat = lstatSync(resolved, { bigint: true });
        const record = { kind: 'link', mode: mode(stat), target, resolved,
          resolvedKind: resolvedStat.isDirectory() ? 'directory' : resolvedStat.isFile() ? 'file' : 'unsupported',
          resolvedMode: mode(resolvedStat) };
        if (entries[next]) assert.deepEqual(entries[next], record, 'link changed during enumeration: ' + next);
        entries[next] = record;
        unchanged(stat, lstatSync(next, { bigint: true }), next);
        // Do not normalize '..' before resolving preceding link components.
        if (isAbsolute(target)) parts = [];
        pending = [...target.split(sep).filter(Boolean), ...pending];
      } else {
        if (pending.length) assert(stat.isDirectory(), 'non-directory path component: ' + next);
        parts.push(component);
      }
    }
    return join(sep, ...parts);
  }
  const specCanonical = resolveLinks(normalized(specPath));
  assert(lstatSync(specCanonical).isFile(), 'plan must be a regular file');
  const specBytes = readFileSync(specCanonical), spec = JSON.parse(specBytes);
  assert.equal(spec.version, 1);
  assert(Array.isArray(spec.roots) && spec.roots.length > 0, 'nonempty roots required');
  assert(Array.isArray(spec.exclusions), 'explicit exclusions required');
  const roots = spec.roots.map(path => ({ path: normalized(path), resolved: resolveLinks(path) }));
  roots.forEach((root, i) => {
    for (const other of roots.slice(0, i))
      assert(!inside(root.resolved, other.resolved) && !inside(other.resolved, root.resolved), 'overlapping roots');
  });
  exclusions = spec.exclusions.map(path => {
    normalized(path);
    assert.equal(resolveLinks(path, true), path, 'exclusions must be canonical paths');
    assert(roots.some(root => path !== root.resolved && inside(path, root.resolved)), 'exclusion must be strictly inside a root');
    assert(!inside(specCanonical, path), 'plan cannot be excluded');
    assert(!inside(output, path) && !inside(path, output), 'receipt cannot be excluded');
    if (creating) {
      const stat = optionalStat(path);
      assert(!stat || (stat.isDirectory() && readdirSync(path).length === 0), 'exclusion already contains input: ' + path);
    }
    return path;
  });
  exclusions.forEach((e, i) => {
    for (const other of exclusions.slice(0, i)) assert(!inside(e, other) && !inside(other, e), 'overlapping exclusions');
  });
  for (const entry of Object.values(entries))
    assert(!exclusions.some(e => inside(entry.resolved, e)), 'link targets excluded output');
  const active = new Set(), visited = new Set();
  function visit(path) {
    if (exclusions.some(e => inside(path, e))) return;
    const canonical = resolveLinks(path);
    assert(!inside(canonical, output), 'input points into receipt: ' + path);
    const stat = lstatSync(canonical, { bigint: true });
    assert(stat.isFile() || stat.isDirectory(), 'unsupported input: ' + canonical);
    assert(!exclusions.some(e => inside(canonical, e)), 'input aliases excluded output: ' + path);
    if (stat.isDirectory()) {
      assert(!inside(output, canonical), 'receipt is inside resolved input: ' + canonical);
      assert(!active.has(canonical), 'directory link cycle: ' + path);
      if (visited.has(canonical)) return;
      active.add(canonical);
      const children = readdirSync(canonical).sort();
      entries[canonical] = { kind: 'directory', mode: mode(stat), children: children.filter(name => !exclusions.includes(join(canonical, name))) };
      for (const name of children) visit(join(canonical, name));
      assert.deepEqual(readdirSync(canonical).sort(), children, 'directory changed during enumeration: ' + canonical);
      active.delete(canonical);
      visited.add(canonical);
    } else {
      const bytes = readFileSync(canonical);
      entries[canonical] = { kind: 'file', mode: mode(stat), bytes: bytes.length, sha256: hash(bytes) };
      unchanged(stat, lstatSync(canonical, { bigint: true }), canonical);
    }
  }
  for (const root of roots) visit(root.resolved);
  visit(specCanonical);
  assert.equal(hash(readFileSync(specCanonical)), hash(specBytes), 'plan changed during enumeration');
  return { version: 1, specPath, specCanonical, specSHA256: hash(specBytes), roots, exclusions,
    entries: Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a.localeCompare(b))) };
}

export function createLinkFreeze(specPath, outputDirectory) {
  specPath = resolve(specPath);
  const output = outputAt(resolve(outputDirectory));
  assert(!optionalStat(output), 'output already exists; preserve it and use a new directory');
  const topology = enumerate(specPath, output, true);
  mkdirSync(output);
  const topologyPath = join(output, 'topology.json'), planPath = join(output, 'plan.json');
  write(topologyPath, topology);
  write(planPath, { version: 1, roots: [...Object.entries(topology.entries).filter(([, v]) => v.kind === 'file').map(([path]) => path), topologyPath], exclusions: [] });
  const inner = createFreeze(planPath, join(output, 'files'));
  assert.deepEqual(enumerate(specPath, output, false), topology, 'topology changed during freeze');
  write(join(output, 'completed.json'), { version: 1, output, specPath, topologySHA256: hash(readFileSync(topologyPath)),
    inner, nativeAdmission: false, nativeQualification: false });
  const path = join(output, 'completed.json');
  return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
}

export function verifyLinkFreeze(receiptPath, expectedSHA256, originalStartupMs, publishedAtMs) {
  const bytes = readFileSync(receiptPath);
  assert.equal(hash(bytes), expectedSHA256, 'receipt digest changed');
  const receipt = JSON.parse(bytes), output = outputAt(resolve(dirname(receiptPath)));
  assert.equal(receipt.version, 1);
  assert.equal(output, receipt.output, 'receipt location changed');
  assert.equal(realpathSync.native(receiptPath), join(output, 'completed.json'), 'receipt path changed');
  assert(Number.isSafeInteger(originalStartupMs) && Number.isSafeInteger(publishedAtMs) && publishedAtMs >= 0 &&
    publishedAtMs < originalStartupMs && receipt.inner.publishedAtMs <= publishedAtMs &&
    lstatSync(receiptPath).mtimeMs <= publishedAtMs, 'late freeze');
  assert.deepEqual(readdirSync(output).sort(), ['completed.json', 'files', 'plan.json', 'topology.json'], 'unexpected receipt inventory');
  assert.equal(receipt.inner.path, join(output, 'files', 'completed.json'), 'inner receipt path changed');
  const topologyPath = join(output, 'topology.json');
  assert.equal(hash(readFileSync(topologyPath)), receipt.topologySHA256, 'topology receipt changed');
  const topology = read(topologyPath);
  assert.deepEqual(enumerate(receipt.specPath, output, false), topology, 'topology changed');
  const files = verifyFreeze(receipt.inner.path, receipt.inner.sha256, originalStartupMs, receipt.inner.publishedAtMs);
  assert.deepEqual(enumerate(receipt.specPath, output, false), topology, 'topology changed during verification');
  return { consistent: true, entries: Object.keys(topology.entries).length, files: files.files,
    links: Object.values(topology.entries).filter(v => v.kind === 'link').length,
    nativeAdmission: false, nativeQualification: false };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Freeze recursive filesystem inputs including link topology using k221 receipts.
Usage: node link-freeze.mjs create PLAN.json NEW_OUTPUT_DIRECTORY
       node link-freeze.mjs verify COMPLETED.json SHA256 ORIGINAL_STARTUP_MS PUBLICATION_MS
PLAN: version:1, normalized absolute roots and explicit canonical exclusions.
Links and resolved contents are recorded. Cycles, missing inputs and self-reference refuse.
Exclusions must initially be absent or empty directories; outputs must have an existing parent.
Creation is exclusive, preserves partial failures, and cannot be retried in the same directory.
Verify is read-only. Supply the trusted external anchor and original startup time.
No runtime dependency discovery, xattr/ACL freeze, guest action or native admission.
Exit 0: passed; 1: refusal (preserve evidence); 2: usage.
Examples: node link-freeze.mjs create /tmp/inputs.json /tmp/new-link-freeze
          node link-freeze.mjs verify /tmp/new-link-freeze/completed.json <sha256> <startup-ms> <publication-ms>`);
  else if ((args[0] === 'create' && args.length === 3) || (args[0] === 'verify' && args.length === 5)) {
    try { console.log(JSON.stringify(args[0] === 'create' ? createLinkFreeze(args[1], args[2]) : verifyLinkFreeze(args[1], args[2], Number(args[3]), Number(args[4])))); }
    catch (error) { console.error(JSON.stringify({ code: 'LINK_FREEZE_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
