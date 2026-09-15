import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, lstatSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import { createReferenceFreeze, verifyReferenceFreeze, bootstrapPaths } from './check.mjs';
import { createLinkFreeze } from '../link-freeze/link-freeze.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const write = (path, value) => writeFileSync(path, JSON.stringify(value));
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'reference-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = join(root, 'repo'); mkdirSync(join(repo, 'Sources/Modaliser/Scheme'), { recursive: true });
  const maps = {};
  for (const path of bootstrapPaths) { writeFileSync(join(repo, path), path); maps[path] = hash(path); }
  const spec = { version: 1, repo, expected: {} };
  for (const role of ['rejected', 'repaired']) {
    const binary = join(root, role); writeFileSync(binary, role);
    spec.expected[role] = hash(role);
    const receipt = { status: 0, binary, binarySHA256: hash(role), before: maps, during: maps };
    spec[role + 'Receipt'] = join(root, role + '.json'); write(spec[role + 'Receipt'], receipt);
    spec[role + 'Copy'] = join(root, role + '-copy.json'); write(spec[role + 'Copy'], receipt);
  }
  const binary = join(root, 'instrumented'); writeFileSync(binary, 'instrumented');
  spec.expected.instrumented = hash('instrumented');
  const bootstrap = bootstrapPaths.map(path => ({ path, sha256: maps[path] }));
  const instrument = { passed: true, binary, binarySHA256: hash('instrumented'), bootstrap };
  const documents = { instrumentResult: instrument, instrumentBuild: { passed: true, result: instrument },
    instrumentBefore: maps, instrumentDuring: maps, replacements: { sourceMap: {}, engine: { path: 'Sources/Modaliser/SchemeEngine.swift' } } };
  for (const [key, value] of Object.entries(documents)) { spec[key] = join(root, key + '.json'); write(spec[key], value); }
  const path = join(root, 'spec.json'); write(path, spec);
  return { root, repo, path, spec, edit: (key, fn) => { const p = spec[key]; const data = JSON.parse(readFileSync(p)); fn(data); write(p, data); } };
}
async function frozen(t) {
  const f = fixture(t), anchor = createReferenceFreeze(f.path, join(f.root, 'frozen'));
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const start = Date.now();
  return { ...f, anchor, start, consume: () => verifyReferenceFreeze(anchor.path, anchor.sha256, start, anchor.publishedAtMs) };
}
test('matching references and all bootstrap maps pass without native admission', async t => {
  const f = await frozen(t), result = f.consume();
  assert.equal(result.consistent, true); assert.equal(result.bootstrap.length, 6);
  assert.deepEqual(Object.keys(result.binaries).sort(), ['instrumented', 'rejected', 'repaired']);
  assert.equal(result.nativeAdmission, false); assert.equal(result.completeEnvironment, false);
});
for (const role of ['rejected', 'repaired', 'instrumented']) {
  test('missing ' + role + ' executable refuses consumption', async t => {
    const f = await frozen(t); rmSync(join(f.root, role)); assert.throws(f.consume, /missing input/);
  });
  test('changed ' + role + ' executable refuses consumption', async t => {
    const f = await frozen(t); writeFileSync(join(f.root, role), 'changed'); assert.throws(f.consume, /topology changed/);
  });
}
test('late freeze refuses with the original start', async t => {
  const f = await frozen(t);
  assert.throws(() => verifyReferenceFreeze(f.anchor.path, f.anchor.sha256, f.anchor.publishedAtMs, f.anchor.publishedAtMs), /late freeze/);
});
test('bootstrap differs in an original during map', t => {
  const f = fixture(t); f.edit('rejectedReceipt', r => { r.during[bootstrapPaths[0]] = hash('bad'); });
  // Preserve exact copied receipt so the intended bootstrap comparison is reached.
  writeFileSync(f.spec.rejectedCopy, readFileSync(f.spec.rejectedReceipt));
  assert.throws(() => createReferenceFreeze(f.path, join(f.root, 'frozen')), /bootstrap mismatch/);
});
test('copied receipt differs', t => {
  const f = fixture(t); f.edit('rejectedCopy', r => { r.status = 1; });
  assert.throws(() => createReferenceFreeze(f.path, join(f.root, 'frozen')), /copied receipt mismatch/);
});
test('bootstrap replacement refuses even with matching bytes', t => {
  const f = fixture(t); f.edit('replacements', r => { r.sourceMap[bootstrapPaths[0]] = { source: join(f.repo, bootstrapPaths[0]), sha256: hash(bootstrapPaths[0]) }; });
  assert.throws(() => createReferenceFreeze(f.path, join(f.root, 'frozen')), /bootstrap replacement/);
});
test('missing bootstrap entry refuses', t => {
  const f = fixture(t); f.edit('instrumentBefore', r => { delete r[bootstrapPaths[5]]; });
  assert.throws(() => createReferenceFreeze(f.path, join(f.root, 'frozen')), /bootstrap mismatch/);
});
test('wrong reference digest refuses before freeze', t => {
  const f = fixture(t); f.spec.expected.repaired = hash('other'); write(f.path, f.spec);
  assert.throws(() => createReferenceFreeze(f.path, join(f.root, 'frozen')), /reference identity/);
});
test('changed bootstrap after publication refuses', async t => {
  const f = await frozen(t); writeFileSync(join(f.repo, bootstrapPaths[2]), 'changed'); assert.throws(f.consume, /topology changed/);
});
test('changed replacement source refuses consumption', async t => {
  const f = fixture(t), source = join(f.root, 'source.swift'); writeFileSync(source, 'source');
  f.edit('replacements', r => { r.sourceMap['Sources/Modaliser/Other.swift'] = { source, sha256: hash('source') }; });
  const anchor = createReferenceFreeze(f.path, join(f.root, 'frozen'));
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  writeFileSync(source, 'changed');
  assert.throws(() => verifyReferenceFreeze(anchor.path, anchor.sha256, Date.now(), anchor.publishedAtMs), /topology changed/);
});
test('valid smaller freeze cannot omit a required bootstrap dependency', async t => {
  const f = await frozen(t), output = join(f.root, 'incomplete'); mkdirSync(output);
  const receipt = JSON.parse(readFileSync(f.anchor.path));
  const plan = JSON.parse(readFileSync(join(f.root, 'frozen/plan.json')));
  const omitted = join(f.repo, bootstrapPaths[0]);
  assert(plan.roots.includes(omitted));
  plan.roots = plan.roots.filter(p => p !== omitted);
  write(join(output, 'plan.json'), plan);
  receipt.freeze = createLinkFreeze(join(output, 'plan.json'), join(output, 'freeze'));
  const path = join(output, 'completed.json'); write(path, receipt);
  const published = Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs));
  while (Date.now() <= published) await setTimeout(1);
  assert.throws(() => verifyReferenceFreeze(path, hash(readFileSync(path)), Date.now(), published), /unenumerated required input/);
});
test('valid subject-only freeze cannot omit the implementation and Node', async t => {
  const f = await frozen(t), output = join(f.root, 'subject-only'); mkdirSync(output);
  const receipt = JSON.parse(readFileSync(f.anchor.path));
  write(join(output, 'plan.json'), { version: 1, roots: Object.keys(receipt.subjects.files), exclusions: [] });
  receipt.freeze = createLinkFreeze(join(output, 'plan.json'), join(output, 'freeze'));
  const path = join(output, 'completed.json'); write(path, receipt);
  const published = Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs));
  while (Date.now() <= published) await setTimeout(1);
  assert.throws(() => verifyReferenceFreeze(path, hash(readFileSync(path)), Date.now(), published), /unenumerated implementation root/);
});
