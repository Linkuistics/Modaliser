import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, realpathSync, mkdirSync, symlinkSync, chmodSync, unlinkSync, lstatSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createMetadataFreeze, verifyMetadataFreeze } from './check.mjs';
import { createLinkFreeze } from '../link-freeze/link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';

const reader = process.env.METADATA_READER;
assert(reader, 'METADATA_READER must name the built reader; no silent skip');
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
const parse = path => JSON.parse(readFileSync(path));
function command(executable, args) {
  const child = spawnSync(executable, args, { encoding: 'utf8' });
  assert(!child.error && child.signal === null && child.status === 0, child.error?.message ?? child.stderr ?? 'launcher failed');
  return child.stdout;
}
const xattr = (path, name, value) => command('/usr/bin/xattr', ['-wx', name, Buffer.from(value).toString('hex'), path]);
async function published(anchor) {
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  return Date.now();
}
async function fixture(action, prepare = () => {}) {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'metadata-test-')));
  try {
    const file = join(root, 'subject'), spec = join(root, 'spec.json'), out = join(root, 'freeze');
    writeFileSync(file, 'same bytes');
    const f = { root, file, spec, out, reader, roots: [file] };
    prepare(f);
    write(spec, { version: 1, roots: f.roots, exclusions: [] });
    f.anchor = await createMetadataFreeze(spec, out, reader);
    f.start = await published(f.anchor);
    f.check = () => verifyMetadataFreeze(f.anchor, f.start);
    f.check();
    await action(f);
  } finally { rmSync(root, { recursive: true, force: true }); }
}
async function editReceipt(f, change) {
  const receipt = parse(f.anchor.path); await change(receipt);
  write(f.anchor.path, receipt);
  f.anchor.sha256 = hash(readFileSync(f.anchor.path));
  f.anchor.publishedAtMs = Math.ceil(Math.max(Date.now(), lstatSync(f.anchor.path).mtimeMs));
  f.start = await published(f.anchor);
}

test('unchanged bytes and binary metadata consume without native admission', () => fixture(f => {
  const result = f.check();
  assert.equal(result.consistent, true); assert.equal(result.nativeAdmission, false);
  const row = parse(f.anchor.path).metadata[f.file];
  const attr = row.xattrs.find(a => a.nameHex === Buffer.from('org.modaliser.fixture').toString('hex'));
  assert.equal(attr.sha256, hash(Buffer.from([0, 255, 10])));
}, f => xattr(f.file, 'org.modaliser.fixture', Buffer.from([0, 255, 10]))));
for (const [name, prepare, mutate] of [
  ['xattr-only change', f => xattr(f.file, 'org.modaliser.fixture', 'before'), f => xattr(f.file, 'org.modaliser.fixture', 'after')],
  ['new empty xattr', () => {}, f => xattr(f.file, 'org.modaliser.empty', '')],
  ['removed xattr', f => xattr(f.file, 'org.modaliser.fixture', 'before'), f => command('/usr/bin/xattr', ['-d', 'org.modaliser.fixture', f.file])],
  ['resource fork change', f => writeFileSync(f.file + '/..namedfork/rsrc', 'resource-before'), f => writeFileSync(f.file + '/..namedfork/rsrc', 'resource-after')],
  ['ACL-only change', () => {}, f => command('/bin/chmod', ['+a', 'everyone allow read', f.file])],
  ['removed ACL', f => command('/bin/chmod', ['+a', 'everyone allow read', f.file]), f => command('/bin/chmod', ['-N', f.file])],
  ['file flags', () => {}, f => command('/usr/bin/chflags', ['hidden', f.file])],
]) test('consumer refuses ' + name + ' with identical ordinary bytes', () => fixture(f => {
  const before = hash(readFileSync(f.file)); mutate(f);
  assert.equal(hash(readFileSync(f.file)), before);
  assert.throws(f.check, /metadata changed/);
}, prepare));
test('newline attribute names remain unambiguous', () => fixture(f => {
  xattr(f.file, 'org.modaliser.line\nbreak', 'after');
  assert.throws(f.check, /metadata changed/);
}, f => xattr(f.file, 'org.modaliser.line\nbreak', 'before')));
for (const [name, mutate] of [
  ['changed file', f => writeFileSync(f.file, 'different bytes')],
  ['missing file', f => unlinkSync(f.file)],
  ['file mode', f => chmodSync(f.file, 0o700)],
]) test('consumer refuses ' + name, () => fixture(f => { mutate(f); assert.throws(f.check); }));
test('recursive directory metadata is included', () => fixture(f => {
  xattr(f.dir, 'org.modaliser.directory', 'changed');
  assert.throws(f.check, /metadata changed/);
}, f => { f.dir = join(f.root, 'directory'); mkdirSync(f.dir); writeFileSync(join(f.dir, 'child'), 'child'); f.roots = [f.dir]; }));
test('added directory member refuses', () => fixture(f => {
  writeFileSync(join(f.dir, 'new'), 'new'); assert.throws(f.check, /topology changed/);
}, f => { f.dir = join(f.root, 'directory'); mkdirSync(f.dir); f.roots = [f.dir]; }));
test('link metadata and final resolved target are separate', () => fixture(f => {
  const metadata = parse(f.anchor.path).metadata;
  assert(metadata[f.link]); assert(metadata[f.file]);
  xattr(f.file, 'org.modaliser.target', 'changed'); assert.throws(f.check, /metadata changed/);
}, f => { f.link = join(f.root, 'alias'); symlinkSync(f.file, f.link); f.roots = [f.link]; }));
test('link-own xattr refuses without changing resolved target', () => fixture(f => {
  command('/usr/bin/xattr', ['-s', '-w', 'org.modaliser.link', 'changed', f.link]);
  assert.throws(f.check, /metadata changed/);
}, f => { f.link = join(f.root, 'alias'); symlinkSync(f.file, f.link); f.roots = [f.link]; }));
test('ancestor alias target metadata is covered but sibling contents are outside scope', () => fixture(f => {
  writeFileSync(join(f.target, 'unrelated'), 'sibling'); f.check();
  xattr(f.target, 'org.modaliser.ancestor', 'changed'); assert.throws(f.check, /metadata changed/);
}, f => {
  f.target = join(f.root, 'target'); mkdirSync(f.target); writeFileSync(join(f.target, 'child'), 'child');
  const alias = join(f.root, 'alias'); symlinkSync(f.target, alias); f.roots = [join(alias, 'child')];
}));
for (const field of ['uid', 'gid', 'flags', 'acl', 'xattrs']) test('consumer rejects fabricated ' + field + ' metadata', () => fixture(async f => {
  await editReceipt(f, receipt => { receipt.metadata[f.file][field] = field === 'acl' ? '00' : field === 'xattrs' ? [] : 123456; });
  assert.throws(f.check, /metadata changed/);
}, f => xattr(f.file, 'org.modaliser.fixture', 'before')));
test('consumer rejects omitted metadata path under a fresh trusted outer anchor', () => fixture(async f => {
  await editReceipt(f, receipt => { delete receipt.metadata[f.file]; }); assert.throws(f.check, /metadata changed/);
}));
test('consumer rejects late publication and original startup substitution', () => fixture(f => {
  assert.throws(() => verifyMetadataFreeze(f.anchor, f.anchor.publishedAtMs), /late freeze/);
  assert.throws(() => verifyMetadataFreeze({ ...f.anchor, publishedAtMs: f.start }, f.start), /late freeze/);
}));
test('consumer rejects changed outer receipt bytes', () => fixture(f => {
  writeFileSync(f.anchor.path, readFileSync(f.anchor.path) + ' '); assert.throws(f.check, /metadata receipt changed/);
}));
test('consumer rejects unexpected output members', () => fixture(f => {
  writeFileSync(join(f.out, 'extra'), 'extra'); assert.throws(f.check, /unexpected metadata receipt inventory/);
}));
test('creation preserves an existing output directory', () => fixture(async f => {
  const before = readFileSync(f.anchor.path);
  await assert.rejects(createMetadataFreeze(f.spec, f.out, reader), /EEXIST/);
  assert.deepEqual(readFileSync(f.anchor.path), before);
}));
test('creation refuses nonempty exclusions', () => fixture(async f => {
  write(f.spec, { version: 1, roots: f.roots, exclusions: [join(f.root, 'excluded')] });
  await assert.rejects(createMetadataFreeze(f.spec, join(f.root, 'excluded-freeze'), reader), /no exclusions/);
}));
test('consumer rejects self-consistent inner freeze omitting the reader root', () => fixture(async f => {
  const receipt = parse(f.anchor.path), planPath = join(f.out, 'plan.json'), plan = parse(planPath);
  plan.roots = plan.roots.filter(path => path !== reader);
  rmSync(join(f.out, 'freeze'), { recursive: true }); write(planPath, plan);
  receipt.freeze = createLinkFreeze(planPath, join(f.out, 'freeze'));
  await editReceipt(f, value => { value.freeze = receipt.freeze; });
  assert.throws(f.check, /unexpected root set/);
}));
test('consumer rejects omitted declared alias even with matching target bytes', () => fixture(async f => {
  const planPath = join(f.out, 'plan.json'), plan = parse(planPath);
  plan.roots = plan.roots.map(path => path === f.link ? f.file : path);
  rmSync(join(f.out, 'freeze'), { recursive: true }); write(planPath, plan);
  const inner = createLinkFreeze(planPath, join(f.out, 'freeze'));
  await editReceipt(f, value => { value.freeze = inner; });
  assert.throws(f.check, /unenumerated required root/);
}, f => { f.link = join(f.root, 'alias'); symlinkSync(f.file, f.link); f.roots = [f.link]; }));
test('native reader refuses missing input and invalid invocation', () => {
  assert.equal(spawnSync(reader, []).status, 2);
  assert.equal(spawnSync(reader, ['/a-definitely-absent-metadata-k232-path']).status, 1);
});
test('native reader refuses an oversized resource fork without truncation', () => {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'metadata-cap-')));
  try {
    const file = join(root, 'subject'); writeFileSync(file, 'ordinary');
    writeFileSync(file + '/..namedfork/rsrc', Buffer.alloc(16 * 1024 * 1024 + 1, 7));
    const child = spawnSync(reader, [file], { encoding: 'utf8' });
    assert.equal(child.status, 1); assert.match(child.stderr, /metadata exceeds 16 MiB/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
