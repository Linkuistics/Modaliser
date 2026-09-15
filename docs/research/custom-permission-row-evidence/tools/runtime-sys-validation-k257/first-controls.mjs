import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, realpathSync, readdirSync,
  rmSync, symlinkSync, copyFileSync, utimesSync, lstatSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { checkTree, inventory, sha } from './check.mjs';
import { verifyComposition } from '../prepared-composition/check.mjs';
import { createMetadataFreeze, verifyMetadataFreeze } from '../compiler-metadata/check.mjs';
import { outputInventory, preparationPath } from '../prepared-instrument/prepare.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const repo = resolve(tools, '../../../..');
const original = join(repo, 'Sources/Modaliser/SysSync.swift');
const compositionRequest = join(tools, 'composed-k252/retained-request.json');
const instrumentRequest = join(tools, 'prepared-k242/retained-request.json');
const reader = join(tools, 'compiler-metadata-k257/metadata-reader');
const compiler = '/Applications/Xcode.app/Contents/Developer/Toolchains/XcodeDefault.xctoolchain/usr/bin/swiftc';
const sdk = '/Applications/Xcode.app/Contents/Developer/Platforms/MacOSX.platform/Developer/SDKs/MacOSX.sdk';
const sourceMaps = [join(dirname(tools), 'repaired/instrument-build-k203/during.json'),
  join(repo, 'docs/research/custom-permission-entry-history-evidence/procedure/candidate-build.json'),
  join(repo, 'docs/research/custom-permission-verdict-evidence/candidate-build.json')];
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const limits = { completeEnvironment: false, nativeAdmission: false, guestGenerationVerified: false, guestSlotsReserved: 0 };
function requiredRoots(root) {
  return [source, original, ...sourceMaps, compositionRequest, instrumentRequest,
    join(root, 'main.swift'), join(root, 'runtime-sys'), join(root, 'build.json'), join(root, 'scan.json'), compiler,
    join(sdk, 'SDKSettings.json'), join(root, 'generated'), bundlePath(), ...readerRoots()];
}
function readerRoots() {
  const root = join(tools, 'compiler-metadata-k257');
  const implementation = join(tools, 'compiler-metadata');
  const inputs = Object.keys(parse(join(root, 'build.json')).inputs).filter(path =>
    !path.startsWith(implementation + '/') && path !== realpathSync.native(join(sdk, 'SDKSettings.json')));
  // Reader and its implementation are mandatory automatic metadata roots.
  return [...inputs, ...readdirSync(root).sort().filter(name => name !== 'metadata-reader').map(name => join(root, name))];
}
const journal = [];
function run(executable, args, cwd) {
  const startedAtMs = Date.now();
  const child = spawnSync(executable, args, { cwd, env: { PATH: '/usr/bin:/bin', LANG: 'C' },
    encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  const receipt = { executable, args, cwd, startedAtMs, completedAtMs: Date.now(),
    status: child.status, signal: child.signal, error: child.error?.message ?? null,
    stdout: child.stdout ?? '', stderr: child.stderr ?? '' };
  journal.push(receipt);
  assert(child.status === 0 && !child.error && child.signal === null, 'command failed: ' + JSON.stringify(receipt));
  return receipt;
}
async function after(anchor) {
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  return Date.now();
}
function sourceIdentity() {
  const digest = sha(original);
  assert.equal(digest, '74d235173d04abb45aad3d7f1eeacf28564b73f5f4408b21441ce8cae0cad9a9');
  // Every original map occurrence is required to agree; do not pick the first.
  for (const path of sourceMaps) {
    const found = [];
    function walk(value) {
      if (!value || typeof value !== 'object') return;
      for (const [key, child] of Object.entries(value)) {
        if (key === 'Sources/Modaliser/SysSync.swift') found.push(child);
        else walk(child);
      }
    }
    walk(parse(path)); assert(found.length > 0, 'source map missing SysSync: ' + path);
    assert(found.every(value => value === digest), 'historical SysSync differs: ' + path);
  }
  return Object.fromEntries([original, ...sourceMaps, compositionRequest, instrumentRequest,
    ...readdirSync(source).sort().map(name => join(source, name))].map(path => [path, sha(path)]));
}
function bundlePath() {
  const request = parse(instrumentRequest);
  return join(dirname(request.anchor.path), 'work/Modaliser.app/Contents/Resources/Modaliser_Modaliser.bundle/Scheme');
}
function compose() {
  const request = parse(compositionRequest);
  const receipt = parse(request.anchor.path), spec = parse(receipt.specPath);
  assert.deepEqual(spec.resources.instrument, parse(instrumentRequest), 'wrong prepared instrument');
  return verifyComposition(request.anchor, request.originalStartupMs);
}
function exercise(executable, bundle, config, contract) {
  const sys = join(config, 'sys'), result = [];
  const check = () => checkTree(bundle, sys, contract);
  const pass = name => { check(); result.push({ name, outcome: 'pass' }); };
  const reject = (name, mutate, restore, pattern) => {
    mutate();
    try { assert.throws(check, pattern); result.push({ name, outcome: 'refused' }); }
    finally { restore(); }
    check();
  };
  pass('complete source-exact generation');
  const relative = Object.entries(inventory(bundle)).find(([, value]) => value.kind === 'file')[0];
  const file = join(sys, 'scheme', relative), bytes = readFileSync(file), st = lstatSync(file);
  const restore = () => { writeFileSync(file, bytes); utimesSync(file, st.atime, st.mtime); };
  reject('changed bytes despite matching cached fingerprint', () => {
    writeFileSync(file, 'changed');
    const observed = JSON.parse(run(executable, ['cached', bundle, config], dirname(config)).stdout);
    assert.deepEqual(observed, contract);
    assert.equal(readFileSync(file, 'utf8'), 'changed', 'cache control unexpectedly repaired content');
  }, restore, /runtime Scheme tree differs/);
  reject('missing file', () => rmSync(file), restore, /runtime Scheme tree differs/);
  reject('added file', () => writeFileSync(join(sys, 'scheme/extra.scm'), 'extra'),
    () => rmSync(join(sys, 'scheme/extra.scm')), /runtime Scheme tree differs/);
  reject('added empty directory', () => mkdirSync(join(sys, 'scheme/extra')),
    () => rmSync(join(sys, 'scheme/extra'), { recursive: true }), /runtime Scheme tree differs/);
  reject('linked file', () => { rmSync(file); symlinkSync(join(bundle, relative), file); },
    () => { rmSync(file); restore(); }, /link or special file refused/);
  for (const [name, pattern] of [['README.md', /runtime README differs/], ['.bundle-fingerprint', /runtime fingerprint differs/]]) {
    const path = join(sys, name), originalBytes = readFileSync(path);
    reject('changed ' + name, () => writeFileSync(path, 'wrong'), () => writeFileSync(path, originalBytes), pattern);
    reject('missing ' + name, () => rmSync(path), () => writeFileSync(path, originalBytes), /membership differs/);
  }
  reject('extra sys root entry', () => writeFileSync(join(sys, 'extra'), 'x'),
    () => rmSync(join(sys, 'extra')), /membership differs/);
  pass('complete restored tree');
  return result;
}
function admissionControls(originalReceipt) {
  const cases = [
    ['omitted executable freeze root', value => { value.receipt.roots = value.receipt.roots.filter(path => path !== value.receipt.executable); }, /required freeze roots changed/],
    ['substituted executable', value => { value.receipt.executable = '/usr/bin/true'; }, /runtime-sys/],
    ['late completion', value => { value.request.originalStartupMs = value.request.anchor.publishedAtMs; }, /late completion/],
    ['noninteger consuming time', value => { value.request.originalStartupMs = '9999999999999'; }, /integer chronology required/],
    ['extra request field', value => { value.request.extra = true; }, /originalStartupMs/],
  ];
  return cases.map(([name, mutate, pattern]) => {
    const root = realpathSync.native(mkdtempSync('/tmp/k257-refusal-'));
    const oldRoot = dirname(originalReceipt.executable);
    const receipt = structuredClone(originalReceipt);
    receipt.executable = join(root, 'runtime-sys'); receipt.config = join(root, 'generated');
    receipt.anchor.path = join(root, 'freeze/completed.json');
    receipt.inputAnchor.path = join(root, 'input-freeze/completed.json');
    receipt.roots = receipt.roots.map(path => path.startsWith(oldRoot + '/') ? root + path.slice(oldRoot.length) : path);
    const request = { anchor: { path: join(root, 'completed.json'), sha256: '', publishedAtMs: Date.now() + 1000 }, originalStartupMs: Date.now() + 2000 };
    mutate({ receipt, request });
    write(request.anchor.path, receipt); request.anchor.sha256 = sha(request.anchor.path);
    write(join(root, 'request.json'), request);
    const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--verify', root],
      { encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024 });
    assert.equal(child.status, 1, name + ': expected pre-execution refusal');
    const failure = JSON.parse(child.stderr);
    assert.match(failure.reason, pattern, name);
    assert.deepEqual(failure.journal, [], 'refusal invoked a native command');
    return { name, outcome: 'refused', nativeCommands: 0 };
  });
}
async function create(out) {
  out = resolve(out); mkdirSync(out);
  const root = realpathSync.native(mkdtempSync('/tmp/k257-runtime-sys-'));
  const before = sourceIdentity();
  compose();
  write(join(out, 'before.json'), before);
  const main = join(root, 'main.swift'), executable = join(root, 'runtime-sys');
  writeFileSync(main, readFileSync(original, 'utf8') + '\n' + readFileSync(join(source, 'Harness.swift'), 'utf8'), { flag: 'wx' });
  const flags = ['-sdk', sdk, '-target', 'arm64-apple-macosx14.0', '-module-cache-path', join(root, 'module-cache')];
  const compilerBefore = sha(realpathSync.native(compiler));
  run(compiler, ['--version'], root);
  const scan = run(compiler, [...flags, '-scan-dependencies', main], root);
  writeFileSync(join(root, 'scan.json'), scan.stdout, { flag: 'wx' });
  run(compiler, [...flags, main, '-o', executable], root);
  assert.equal(sha(realpathSync.native(compiler)), compilerBefore, 'compiler changed');
  const bundle = bundlePath(), bundleBefore = inventory(bundle), config = join(root, 'generated');
  write(join(root, 'build.json'), { compiler, compilerSHA256: compilerBefore, sdk, flags,
    sourceSHA256: sha(original), concatenatedSHA256: sha(main), executableSHA256: sha(executable),
    scanSHA256: sha(join(root, 'scan.json')), fullToolchainClosure: false });
  const inputRoots = requiredRoots(root).filter(path => path !== config);
  write(join(root, 'input-plan.json'), { version: 1, roots: inputRoots, exclusions: [] });
  const inputAnchor = await createMetadataFreeze(join(root, 'input-plan.json'), join(root, 'input-freeze'), reader);
  const generationStartedAtMs = await after(inputAnchor);
  verifyMetadataFreeze(inputAnchor, generationStartedAtMs);
  const contract = JSON.parse(run(executable, ['generate', bundle, config], root).stdout);
  assert.deepEqual(JSON.parse(run(executable, ['describe', bundle, config], root).stdout), contract);
  const controls = exercise(executable, bundle, config, contract);
  const identity = checkTree(bundle, join(config, 'sys'), contract);
  assert.deepEqual(inventory(bundle), bundleBefore);
  assert.deepEqual(sourceIdentity(), before);
  verifyMetadataFreeze(inputAnchor, generationStartedAtMs);
  write(join(out, 'after.json'), sourceIdentity());
  write(join(out, 'controls.json'), controls);
  write(join(out, 'commands.json'), journal);
  const roots = requiredRoots(root);
  write(join(root, 'plan.json'), { version: 1, roots, exclusions: [] });
  const anchor = await createMetadataFreeze(join(root, 'plan.json'), join(root, 'freeze'), reader);
  const checkedAtMs = await after(anchor);
  verifyMetadataFreeze(anchor, checkedAtMs);
  write(join(root, 'completed.json'), { version: 1, anchor, checkedAtMs, roots, executable, bundle, config,
    inputAnchor, generationStartedAtMs, contract, identity, controls, before, outputs: outputInventory(out, ''), ...limits });
  const path = join(root, 'completed.json');
  const completion = { path, sha256: sha(path), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
  const request = { anchor: completion, originalStartupMs: await after(completion) };
  write(join(out, 'request.json'), request);
  return verify(out);
}
function verify(out) {
  const request = parse(join(out, 'request.json')), anchor = request.anchor;
  assert.deepEqual(Object.keys(request).sort(), ['anchor', 'originalStartupMs']);
  assert.deepEqual(Object.keys(anchor).sort(), ['path', 'publishedAtMs', 'sha256']);
  assert.match(anchor.sha256, /^[a-f0-9]{64}$/);
  assert.equal(sha(anchor.path), anchor.sha256, 'completion changed');
  const receipt = parse(anchor.path);
  const root = realpathSync.native(dirname(anchor.path));
  assert.equal(anchor.path, join(root, 'completed.json'));
  assert.equal(receipt.version, 1);
  assert.equal(receipt.executable, join(root, 'runtime-sys'));
  assert.equal(receipt.config, join(root, 'generated'));
  assert.equal(receipt.anchor.path, join(root, 'freeze/completed.json'));
  assert.equal(receipt.inputAnchor.path, join(root, 'input-freeze/completed.json'));
  assert.deepEqual(receipt.roots, requiredRoots(root), 'required freeze roots changed');
  for (const [name, value] of Object.entries(limits)) assert.equal(receipt[name], value);
  assert([anchor.publishedAtMs, request.originalStartupMs, receipt.checkedAtMs, receipt.generationStartedAtMs].every(value =>
    Number.isSafeInteger(value) && value > 0), 'integer chronology required');
  assert(receipt.generationStartedAtMs <= receipt.checkedAtMs, 'generation chronology changed');
  assert(anchor.publishedAtMs < request.originalStartupMs && receipt.checkedAtMs <= anchor.publishedAtMs &&
    lstatSync(anchor.path).mtimeMs <= anchor.publishedAtMs, 'late completion');
  const expectedOutputs = outputInventory(out, '');
  delete expectedOutputs['request.json']; delete expectedOutputs['result.json'];
  assert.deepEqual(expectedOutputs, receipt.outputs, 'receipt outputs changed');
  assert.deepEqual(sourceIdentity(), receipt.before);
  assert.equal(parse(receipt.anchor.path).reader, reader, 'metadata reader changed');
  assert.deepEqual(parse(parse(receipt.anchor.path).specPath), { version: 1, roots: requiredRoots(root), exclusions: [] });
  assert.equal(parse(receipt.inputAnchor.path).reader, reader, 'input metadata reader changed');
  assert.deepEqual(parse(parse(receipt.inputAnchor.path).specPath), { version: 1,
    roots: requiredRoots(root).filter(path => path !== receipt.config), exclusions: [] });
  verifyMetadataFreeze(receipt.inputAnchor, receipt.generationStartedAtMs);
  verifyMetadataFreeze(receipt.anchor, receipt.checkedAtMs); // Includes executable before invocation.
  compose();
  assert.equal(receipt.bundle, bundlePath());
  const contract = JSON.parse(run(receipt.executable, ['describe', receipt.bundle, receipt.config], dirname(receipt.config)).stdout);
  assert.deepEqual(contract, receipt.contract);
  assert.deepEqual(checkTree(receipt.bundle, join(receipt.config, 'sys'), contract), receipt.identity);
  const scratch = preparationPath(join('/tmp', 'k257-replay-' + Date.now()));
  const newContract = JSON.parse(run(receipt.executable, ['generate', receipt.bundle, scratch], '/private/tmp').stdout);
  assert.deepEqual(exercise(receipt.executable, receipt.bundle, scratch, newContract), receipt.controls);
  verifyMetadataFreeze(receipt.inputAnchor, receipt.generationStartedAtMs);
  verifyMetadataFreeze(receipt.anchor, receipt.checkedAtMs);
  return { revalidated: true, cases: receipt.controls, admissionCases: admissionControls(receipt), identity: receipt.identity, ...limits };
}

const args = process.argv.slice(2);
if (args[0] === '--help') console.log('Usage: node controls.mjs NEW_RECEIPT_DIRECTORY | --verify RECEIPT_DIRECTORY\nBuilds only a Foundation-only harness; generates under exclusive scratch. No guest or app runs. See RUNTIME-SYS.md.');
else {
  try {
    assert(args.length === 1 || (args.length === 2 && args[0] === '--verify'), 'use --help');
    const out = resolve(args.at(-1));
    const result = args[0] === '--verify' ? verify(out) : await create(out);
    if (args[0] !== '--verify') write(join(out, 'result.json'), result);
    console.log(JSON.stringify(result));
  } catch (error) { console.error(JSON.stringify({ code: 'RUNTIME_SYS_REFUSED', reason: error.message, journal, ...limits })); process.exitCode = 1; }
}
