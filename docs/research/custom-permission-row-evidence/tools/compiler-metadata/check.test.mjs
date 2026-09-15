import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, realpathSync, mkdirSync, symlinkSync, chmodSync, unlinkSync, lstatSync, copyFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
const { createMetadataFreeze, verifyMetadataFreeze } = await import(process.env.METADATA_CHECKER ?? './check.mjs');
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
    f.anchor = await createMetadataFreeze(spec, out, f.reader);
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
    writeFileSync(file + '/..namedfork/rsrc', Buffer.alloc(128 * 1024 * 1024 + 1, 7));
    const child = spawnSync(reader, [file], { encoding: 'utf8' });
    assert.equal(child.status, 1); assert.match(child.stderr, /metadata exceeds 128 MiB/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

for (const size of [68978124, 128 * 1024 * 1024]) {
  test('large resource fork consumes full bytes at ' + size, () => fixture(f => {
    const row = parse(f.anchor.path).metadata[f.file];
    const attr = row.xattrs.find(a => a.nameHex === Buffer.from('com.apple.ResourceFork').toString('hex'));
    const bytes = readFileSync(f.file + '/..namedfork/rsrc');
    assert.equal(attr.bytes, size); assert.equal(attr.sha256, hash(bytes));
    const ordinary = hash(readFileSync(f.file));
    bytes[bytes.length - 1] ^= 1;
    writeFileSync(f.file + '/..namedfork/rsrc', bytes);
    assert.equal(hash(readFileSync(f.file)), ordinary);
    assert.throws(f.check, /metadata changed/);
  }, f => writeFileSync(f.file + '/..namedfork/rsrc', Buffer.alloc(size, 7))));
}

for (const [name, mutate] of [
  ['old protocol', value => { value.version = 1; }],
  ['negative length', value => { value.xattrs[0].bytes = -1; }],
  ['fractional length', value => { value.xattrs[0].bytes = 0.5; }],
  ['oversized length', value => { value.xattrs[0].bytes = 128 * 1024 * 1024 + 1; }],
  ['short digest', value => { value.xattrs[0].sha256 = '00'; }],
  ['duplicate name', value => { value.xattrs.push(value.xattrs[0]); }],
  ['NUL name', value => { value.xattrs[0].nameHex = '6100'; }],
  ['extra field', value => { value.xattrs[0].value = '00'; }],
  ['aggregate limit', value => { value.xattrs = [1, 2, 3].map(n => ({nameHex: '6' + n, bytes: 128 * 1024 * 1024, sha256: '0'.repeat(64)})); }],
]) test('consumer refuses native digest protocol ' + name, async () => {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'metadata-protocol-')));
  try {
    const subject = join(root, 'subject'), spec = join(root, 'spec.json'), fake = join(root, 'reader');
    writeFileSync(subject, 'ordinary');
    const value = { version: 2, mode: 33188, uid: 0, gid: 0, flags: 0, acl: '',
      xattrs: [{ nameHex: '61', bytes: 0, sha256: hash(Buffer.alloc(0)) }] };
    mutate(value);
    writeFileSync(fake, '#!' + process.execPath + '\nconsole.log(' + JSON.stringify(JSON.stringify(value)) + ');\n');
    chmodSync(fake, 0o755); write(spec, {version: 1, roots: [subject], exclusions: []});
    await assert.rejects(createMetadataFreeze(spec, join(root, 'freeze'), fake),
      /native digest protocol|invalid xattr|duplicate\/NUL|aggregate metadata|deep-equal/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('full consumer refuses resource fork beyond 128 MiB', async () => {
  await assert.rejects(fixture(() => {}, f => {
    writeFileSync(f.file + '/..namedfork/rsrc', Buffer.alloc(128 * 1024 * 1024 + 1, 7));
  }), /metadata exceeds 128 MiB/);
});
test('native digest of empty attribute matches independent empty SHA-256', () => fixture(f => {
  const attr = parse(f.anchor.path).metadata[f.file].xattrs.find(a => a.nameHex === Buffer.from('org.modaliser.empty').toString('hex'));
  assert.equal(attr.bytes, 0); assert.equal(attr.sha256, hash(Buffer.alloc(0)));
}, f => xattr(f.file, 'org.modaliser.empty', '')));

test('control inventory refuses omitted archive and scanned header roots', async () => {
  const { verifyControlInputs } = await import('./controls.mjs');
  assert.equal(typeof verifyControlInputs, 'function', 'actual control consumer must validate its required roots');
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'metadata-inventory-')));
  try {
    const { dirname } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const source = dirname(fileURLToPath(import.meta.url));
    const compiler = join(root, 'clang'), sdk = join(root, 'sdk'), header = join(root, 'header.h');
    mkdirSync(sdk);
    const inputs = [compiler, join(sdk, 'SDKSettings.json'), join(source, 'read.c'), header];
    for (const path of [compiler, join(sdk, 'SDKSettings.json'), header]) writeFileSync(path, 'fixture');
    const build = {compiler, sdk, inputs: Object.fromEntries(inputs.map(path => [path, hash(readFileSync(path))]))};
    writeFileSync(join(root, 'dependencies.stdout'), 'metadataReader: ' + [join(source, 'read.c'), header].join(' ') + '\n');
    write(join(root, 'build-inputs-plan.json'), {version: 1, roots: inputs, exclusions: []});
    const archives = ['/tmp/k15-modaliser-final.zip', '/tmp/k15-vscode.zip', '/tmp/modaliser-k141-current.tgz', '/tmp/modaliser-k159-companion.tgz'];
    const roots = [...archives, fileURLToPath(new URL('../../../custom-permission-entry-history-evidence/procedure/setup-archives.json', import.meta.url)),
      '/Applications/Xcode.app/Contents/Developer/Toolchains/XcodeDefault.xctoolchain/usr/bin/swift-frontend',
      '/usr/bin/xattr', '/bin/chmod', '/usr/bin/chflags', '/usr/bin/unzip', join(root, 'build.json'), join(root, 'dependencies.stdout'),
      ...inputs.filter(path => !path.startsWith(source + '/'))];
    write(join(root, 'spec.json'), {version: 1, roots, exclusions: []});
    verifyControlInputs(root, build);
    write(join(root, 'spec.json'), {version: 1, roots: roots.filter(path => path !== archives[0]), exclusions: []});
    assert.throws(() => verifyControlInputs(root, build), /control metadata roots/);
    write(join(root, 'spec.json'), {version: 1, roots, exclusions: []});
    delete build.inputs[header];
    assert.throws(() => verifyControlInputs(root, build), /dependency scan inputs/);
    build.inputs[header] = hash(readFileSync(header));
    write(join(root, 'build-inputs-plan.json'), {version: 1, roots: inputs.filter(path => path !== header), exclusions: []});
    assert.throws(() => verifyControlInputs(root, build), /control build roots/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('anchored consumer refuses a replaced reader before executing it', () => fixture(f => {
  const sentinel = join(f.root, 'executed');
  writeFileSync(f.reader, '#!' + process.execPath + '\nrequire("node:fs").writeFileSync(' + JSON.stringify(sentinel) + ', "executed");\n');
  assert.throws(f.check);
  assert.equal(existsSync(sentinel), false, 'replacement reader must never execute');
}, f => { f.reader = join(f.root, 'reader'); copyFileSync(reader, f.reader); }));
