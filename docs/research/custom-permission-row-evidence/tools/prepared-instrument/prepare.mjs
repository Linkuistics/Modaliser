import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, realpathSync, rmSync } from 'node:fs';
import { resolve, dirname, join, relative, basename, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createMetadataFreeze, verifyMetadataFreeze } from '../large-metadata/check.mjs';
import { compareBytes } from '../signing-identity/binary.mjs';
import { hash } from '../freeze/freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const repo = resolve(source, '../../../../..');
const history = join(repo, 'docs/research/custom-permission-entry-history-evidence/procedure');
const reader = join(tools, 'large-metadata-k234/metadata-reader');
const compiled = '/tmp/modaliser-k201-candidate-9wkVU9/Modaliser';
const inputs = {
  '/tmp/k15-modaliser-final.zip': 'f01c941ea03a9441341a034d12a33b76af85a9527fba623d0e7663854dffda37',
  '/tmp/modaliser-k141-current.tgz': 'df48ec1efc258bf3fe8f2a0e3a5ce7da56924349d88d06fda41a8a96a4ebd61c',
  '/tmp/modaliser-k159-companion.tgz': 'f7d970458dd955bb1483641211f7a0ad8398078375a156630cdb2c5881a16a45',
  [compiled]: '79797c0cfbca39a99c3385b37f7608e5e308d3178ebd2afd4471effaae2862ba',
};
const native = ['/usr/bin/ditto', '/usr/bin/tar', '/bin/cp', '/bin/chmod',
  '/usr/bin/codesign', '/usr/bin/xattr', '/usr/bin/plutil', '/usr/bin/sw_vers'];
const limits = { completeEnvironment: false, nativeAdmission: false,
  nativeQualification: false, signatureTrustVerified: false, instrumentDeployed: false, guestSlotsReserved: 0 };
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const roots = () => [...Object.keys(inputs), ...native, source, join(tools, 'signing-identity'),
  join(history, 'actions.jsonl'), join(history, 'setup-archives.json'),
  join(dirname(tools), 'instrument-result.json'), join(tools, 'large-metadata-k234/build.json')];
function checkInputs() {
  for (const [path, digest] of Object.entries(inputs)) {
    assert(lstatSync(path).isFile(), 'regular original input required: ' + path);
    assert.equal(hash(readFileSync(path)), digest, 'original input changed: ' + path);
  }
}
export function outputInventory(root, excluded = 'completed.json') {
  const result = {};
  function walk(path) {
    const st = lstatSync(path), name = relative(root, path);
    if (st.isDirectory()) {
      result[name] = { kind: 'directory' };
      for (const child of readdirSync(path).sort()) walk(join(path, child));
    } else if (st.isSymbolicLink()) {
      // Link identity and metadata are consumed by k234; this map binds membership.
      result[name] = { kind: 'link' };
    } else {
      assert(st.isFile(), 'nonregular output: ' + path);
      result[name] = { kind: 'file', sha256: hash(readFileSync(path)) };
    }
  }
  for (const child of readdirSync(root).sort()) if (child !== excluded) walk(join(root, child));
  return result;
}
function run(executable, args, cwd, journal) {
  const env = { PATH: '/usr/bin:/bin', LANG: 'C' };
  const startedAtMs = Date.now();
  const child = spawnSync(executable, args, { cwd, env, encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  const receipt = { executable, args, cwd, env, startedAtMs, completedAtMs: Date.now(),
    status: child.status, signal: child.signal, error: child.error?.message ?? null,
    stdout: child.stdout ?? '', stderr: child.stderr ?? '' };
  journal.push(receipt);
  assert(!child.error && child.signal === null && child.status === 0,
    'native command refused: ' + executable + ': ' + receipt.stderr + (receipt.error ?? ''));
  return receipt;
}
export function designatedRequirementFrom(stdout) {
  const requirements = stdout.split('\n').filter(line => /^(?:# )?designated => .+/.test(line));
  assert.equal(requirements.length, 1, 'one designated requirement required');
  return requirements[0];
}
function inspect(root, journal) {
  const app = join(root, 'work/Modaliser.app'), executable = join(app, 'Contents/MacOS/Modaliser');
  // Signature integrity only, not Gatekeeper/TCC acceptance or guest trust:
  // https://developer.apple.com/library/archive/technotes/tn2206/
  run('/usr/bin/codesign', ['--verify', '--deep', '--strict', '--verbose=2', app], root, journal);
  const detail = run('/usr/bin/codesign', ['--display', '--verbose=4', '-r-', app], root, journal);
  const plist = JSON.parse(run('/usr/bin/plutil', ['-convert', 'json', '-o', '-', join(app, 'Contents/Info.plist')], root, journal).stdout);
  assert.equal(plist.CFBundleExecutable, 'Modaliser');
  assert.equal(plist.CFBundleIdentifier, 'dev.antony.Modaliser');
  const signatureText = detail.stdout + detail.stderr;
  assert(signatureText.includes('Signature=adhoc'), 'ad hoc signature required');
  const designatedRequirement = designatedRequirementFrom(detail.stdout);
  return { bundleIdentifier: plist.CFBundleIdentifier, designatedRequirement,
    comparison: compareBytes(readFileSync(compiled), readFileSync(executable)),
    localSignatureIntegrityVerified: true, ...limits };
}
async function after(anchor) {
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  return Date.now();
}
function requireRoots(anchor, expected) {
  const receipt = parse(anchor.path), spec = parse(receipt.specPath);
  assert.deepEqual(spec, { version: 1, roots: expected, exclusions: [] }, 'required prepared roots changed');
  assert.equal(receipt.reader, reader, 'metadata reader changed');
}
export function preparationPath(output) {
  const parent = realpathSync.native(dirname(resolve(output)));
  const temporaryRoots = [realpathSync.native('/tmp'), realpathSync.native(tmpdir())];
  assert(temporaryRoots.some(root => parent === root || parent.startsWith(root + sep)),
    'preparation requires a scratch directory under /tmp or the system temporary directory');
  return join(parent, basename(resolve(output)));
}
export async function prepare(output) {
  const root = preparationPath(output);
  mkdirSync(root); // Exclusive creation; never repair or overwrite a prior preparation.
  const journal = [];
  try {
    checkInputs();
    write(join(root, 'inputs.json'), { version: 1, roots: roots(), exclusions: [] });
    const inputAnchor = await createMetadataFreeze(join(root, 'inputs.json'), join(root, 'input-freeze'), reader);
    const startedAtMs = await after(inputAnchor);
    verifyMetadataFreeze(inputAnchor, startedAtMs);
    const work = join(root, 'work'); mkdirSync(work);
    run('/usr/bin/sw_vers', [], root, journal);
    // History actions.jsonl records 5, 6, 20; only the uploaded executable differs.
    run('/usr/bin/ditto', ['-x', '-k', '/tmp/k15-modaliser-final.zip', work], root, journal);
    const current = join(work, 'current'); mkdirSync(current);
    run('/usr/bin/tar', ['-xzf', '/tmp/modaliser-k141-current.tgz', '-C', current], root, journal);
    const app = join(work, 'Modaliser.app'), resources = join(app, 'Contents/Resources');
    for (const name of ['Modaliser_Modaliser.bundle', 'LispKitLibraries', 'ModaliserCompanion']) {
      rmSync(join(resources, name), { recursive: true, force: true });
    }
    run('/bin/cp', ['-R', join(current, 'Modaliser_Modaliser.bundle'), join(current, 'LispKitLibraries'), resources], root, journal);
    run('/bin/cp', [join(current, 'Info.plist'), join(app, 'Contents/Info.plist')], root, journal);
    const companion = join(resources, 'ModaliserCompanion'); mkdirSync(companion);
    run('/usr/bin/tar', ['-xzf', '/tmp/modaliser-k159-companion.tgz', '-C', companion], root, journal);
    run('/bin/cp', [compiled, join(app, 'Contents/MacOS/Modaliser')], root, journal);
    run('/bin/chmod', ['+x', join(app, 'Contents/MacOS/Modaliser')], root, journal);
    run('/bin/chmod', ['-R', 'u+w', app], root, journal);
    run('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', app], root, journal);
    run('/usr/bin/xattr', ['-cr', app], root, journal);
    const identity = inspect(root, journal);
    write(join(root, 'commands.json'), journal);
    checkInputs(); verifyMetadataFreeze(inputAnchor, startedAtMs);
    const preparedRoots = [...roots(), work, join(root, 'commands.json')];
    write(join(root, 'prepared.json'), { version: 1, roots: preparedRoots, exclusions: [] });
    const preparedAnchor = await createMetadataFreeze(join(root, 'prepared.json'), join(root, 'prepared-freeze'), reader);
    const checkedAtMs = await after(preparedAnchor);
    verifyMetadataFreeze(preparedAnchor, checkedAtMs);
    assert.deepEqual(inspect(root, []), identity, 'prepared identity changed');
    verifyMetadataFreeze(inputAnchor, startedAtMs);
    verifyMetadataFreeze(preparedAnchor, checkedAtMs);
    const path = join(root, 'completed.json');
    write(path, { version: 1, inputAnchor, startedAtMs, preparedAnchor, checkedAtMs,
      identity, outputs: outputInventory(root), ...limits });
    return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
  } catch (error) {
    write(join(root, 'refusal.json'), { reason: error.message, commands: journal, ...limits });
    throw error;
  }
}
export function verifyPrepared(anchor, originalStartupMs) {
  const bytes = readFileSync(anchor.path);
  assert.equal(hash(bytes), anchor.sha256, 'prepared receipt changed');
  const receipt = JSON.parse(bytes), root = realpathSync.native(dirname(anchor.path));
  assert.equal(anchor.path, join(root, 'completed.json'));
  assert.equal(receipt.version, 1);
  assert(Number.isSafeInteger(originalStartupMs) && Number.isSafeInteger(anchor.publishedAtMs) &&
    receipt.checkedAtMs <= anchor.publishedAtMs && lstatSync(anchor.path).mtimeMs <= anchor.publishedAtMs &&
    anchor.publishedAtMs < originalStartupMs, 'late prepared completion');
  assert.equal(receipt.inputAnchor.path, join(root, 'input-freeze/completed.json'));
  assert.equal(receipt.preparedAnchor.path, join(root, 'prepared-freeze/completed.json'));
  const frozen = () => {
    requireRoots(receipt.inputAnchor, roots());
    requireRoots(receipt.preparedAnchor, [...roots(), join(root, 'work'), join(root, 'commands.json')]);
    verifyMetadataFreeze(receipt.inputAnchor, receipt.startedAtMs);
    verifyMetadataFreeze(receipt.preparedAnchor, receipt.checkedAtMs);
    assert.deepEqual(outputInventory(root), receipt.outputs, 'prepared outputs changed');
    checkInputs();
  };
  frozen(); // Check native executables and reader before invocation.
  const commands = [], identity = inspect(root, commands);
  assert.deepEqual(identity, receipt.identity, 'prepared identity changed');
  frozen();
  return { consistent: true, identity, commands, ...limits };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Prepare the exact k203 offline bundle; never install or launch it.
Usage: node prepare.mjs create NEW_DIRECTORY
       node prepare.mjs verify REQUEST.json
Creation requires a new scratch directory under /tmp or the system temporary
directory. It uses fixed checked historical archives, signs only a new owned copy,
and preserves partial failures. Request: {anchor,originalStartupMs}; retain it
outside the prepared directory after completed publication. No guest admission.
Verification consumes full bundle metadata and native local signature integrity,
not guest trust, runtime resolution or complete environment. See PREPARED.md.
Exit 0: bounded consistency; 1: JSON refusal; 2: usage.
Example: node prepare.mjs create /tmp/new-prepared-instrument
         node prepare.mjs verify /tmp/prepared-request.json`);
  else if (args.length === 2 && ['create', 'verify'].includes(args[0])) {
    try {
      const request = args[0] === 'verify' ? parse(args[1]) : null;
      console.log(JSON.stringify(request ? verifyPrepared(request.anchor, request.originalStartupMs) : await prepare(args[1])));
    } catch (error) { console.error(JSON.stringify({ code: 'PREPARATION_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
