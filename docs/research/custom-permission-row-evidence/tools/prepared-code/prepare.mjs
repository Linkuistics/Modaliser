import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createMetadataFreeze, verifyMetadataFreeze } from '../large-metadata/check.mjs';
import { preparationPath, outputInventory } from '../prepared-instrument/prepare.mjs';
import { hash } from '../freeze/freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const repo = resolve(source, '../../../../..');
const history = join(repo, 'docs/research/custom-permission-entry-history-evidence/procedure');
const archive = '/tmp/k15-vscode.zip';
const archiveSHA256 = 'a40cc5910b863c49c4a39ad68f06818fa260a6261e6acf14aa5d1341b6db3b6c';
const reader = join(tools, 'large-metadata-k234/metadata-reader');
const appName = 'Visual Studio Code.app';
export const limits = { completeEnvironment: false, nativeAdmission: false,
  nativeQualification: false, signatureTrustVerified: false, codeDeployed: false, guestSlotsReserved: 0 };
const parse = path => JSON.parse(readFileSync(path));
const write = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
const roots = () => [archive, source, join(tools, 'prepared-instrument'), join(tools, 'signing-identity'),
  join(history, 'setup-archives.json'), join(history, 'actions.jsonl'),
  '/usr/bin/ditto', '/usr/bin/plutil', '/usr/bin/xattr', join(tools, 'large-metadata-k234/build.json')];

function checkArchive() {
  assert(lstatSync(archive).isFile(), 'original Code archive must be a regular file');
  assert.equal(hash(readFileSync(archive)), archiveSHA256, 'original Code archive changed');
  assert.equal(parse(join(history, 'setup-archives.json')).archives[archive].sha256, archiveSHA256);
}
function run(executable, args, cwd, journal) {
  const env = { PATH: '/usr/bin:/bin', LANG: 'C' }, startedAtMs = Date.now();
  const child = spawnSync(executable, args, { cwd, env, encoding: 'utf8', timeout: 120000, maxBuffer: 8 * 1024 * 1024 });
  const receipt = { executable, args, cwd, env, startedAtMs, completedAtMs: Date.now(),
    status: child.status, signal: child.signal, error: child.error?.message ?? null,
    stdout: child.stdout ?? '', stderr: child.stderr ?? '' };
  journal.push(receipt);
  assert(!child.error && child.status === 0 && child.signal === null,
    'Code preparation command refused: ' + executable + ': ' + receipt.stderr + (receipt.error ?? ''));
  return receipt.stdout;
}
export function checkIdentity(plist, pkg) {
  assert(plist.CFBundleIdentifier === 'com.microsoft.VSCode' && plist.CFBundleExecutable === 'Code' &&
    plist.CFBundleShortVersionString === '1.137.0' && plist.CFBundleVersion === '1.137.0' &&
    pkg.name === 'Code' && pkg.version === '1.137.0', 'retained Code identity mismatch');
  return { version: pkg.version, bundleIdentifier: plist.CFBundleIdentifier, executable: plist.CFBundleExecutable };
}
function inspect(root, commands) {
  const work = join(root, 'work');
  assert.deepEqual(readdirSync(work), [appName], 'unexpected expanded Code roots');
  const app = join(work, appName);
  assert(lstatSync(app).isDirectory(), 'expanded Code must be a directory');
  const plist = JSON.parse(run('/usr/bin/plutil', ['-convert', 'json', '-o', '-', join(app, 'Contents/Info.plist')], root, commands));
  const identity = checkIdentity(plist, parse(join(app, 'Contents/Resources/app/package.json')));
  const executable = join(app, 'Contents/MacOS/Code');
  assert(lstatSync(executable).isFile() && (lstatSync(executable).mode & 0o111), 'regular executable Code required');
  return { ...identity, executableSHA256: hash(readFileSync(executable)) };
}
async function after(anchor) {
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  return Date.now();
}
function requireRoots(anchor, expected) {
  const receipt = parse(anchor.path);
  assert.equal(receipt.reader, reader, 'Code metadata reader changed');
  assert.deepEqual(parse(receipt.specPath), { version: 1, roots: expected, exclusions: [] }, 'required Code roots changed');
}
export async function prepareCode(output) {
  const root = preparationPath(output);
  mkdirSync(root);
  const commands = [];
  try {
    checkArchive();
    write(join(root, 'inputs.json'), { version: 1, roots: roots(), exclusions: [] });
    const inputAnchor = await createMetadataFreeze(join(root, 'inputs.json'), join(root, 'input-freeze'), reader);
    const startedAtMs = await after(inputAnchor);
    verifyMetadataFreeze(inputAnchor, startedAtMs);
    mkdirSync(join(root, 'work'));
    // Exact retained history extraction, in an owned offline copy. ditto preserves
    // archive metadata; host extraction is not guest deployment or signature trust.
    run('/usr/bin/ditto', ['-x', '-k', archive, join(root, 'work')], root, commands);
    const identity = inspect(root, commands);
    write(join(root, 'commands.json'), commands);
    checkArchive(); verifyMetadataFreeze(inputAnchor, startedAtMs);
    write(join(root, 'prepared.json'), { version: 1,
      roots: [...roots(), join(root, 'work'), join(root, 'commands.json')], exclusions: [] });
    const preparedAnchor = await createMetadataFreeze(join(root, 'prepared.json'), join(root, 'prepared-freeze'), reader);
    const checkedAtMs = await after(preparedAnchor);
    verifyMetadataFreeze(preparedAnchor, checkedAtMs);
    assert.deepEqual(inspect(root, []), identity, 'Code identity changed');
    verifyMetadataFreeze(inputAnchor, startedAtMs);
    const path = join(root, 'completed.json');
    write(path, { version: 1, inputAnchor, startedAtMs, preparedAnchor, checkedAtMs,
      identity, outputs: outputInventory(root), ...limits });
    return { path, sha256: hash(readFileSync(path)), publishedAtMs: Math.ceil(Math.max(Date.now(), lstatSync(path).mtimeMs)) };
  } catch (error) {
    write(join(root, 'refusal.json'), { reason: error.message, commands, ...limits });
    throw error;
  }
}
export function verifyCode(anchor, originalStartupMs) {
  const bytes = readFileSync(anchor.path);
  assert.equal(hash(bytes), anchor.sha256, 'Code completion changed');
  const receipt = JSON.parse(bytes), root = realpathSync.native(dirname(anchor.path));
  assert.equal(anchor.path, join(root, 'completed.json'));
  assert.equal(receipt.version, 1);
  assert(Number.isSafeInteger(originalStartupMs) && Number.isSafeInteger(anchor.publishedAtMs) &&
    Number.isSafeInteger(receipt.startedAtMs) && Number.isSafeInteger(receipt.checkedAtMs) &&
    receipt.startedAtMs <= receipt.checkedAtMs && receipt.checkedAtMs <= anchor.publishedAtMs &&
    lstatSync(anchor.path).mtimeMs <= anchor.publishedAtMs && anchor.publishedAtMs < originalStartupMs,
  'late Code completion');
  assert.equal(receipt.inputAnchor.path, join(root, 'input-freeze/completed.json'));
  assert.equal(receipt.preparedAnchor.path, join(root, 'prepared-freeze/completed.json'));
  const frozen = () => {
    requireRoots(receipt.inputAnchor, roots());
    requireRoots(receipt.preparedAnchor, [...roots(), join(root, 'work'), join(root, 'commands.json')]);
    verifyMetadataFreeze(receipt.inputAnchor, receipt.startedAtMs);
    verifyMetadataFreeze(receipt.preparedAnchor, receipt.checkedAtMs);
    assert.deepEqual(outputInventory(root), receipt.outputs, 'Code outputs changed');
    checkArchive();
  };
  frozen(); // Validate native tool and metadata-reader identities before inspection.
  const commands = [], identity = inspect(root, commands);
  assert.deepEqual(identity, receipt.identity, 'Code identity changed');
  frozen();
  return { consistent: true, identity, commands, ...limits };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') console.log(`Prepare and consume the exact retained Code 1.137.0 bundle offline.
Usage: node prepare.mjs create NEW_SCRATCH_DIRECTORY
       node prepare.mjs verify REQUEST.json
Request: {anchor:{path,sha256,publishedAtMs},originalStartupMs}. Never substitute
a retry's time. Creation is exclusive under /tmp or the system temporary directory;
partial failures remain. No Code launch, installation, signing or guest allocation.
Full prepared metadata is checked, not deployed metadata, guest trust or runtime
closure. Each native command is capped at two minutes. See CODE.md.
Exit 0: bounded consistency; 1: JSON refusal; 2: usage.
Examples: node prepare.mjs create /tmp/new-code-preparation
          node prepare.mjs verify /tmp/code-request.json`);
  else if (args.length === 2 && ['create', 'verify'].includes(args[0])) {
    try {
      const request = args[0] === 'verify' ? parse(args[1]) : null;
      console.log(JSON.stringify(request ? verifyCode(request.anchor, request.originalStartupMs) : await prepareCode(args[1])));
    } catch (error) { console.error(JSON.stringify({ code: 'CODE_PREPARATION_REFUSED', reason: error.message, ...limits })); process.exitCode = 1; }
  } else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
}
