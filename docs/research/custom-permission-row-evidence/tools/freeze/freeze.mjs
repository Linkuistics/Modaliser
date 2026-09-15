import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, lstatSync, realpathSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname, join, isAbsolute, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const inside = (path, root) => path === root || path.startsWith(root + sep);
function statIfPresent(path) {
  try { return lstatSync(path); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
function canonical(path) {
  assert(typeof path === 'string' && isAbsolute(path) && resolve(path) === path, 'expected normalized absolute path');
  // Existing ancestor aliases (e.g. macOS /tmp) are resolved and pinned. A
  // symlink at the subject itself is refused, never silently followed.
  const stat = statIfPresent(path);
  if (stat) {
    assert(!stat.isSymbolicLink(), 'symlink input: ' + path);
    return realpathSync(path);
  }
  assert(path !== dirname(path), 'missing filesystem root');
  return join(canonical(dirname(path)), path.slice(dirname(path).length + 1));
}
function planAt(path, output) {
  const bytes = readFileSync(path), plan = JSON.parse(bytes);
  assert.equal(plan.version, 1);
  assert(Array.isArray(plan.roots) && plan.roots.length > 0, 'nonempty roots required');
  assert(Array.isArray(plan.exclusions), 'explicit exclusions required');
  const roots = plan.roots.map(p => ({ path: p, canonical: canonical(p) }));
  roots.forEach((r, i) => {
    assert(existsSync(r.path), 'missing input root: ' + r.path);
    for (const other of roots.slice(0, i)) assert(!inside(r.canonical, other.canonical) && !inside(other.canonical, r.canonical), 'overlapping roots');
    assert(!inside(output, r.canonical) && !inside(r.canonical, output), 'freeze output must be external to roots');
  });
  const exclusions = plan.exclusions.map(p => ({ path: p, canonical: canonical(p) }));
  exclusions.forEach((e, i) => {
    assert(roots.some(r => e.canonical !== r.canonical && inside(e.canonical, r.canonical)), 'exclusion must be strictly inside a root');
    for (const other of exclusions.slice(0, i)) assert(!inside(e.canonical, other.canonical) && !inside(other.canonical, e.canonical), 'overlapping exclusions');
    assert(!inside(canonical(path), e.canonical), 'plan cannot be an exclusion');
  });
  assert(!inside(canonical(path), output), 'plan must be external to output');
  return { path, canonical: canonical(path), sha256: hash(bytes), roots, exclusions };
}
function inventory(plan) {
  const entries = {};
  function visit(path) {
    if (plan.exclusions.some(e => inside(path, e.canonical))) return;
    const before = lstatSync(path, { bigint: true });
    assert(!before.isSymbolicLink(), 'symlink input: ' + path);
    assert(before.isFile() || before.isDirectory(), 'unsupported input: ' + path);
    entries[path] = { kind: before.isDirectory() ? 'directory' : 'file', mode: Number(before.mode & 0o7777n) };
    if (before.isDirectory()) {
      for (const child of readdirSync(path).sort()) visit(join(path, child));
    } else {
      entries[path].sha256 = hash(readFileSync(path));
      entries[path].bytes = Number(before.size);
      const after = lstatSync(path, { bigint: true });
      for (const key of ['dev', 'ino', 'size', 'mtimeNs', 'ctimeNs', 'mode']) assert.equal(after[key], before[key], 'input changed during read: ' + path);
    }
  }
  for (const root of plan.roots) visit(root.canonical);
  return entries;
}

export function createFreeze(planPath, outputDirectory) {
  planPath = resolve(planPath); outputDirectory = canonical(resolve(outputDirectory));
  const startedAtMs = Date.now(), plan = planAt(planPath, outputDirectory);
  for (const exclusion of plan.exclusions) {
    assert(!existsSync(exclusion.canonical) || (lstatSync(exclusion.canonical).isDirectory() && readdirSync(exclusion.canonical).length === 0), 'exclusion already contains input: ' + exclusion.path);
  }
  mkdirSync(outputDirectory); // Exclusive ownership; failure preserves partial output.
  const before = inventory(plan);
  write(join(outputDirectory, 'before.json'), before);
  const after = inventory(plan);
  assert.deepEqual(after, before, 'inventory changed during freeze');
  assert.deepEqual(planAt(planPath, outputDirectory), plan, 'plan changed during freeze');
  write(join(outputDirectory, 'after.json'), after);
  const receipt = { version: 1, plan, outputDirectory, startedAtMs, completedAtMs: Date.now(),
    before: hash(readFileSync(join(outputDirectory, 'before.json'))),
    after: hash(readFileSync(join(outputDirectory, 'after.json'))),
    nativeAdmission: false, nativeQualification: false };
  const path = join(outputDirectory, 'completed.json');
  write(path, receipt);
  const sha256 = hash(readFileSync(path));
  // Publication time lives in the external anchor, never inside the bytes
  // whose publication it times. The caller must persist this whole anchor.
  return { path, sha256, publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
}

export function verifyFreeze(receiptPath, expectedDigest, startedAtMs, publishedAtMs) {
  assert(Number.isSafeInteger(startedAtMs) && startedAtMs >= 0, 'startup time required');
  const bytes = readFileSync(receiptPath);
  assert.equal(hash(bytes), expectedDigest, 'receipt digest changed');
  const receipt = JSON.parse(bytes);
  assert.equal(receipt.version, 1);
  assert(Number.isSafeInteger(publishedAtMs) && publishedAtMs >= 0, 'publication time required');
  assert(Number.isSafeInteger(receipt.startedAtMs) && receipt.startedAtMs >= 0 &&
    Number.isSafeInteger(receipt.completedAtMs) && receipt.completedAtMs >= receipt.startedAtMs &&
    receipt.completedAtMs <= publishedAtMs && publishedAtMs < startedAtMs &&
    lstatSync(receiptPath).mtimeMs <= publishedAtMs, 'late freeze');
  const output = canonical(resolve(dirname(receiptPath)));
  assert.equal(output, receipt.outputDirectory, 'receipt location changed');
  assert.deepEqual(readdirSync(output).sort(), ['after.json', 'before.json', 'completed.json'], 'unexpected freeze output inventory');
  const plan = planAt(receipt.plan.path, output);
  assert.deepEqual(plan, receipt.plan, 'plan changed');
  for (const name of ['before', 'after']) assert.equal(hash(readFileSync(join(output, name + '.json'))), receipt[name], 'manifest changed: ' + name);
  const before = json(join(output, 'before.json'));
  assert.deepEqual(json(join(output, 'after.json')), before, 'freeze inventories differ');
  assert.deepEqual(inventory(plan), before, 'current input inventory changed');
  assert.deepEqual(planAt(plan.path, output), plan, 'plan changed during verification');
  return { consistent: true, receiptSHA256: expectedDigest, files: Object.keys(before).length,
    publishedAtMs, nativeAdmission: false, nativeQualification: false };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Freeze declared inputs and verify an externally anchored completed receipt.
Usage: node freeze.mjs create PLAN.json NEW_OUTPUT_DIRECTORY
       node freeze.mjs verify COMPLETED.json EXPECTED_SHA256 STARTUP_EPOCH_MS PUBLICATION_EPOCH_MS
PLAN has version:1, absolute roots (files/recursive directories) and exclusions.
Exclusions must be absent or empty outputs at creation. Symlinks refuse.
The output directory must be new and external; failures preserve partial files.
Verification is read-only. Supply the trusted receipt digest, publication and original startup
time, never a new current time to rescue a late freeze. Native admission is false.
Exit 0: consistency passed; 1: failure (preserve evidence); 2: usage.
Examples: node freeze.mjs create /tmp/plan.json /tmp/new-freeze
          node freeze.mjs verify /tmp/new-freeze/completed.json <sha256> <startup-ms> <publication-ms>`);
  else if ((args[0] === 'create' && args.length === 3) || (args[0] === 'verify' && args.length === 5)) {
    try { console.log(JSON.stringify(args[0] === 'create' ? createFreeze(args[1], args[2]) : verifyFreeze(args[1], args[2], Number(args[3]), Number(args[4])))); }
    catch (error) { console.error(JSON.stringify({ code: 'FREEZE_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
