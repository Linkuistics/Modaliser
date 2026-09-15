import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, statSync, realpathSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url)), tools = dirname(directory);
const buildPath = join(tools, 'large-metadata-k234/build.json');
const build = JSON.parse(readFileSync(buildPath));
const compiler = '/Applications/Xcode.app/Contents/Developer/Toolchains/XcodeDefault.xctoolchain/usr/bin/swift-frontend';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sha = path => hash(readFileSync(path));
const cap = 64 * 1024 * 1024;
const fork = path => {
  const stream = path + '/..namedfork/rsrc', size = statSync(stream).size;
  assert(size <= 128 * 1024 * 1024, 'independent read exceeds its own 128 MiB bound');
  const bytes = readFileSync(stream); assert.equal(bytes.length, size);
  return { bytes: size, sha256: hash(bytes) };
};
const classify = (result, resource) => {
  assert(result.status === 1 && result.signal === null && result.error === null, 'expected completed reader refusal');
  assert(resource.bytes > cap, 'resource does not exceed cap');
  assert(result.stderr.includes(`xattr com.apple.ResourceFork reports ${resource.bytes} bytes\n`) &&
    result.stderr.includes('metadata exceeds 64 MiB: File too large'), 'wrong refusal cause');
};
const run = path => {
  const startedAtMs = Date.now();
  const child = spawnSync(build.reader, [path], { encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024 });
  return { executable: build.reader, args: [path], startedAtMs, completedAtMs: Date.now(),
    status: child.status, signal: child.signal, error: child.error?.message ?? null,
    stdout: child.stdout ?? '', stderr: child.stderr ?? '' };
};
try {
  const args = process.argv.slice(2);
  const verifying = args.length === 2 && args[0] === '--verify';
  assert(args.length === 0 || args.length === 1 || verifying,
    'Usage: node verify-limit.mjs [NEW_RECEIPT.json] | --verify RECEIPT.json');
  if (args[0] && !verifying) assert(!existsSync(resolve(args[0])), 'refuse receipt overwrite');
  assert.equal(sha(build.reader), build.readerSHA256, 'original reader bytes changed');
  const paths = [fileURLToPath(import.meta.url), buildPath, build.reader,
    join(tools, 'large-metadata/read.c'), compiler, realpathSync.native(build.compiler)];
  const identities = () => Object.fromEntries(paths.map(path => [path, sha(path)]));
  const before = identities(), resourceBefore = fork(compiler);
  assert.equal(resourceBefore.bytes, 68978124, 'different compiler fork; do not reuse this limit finding');
  const denied = run(compiler); classify(denied, resourceBefore);
  const smallerPath = realpathSync.native(build.compiler), smallerFork = fork(smallerPath), allowed = run(smallerPath);
  assert(smallerFork.bytes < cap && smallerFork.bytes > 0);
  assert(allowed.status === 0 && allowed.signal === null && allowed.error === null);
  const native = JSON.parse(allowed.stdout).xattrs.find(row =>
    Buffer.from(row.nameHex, 'hex').toString() === 'com.apple.ResourceFork');
  assert(native, 'positive control missing resource fork');
  assert.equal(native.bytes, smallerFork.bytes);
  assert.equal(native.sha256, smallerFork.sha256);
  const mutations = [
    ['success is not cap refusal', { ...denied, status: 0 }],
    ['missing path is not cap refusal', { ...denied, stderr: 'lstatx_np: No such file or directory' }],
    ['different size is not this resource', { ...denied, stderr: denied.stderr.replace('68978124', '68978125') }],
    ['signal is not completed refusal', { ...denied, signal: 'SIGTERM' }],
  ];
  for (const [, value] of mutations) assert.throws(() => classify(value, resourceBefore));
  const after = identities(), resourceAfter = fork(compiler);
  assert.deepEqual(after, before); assert.deepEqual(resourceAfter, resourceBefore);
  assert.deepEqual(fork(smallerPath), smallerFork);
  const receipt = { confirmedInstrumentLimit: true, cap, resourceBefore, resourceAfter,
    before, after, denied, allowed, smallerFork,
    mutationControls: mutations.map(([name]) => ({ name, outcome: 'rejected' })),
    completeEnvironment: false, nativeAdmission: false, nativeQualification: false, guestSlotsReserved: 0 };
  if (verifying) {
    const retained = JSON.parse(readFileSync(resolve(args[1])));
    for (const key of ['confirmedInstrumentLimit', 'cap', 'resourceBefore', 'resourceAfter',
      'before', 'after', 'smallerFork', 'mutationControls', 'completeEnvironment',
      'nativeAdmission', 'nativeQualification', 'guestSlotsReserved']) assert.deepEqual(receipt[key], retained[key], key);
    for (const command of ['denied', 'allowed']) {
      for (const key of ['executable', 'args', 'status', 'signal', 'error', 'stdout', 'stderr'])
        assert.deepEqual(receipt[command][key], retained[command][key], command + '.' + key);
    }
  } else if (args[0]) writeFileSync(resolve(args[0]), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(receipt));
} catch (error) {
  console.error(JSON.stringify({ confirmedInstrumentLimit: false, reason: error.message, nativeAdmission: false }));
  process.exitCode = 1;
}
