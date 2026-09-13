// Builds isolated adapter/server inputs and temporary Swift test sources.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepare } from '../custom-native-completion-evidence/prepare.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../..');
const red = process.argv.includes('--red');
const mutation = process.argv.find(arg => arg.startsWith('--mutation='))?.split('=')[1];
const names = ['schemeRowReachesThePeer', 'supersessionRetainsNativeReturn', 'pendingNavigationParksUntilExplicitRetry',
  'lostOpeningCannotStartNavigation', 'lostReturnIsReadAgainWithoutReplay', 'lostReleaseReadsSameLivePeerAbsence',
  'nativeFailureAndStaleSelectorDoNotRefocus', 'peerFocusLossAndDisposalKeepPendingCalls',
  'queuedNativeJobCannotOutliveOwnership', 'incompleteAndMismatchedFramesRequireDrain'];
const mutations = {
  'early-peer-return': { from: 'if invocation.key != nil { drain(invocation) }',
    to: 'if invocation.key != nil { finish(invocation) }', target: names[2],
    assertion: 'an observation timeout is not navigation return' },
  'lost-remote-cancellation': { from: '            scope.cancel()\n            wire?.close()',
    to: '            wire?.close()', target: names[7], assertion: 'peer cancellation must reach the host' },
  'unowned-native-queue': { from: 'if invocation.nativeScheduled { awaitNativeReturn(invocation) }',
    to: '// Mutant releases queued native work.', target: names[8],
    assertion: 'queued native work retains the active invocation' },
};
if (mutation) assert(Object.hasOwn(mutations, mutation));
const variant = mutation ? mutations[mutation] : undefined;
const scratch = mkdtempSync(join(tmpdir(), 'mc131-'));
const generated = ['HostAdmission.swift', 'SwiftCarrier.swift', 'SwiftCarrierTests.swift']
  .map(name => join(repo, 'Tests/ModaliserTests/K131' + name));
const ownedSources = new Map();
const hash = value => createHash('sha256').update(value).digest('hex');
const digest = path => hash(readFileSync(path));
function files(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap(entry => {
    if (['.git', '.build'].includes(entry.name)) return [];
    const name = join(path, entry.name);
    if (generated.includes(name)) return [];
    return entry.isDirectory() ? files(name) : entry.isFile() ? [name] : [];
  });
}
function inventory() {
  const paths = ['Sources/Modaliser', 'Tests/ModaliserTests', '.build/checkouts', 'vscode-extension/src',
    'vscode-extension/test', 'vscode-extension/node_modules/typescript', 'vscode-extension/node_modules/@types']
    .flatMap(name => files(join(repo, name)));
  paths.push(...['Package.swift', 'Package.resolved', '.build/workspace-state.json', 'vscode-extension/package.json',
    'vscode-extension/package-lock.json'].map(name => join(repo, name)));
  paths.push(...files(here).filter(name => /\.(swift|ts|mjs)$/.test(name)));
  paths.push(...files(join(here, '../custom-native-completion-evidence')).filter(name => /\.(ts|mjs)$/.test(name)),
    ...files(join(here, '../custom-native-issuance-evidence')).filter(name => /\.(ts|mjs)$/.test(name)),
    join(here, '../custom-native-host-evidence/HostAdmission.swift'), process.execPath);
  return Object.fromEntries([...new Set(paths)].sort().map(name => [relative(repo, name), digest(name)]));
}
for (const path of generated) assert(!existsSync(path), 'refusing existing temporary source: ' + path);
const before = inventory();
const runs = [];
let compilation;
try {
  prepare(scratch);
  cpSync(join(here, 'peer.ts'), join(scratch, 'peer.ts'));
  const peerPath = join(scratch, 'carrier.ts');
  let peer = readFileSync(peerPath, 'utf8');
  peer = peer.replace('export interface Frame', 'export const trace: Frame[] = [];\nexport interface Frame');
  assert.equal(peer.split('wire.onFrame = frame => {').length, 2);
  peer = peer.replace('wire.onFrame = frame => {', 'wire.onFrame = frame => {\n      trace.push(frame);');
  writeFileSync(peerPath, peer);
  const compiledBefore = Object.fromEntries(files(scratch).sort().map(path => [relative(scratch, path), digest(path)]));
  const build = spawnSync(process.execPath, [join(repo, 'vscode-extension/node_modules/typescript/bin/tsc'), '-p', scratch],
    { encoding: 'utf8', timeout: 60000 });
  assert.equal(build.status, 0, build.stdout + build.stderr);
  let carrier = readFileSync(join(here, red ? 'empty-carrier.swift' : 'SwiftCarrier.swift'), 'utf8');
  if (variant) {
    assert.equal(carrier.split(variant.from).length, 2, 'exact mutation site');
    carrier = carrier.replace(variant.from, variant.to);
  }
  const subject = [readFileSync(join(here, '../custom-native-host-evidence/HostAdmission.swift')),
    Buffer.from(carrier), readFileSync(join(here, 'SwiftCarrierTests.swift'))];
  for (const [i, path] of generated.entries()) {
    writeFileSync(path, subject[i], { flag: 'wx' });
    ownedSources.set(path, hash(subject[i]));
  }
  const selected = red ? [names[0]] : variant ? [variant.target, names[0]] : names;
  const args = ['test', '--disable-automatic-resolution', '--filter', 'SwiftCarrierTests.(' + selected.join('|') + ')'];
  const result = spawnSync('swift', args, {
    cwd: repo, encoding: 'utf8', timeout: 300000, maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, K131_NODE: process.execPath, K131_PEER: join(scratch, 'out/peer.js') },
  });
  const output = result.stdout + result.stderr;
  writeFileSync(join(here, (red ? 'red' : mutation ?? 'baseline') + '.log'), output);
  runs.push({ status: result.status, signal: result.signal, error: result.error?.message,
    args, target: variant?.target, assertion: variant?.assertion,
    started: [...output.matchAll(/Test (\w+)\(\) started\./g)].map(m => m[1]),
    passed: [...output.matchAll(/Test (\w+)\(\) passed after/g)].map(m => m[1]),
    failed: [...output.matchAll(/Test (\w+)\(\) failed after/g)].map(m => m[1]) });
  assert.equal(result.signal, null);
  assert.equal(result.error, undefined);
  assert.deepEqual([...runs[0].started].sort(), [...selected].sort(), 'exact test set must execute');
  if (red) {
    assert.notEqual(result.status, 0);
    assert.deepEqual(runs[0].failed, selected);
    assert.deepEqual(runs[0].passed, []);
    assert(output.includes("actual peer must execute the Scheme row's token"));
    assert(!output.includes('condition must be observed before the harness guard'));
  } else if (variant) {
    assert.notEqual(result.status, 0);
    assert.deepEqual(runs[0].failed, [variant.target]);
    assert.deepEqual(runs[0].passed, [names[0]]);
    assert(output.includes(variant.assertion), 'the intended behavioral assertion must fail');
    assert(!output.includes('condition must be observed before the harness guard'), 'a harness guard is not mutation evidence');
  } else {
    assert.equal(result.status, 0, output);
    assert.deepEqual([...runs[0].passed].sort(), [...names].sort());
    assert.deepEqual(runs[0].failed, []);
  }
  for (const [path, expected] of Object.entries(compiledBefore)) assert.equal(digest(join(scratch, path)), expected);
  for (const [i, path] of generated.entries()) assert.equal(digest(path), hash(subject[i]));
  compilation = { before: compiledBefore, swift: subject.map(hash),
    output: Object.fromEntries(files(join(scratch, 'out')).sort().map(path => [relative(scratch, path), digest(path)])) };
  console.log(JSON.stringify(runs));
} finally {
  for (const [path, expected] of ownedSources) {
    if (!existsSync(path)) continue;
    assert.equal(digest(path), expected, 'preserving unexpectedly changed temporary source: ' + path);
    rmSync(path);
  }
  const after = inventory();
  writeFileSync(join(here, (red ? 'red' : mutation ?? 'verification') + '.json'), JSON.stringify({
    node: process.version, before, beforeHash: hash(JSON.stringify(before)), afterHash: hash(JSON.stringify(after)), compilation, runs,
  }, null, 2) + '\n');
  assert.deepEqual(after, before, 'inputs changed while measuring');
  rmSync(scratch, { recursive: true, force: true });
}
