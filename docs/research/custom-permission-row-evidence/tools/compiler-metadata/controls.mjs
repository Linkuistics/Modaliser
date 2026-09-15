import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createMetadataFreeze, verifyMetadataFreeze } from './check.mjs';
import { hash } from '../freeze/freeze.mjs';
import { createLinkFreeze, verifyLinkFreeze } from '../link-freeze/link-freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source), repo = resolve(source, '../../../../..');
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const archiveManifest = join(repo, 'docs/research/custom-permission-entry-history-evidence/procedure/setup-archives.json');
const expectedArchives = {
  '/tmp/k15-modaliser-final.zip': 'f01c941ea03a9441341a034d12a33b76af85a9527fba623d0e7663854dffda37',
  '/tmp/k15-vscode.zip': 'a40cc5910b863c49c4a39ad68f06818fa260a6261e6acf14aa5d1341b6db3b6c',
  '/tmp/modaliser-k141-current.tgz': 'df48ec1efc258bf3fe8f2a0e3a5ce7da56924349d88d06fda41a8a96a4ebd61c',
  '/tmp/modaliser-k159-companion.tgz': 'f7d970458dd955bb1483641211f7a0ad8398078375a156630cdb2c5881a16a45',
};
const swiftCompiler = '/Applications/Xcode.app/Contents/Developer/Toolchains/XcodeDefault.xctoolchain/usr/bin/swift-frontend';
const readTools = ['/usr/bin/xattr', '/bin/chmod', '/usr/bin/chflags', '/usr/bin/unzip'];
function digest(paths) {
  return Object.fromEntries([...new Set(paths)].sort().map(path => [path, hash(readFileSync(path))]));
}
function outputs(root) {
  const rows = {};
  function walk(path) {
    const stat = lstatSync(path); assert(!stat.isSymbolicLink(), 'output symlink');
    if (stat.isDirectory()) for (const name of readdirSync(path).sort()) walk(join(path, name));
    else { assert(stat.isFile()); rows[relative(root, path)] = hash(readFileSync(path)); }
  }
  walk(root); return rows;
}
function run(name, executable, args, out, environment = {}) {
  const startedAtMs = Date.now();
  const child = spawnSync(executable, args, { cwd: repo, env: { ...process.env, ...environment }, encoding: 'utf8', maxBuffer: 72 * 1024 * 1024 });
  const receipt = { executable, args, cwd: repo, environment, startedAtMs, completedAtMs: Date.now(),
    status: child.status, signal: child.signal, error: child.error?.message ?? null };
  if (out) {
    writeFileSync(join(out, name + '.stdout'), child.stdout ?? '', { flag: 'wx' });
    writeFileSync(join(out, name + '.stderr'), child.stderr ?? '', { flag: 'wx' });
    write(join(out, name + '-launcher.json'), receipt);
  }
  assert(!child.error && child.status === 0 && child.signal === null, name + ' failed: ' + child.stderr + child.stdout);
  return child.stdout;
}
function predecessor(out) {
  return JSON.parse(run('metadata-predecessor', process.execPath,
    [join(tools, 'large-metadata/controls.mjs'), '--verify', join(tools, 'large-metadata-k234')], out));
}
function tests(reader, out) {
  const stdout = run('tests', process.execPath, ['--test', '--test-reporter=tap', join(source, 'check.test.mjs')], out, { METADATA_READER: reader, METADATA_CHECKER: join(source, 'check.mjs') });
  const cases = stdout.split('\n').filter(line => /^(?:not )?ok \d+ - /.test(line));
  assert(cases.length > 0 && cases.every(line => line.startsWith('ok ') && !/# (SKIP|TODO)/.test(line)), 'missing passing per-case evidence');
  return cases;
}
function archives() {
  const expected = parse(archiveManifest).archives;
  assert.deepEqual(Object.keys(expected).sort(), Object.keys(expectedArchives).sort());
  const result = {};
  for (const [path, sha256] of Object.entries(expectedArchives)) {
    const bytes = readFileSync(path);
    assert.equal(expected[path].sha256, sha256, 'archive manifest identity changed');
    assert.equal(bytes.length, expected[path].bytes, 'archive length changed');
    assert.equal(hash(bytes), sha256, 'archive identity changed: ' + path);
    result[path] = { bytes: bytes.length, sha256 };
  }
  return result;
}
function codeVersion(out) {
  const stdout = run('code-package', '/usr/bin/unzip', ['-p', '/tmp/k15-vscode.zip', 'Visual Studio Code.app/Contents/Resources/app/package.json'], out);
  const pkg = JSON.parse(stdout); assert.equal(pkg.version, '1.137.0', 'Code archive version mismatch');
  return { version: pkg.version, packageSHA256: hash(Buffer.from(stdout)) };
}
function compilerMetadata(build, out) {
  const stdout = run('compiler-metadata', build.reader, [swiftCompiler], out);
  const metadata = JSON.parse(stdout); assert.equal(metadata.version, 2);
  const fork = metadata.xattrs.find(attr => attr.nameHex === Buffer.from('com.apple.ResourceFork').toString('hex'));
  assert(fork, 'compiler resource fork missing');
  // Independent filesystem read and Node digest, not the native digest API.
  const bytes = readFileSync(swiftCompiler + '/..namedfork/rsrc');
  assert.equal(bytes.length, 68978124, 'declared compiler fork identity changed');
  assert.equal(fork.bytes, bytes.length); assert.equal(fork.sha256, hash(bytes));
  return { compiler: swiftCompiler, bytes: bytes.length, sha256: fork.sha256, metadata };
}
function scannedInputs(out, build) {
  const dependencies = readFileSync(join(out, 'dependencies.stdout'), 'utf8');
  assert(dependencies.startsWith('metadataReader:'), 'unexpected dependency target');
  const words = dependencies.slice('metadataReader:'.length).replace(/\\\n/g, '').match(/(?:\\.|[^\s])+/g) ?? [];
  const headers = words.map(word => realpathSync.native(word.replace(/\\(.)/g, '$1')));
  assert(headers.includes(join(source, 'read.c')), 'compiler scan omits source');
  return [...new Set([build.compiler, join(build.sdk, 'SDKSettings.json'), ...headers])].sort();
}
function controlRoots(out, build) {
  return [...new Set([...Object.keys(expectedArchives), archiveManifest, swiftCompiler, ...readTools,
    join(out, 'build.json'), join(out, 'dependencies.stdout'),
    ...Object.keys(build.inputs).filter(path => !path.startsWith(source + '/'))])].sort();
}
export function verifyControlInputs(out, build) {
  const inputs = scannedInputs(out, build);
  assert.deepEqual(Object.keys(build.inputs).sort(), inputs, 'dependency scan inputs');
  const plan = parse(join(out, 'build-inputs-plan.json'));
  assert.equal(plan.version, 1); assert.deepEqual(plan.exclusions, []);
  assert.deepEqual([...plan.roots].sort(), inputs, 'control build roots');
  const spec = parse(join(out, 'spec.json'));
  assert.equal(spec.version, 1); assert.deepEqual(spec.exclusions, []);
  assert.deepEqual([...spec.roots].sort(), controlRoots(out, build), 'control metadata roots');
}
function compile(out) {
  const compiler = realpathSync.native(run('compiler-path', '/usr/bin/xcrun', ['--find', 'clang'], out).trim());
  const sdk = realpathSync.native(run('sdk-path', '/usr/bin/xcrun', ['--show-sdk-path'], out).trim());
  const input = join(source, 'read.c'), reader = join(out, 'metadata-reader');
  const flags = ['-std=c11', '-Wall', '-Wextra', '-Werror', '-mmacosx-version-min=13.0', '-isysroot', sdk];
  run('dependencies', compiler, [...flags, '-M', '-MT', 'metadataReader', input], out);
  const inputs = scannedInputs(out, { compiler, sdk });
  const before = digest(inputs);
  const version = run('compiler-version', compiler, ['--version'], out);
  run('build', compiler, [...flags, input, '-o', reader], out);
  assert.deepEqual(digest(inputs), before, 'build inputs changed');
  const build = { reader, compiler, sdk, version, flags, inputs: before, readerSHA256: hash(readFileSync(reader)),
    completeToolchainClosure: false };
  write(join(out, 'build.json'), build);
  return build;
}
async function generate(out) {
  mkdirSync(out);
  const prerequisite = predecessor(out);
  const build = compile(out), actual = archives(), compilerFork = compilerMetadata(build, out);
  // Preserve the compiler-scan byte/topology interval as well as metadata.
  // A compiler scan still is not complete toolchain or environment closure.
  const buildPlan = join(out, 'build-inputs-plan.json');
  write(buildPlan, { version: 1, roots: Object.keys(build.inputs), exclusions: [] });
  const buildAnchor = createLinkFreeze(buildPlan, join(out, 'build-inputs'));
  while (Date.now() <= buildAnchor.publishedAtMs) await setTimeout(1);
  const buildStartupMs = Date.now();
  const verifyBuild = () => verifyLinkFreeze(buildAnchor.path, buildAnchor.sha256, buildStartupMs, buildAnchor.publishedAtMs);
  verifyBuild();
  const spec = join(out, 'spec.json'); write(spec, { version: 1, roots: controlRoots(out, build), exclusions: [] });
  verifyControlInputs(out, build);
  const anchor = await createMetadataFreeze(spec, join(out, 'metadata'), build.reader);
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const originalStartupMs = Date.now();
  const before = verifyMetadataFreeze(anchor, originalStartupMs); write(join(out, 'verification-before.json'), before);
  const checks = tests(build.reader, out), code = codeVersion(out);
  assert.deepEqual(archives(), actual);
  assert.deepEqual(compilerMetadata(build), compilerFork);
  assert.deepEqual(digest(Object.keys(build.inputs)), build.inputs);
  verifyBuild();
  const after = verifyMetadataFreeze(anchor, originalStartupMs); assert.deepEqual(after, before);
  write(join(out, 'verification-after.json'), after);
  write(join(out, 'request.json'), { anchor, originalStartupMs });
  write(join(out, 'result.json'), { version: 1, prerequisite, checks, code, actual, compilerFork, buildAnchor, buildStartupMs,
    node: { path: realpathSync.native(process.execPath), version: process.version },
    outputs: outputs(out), completeEnvironment: false, nativeAdmission: false, nativeQualification: false,
    signatureTrustVerified: false, guestSlotsReserved: 0 });
  return { generated: true, cases: checks.length, code, compilerFork: {bytes: compilerFork.bytes, sha256: compilerFork.sha256}, completeEnvironment: false, nativeAdmission: false };
}
function verify(out) {
  const result = parse(join(out, 'result.json')), current = outputs(out); delete current['result.json'];
  assert.equal(result.version, 1); assert.deepEqual(current, result.outputs, 'control outputs changed');
  assert.deepEqual(result.node, { path: realpathSync.native(process.execPath), version: process.version });
  assert.deepEqual(predecessor(), result.prerequisite, 'predecessor changed');
  const request = parse(join(out, 'request.json')), build = parse(join(out, 'build.json'));
  assert.equal(hash(readFileSync(build.reader)), build.readerSHA256);
  assert.deepEqual(digest(Object.keys(build.inputs)), build.inputs, 'build inputs changed');
  const verifyBuild = () => verifyLinkFreeze(result.buildAnchor.path, result.buildAnchor.sha256,
    result.buildStartupMs, result.buildAnchor.publishedAtMs);
  verifyControlInputs(out, build);
  verifyBuild();
  const before = verifyMetadataFreeze(request.anchor, request.originalStartupMs);
  assert.equal(parse(request.anchor.path).reader, build.reader, 'anchored reader mismatch');
  assert.deepEqual(compilerMetadata(build), result.compilerFork);
  assert.deepEqual(before, parse(join(out, 'verification-before.json')));
  assert.deepEqual(tests(build.reader), result.checks, 'per-case outcomes changed');
  assert.deepEqual(archives(), result.actual); assert.deepEqual(codeVersion(), result.code);
  assert.deepEqual(verifyMetadataFreeze(request.anchor, request.originalStartupMs), before);
  assert.deepEqual(before, parse(join(out, 'verification-after.json')));
  verifyBuild();
  return { revalidated: true, cases: result.checks.length, code: result.code, compilerFork: {bytes: result.compilerFork.bytes, sha256: result.compilerFork.sha256},
    completeEnvironment: false, nativeAdmission: false, nativeQualification: false, signatureTrustVerified: false };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Build and freeze the macOS metadata reader, test scratch fixtures, and bind retained archives and full declared compiler metadata.
Usage: node controls.mjs NEW_OUTPUT_DIRECTORY
       node controls.mjs --verify RETAINED_OUTPUT_DIRECTORY
Creation requires a new directory, preserves partial failures, and builds only this reader.
Verify checks retained output bytes, every named test, original timing and current inputs.
Only private disposable fixtures are mutated. Candidate binaries are never executed.
Code's package.json is read directly from its retained archive; no app is extracted or launched.
No guest allocation, signature trust, full environment closure or native admission.
Exit 0: bounded consistency; 1: refusal; 2: usage.
Example: node controls.mjs /tmp/new-large-metadata-controls`);
else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? verify(resolve(args[1])) : await generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'LARGE_METADATA_CONTROLS_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }

}
