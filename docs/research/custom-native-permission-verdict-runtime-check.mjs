// Post-measurement evidence check. Success means the bounded report is
// reproducible; the unchanged native qualification oracles must still fail.
// Run from the repository root. No guest, permission helper or GUI is started.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { verifyCohort } from './custom-permission-verdict-runtime-evidence/cohort-check.mjs';
import { verifyWitness } from './custom-permission-verdict-runtime-evidence/witness-oracle.mjs';
import { verify as verifyImage } from './custom-permission-verdict-runtime-evidence/layout-trial.mjs';
import { samples, receipt } from './custom-permission-verdict-runtime-evidence/evidence-check.mjs';
import { imageDocument } from './custom-permission-verdict-runtime-evidence/capture.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const here = fileURLToPath(new URL('./custom-permission-verdict-runtime-evidence/', import.meta.url));
assert.equal(process.cwd(), resolve(repo), 'run from the repository root');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = path => hash(readFileSync(path));
const json = name => JSON.parse(readFileSync(resolve(here, name)));
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const path = resolve(dir, entry.name);
  return entry.isDirectory() ? walk(path) : [path];
});
const fails = (run, message) => assert.throws(run,
  error => error.code === 'ERR_ASSERTION' && error.message.split('\n')[0] === message, message);

const archives = json('result-archives.json').archives;
for (const [name, record] of Object.entries(archives)) {
  assert.match(name, /^[a-z-]+\.jsonl?$/);
  assert.equal(record.archive, name + '.gz');
  const compressed = readFileSync(resolve(here, record.archive));
  assert.equal(compressed.length, record.archiveBytes);
  assert.equal(hash(compressed), record.archiveSHA256);
  const bytes = gunzipSync(compressed);
  assert.equal(bytes.length, record.bytes);
  assert.equal(hash(bytes), record.sha256);
  const path = resolve(here, name);
  if (existsSync(path)) assert.deepEqual(readFileSync(path), bytes, 'raw result drift: ' + name);
  else writeFileSync(path, bytes, { flag: 'wx' });
}
for (const [name, sha] of Object.entries(json('result-integrity.json'))) {
  assert.equal(digest(resolve(here, name)), sha, 'result drift: ' + name);
}

const before = json('measurement-before.json');
const after = json('measurement-after.json');
assert(Date.parse(before.time) < Date.parse(after.time));
assert.deepEqual(before.inputs, after.inputs, 'measured input drift');
const inputPaths = walk(here).filter(path => /\.(mjs|swift|scm)$/.test(path)
  || ['/fixture/', '/runtime-sys/', '/runtime-profile/'].some(part => path.includes(part)));
for (const name of ['subject.json', 'candidate-build.json', 'helper-build.json',
  'candidate-binary-identity.json', 'build-environment.json', 'toolchain.json',
  'setup-archives.json', 'guest-environment.json', 'predecessor-inputs.json',
  'setup-exclusions.json', 'inherited-verification.json']) inputPaths.push(resolve(here, name));
const build = json('candidate-build.json'), subject = json('subject.json');
inputPaths.push(...Object.keys(build.before).map(path => resolve(repo, path)));
inputPaths.push(...Object.values(subject.replacements).map(path => resolve(here, path)));
const current = Object.fromEntries([...new Set(inputPaths)].sort()
  .map(path => [relative(here, path), digest(path)]));
assert.deepEqual(current, before.inputs, 'current input set differs from frozen subject');
assert.equal(Object.keys(current).length, 2617);
const predecessors = json('predecessor-inputs.json');
assert.equal(Object.keys(predecessors).length, 82);
for (const [path, sha] of Object.entries(predecessors)) {
  assert.equal(digest(resolve(repo, path)), sha, 'predecessor drift: ' + path);
}
assert.equal(subject.vm, 'custom-permission-k179');
assert.equal(subject.instrumentParent, 'custom-native-permission-verdict-instrument-k178');
for (const [injected, source] of Object.entries(subject.replacements)) {
  assert.equal(digest(resolve(here, source)), build.during[injected], 'compiled replacement drift');
}
const inherited = spawnSync(process.execPath,
  ['docs/research/custom-permission-verdict-evidence/verify.mjs', 'revalidate'],
  { cwd: repo, encoding: 'utf8', timeout: 55000, maxBuffer: 1024 * 1024 });
assert(!inherited.error, inherited.error?.message);
assert.equal(inherited.status, 0, inherited.stdout + inherited.stderr);
assert.deepEqual(JSON.parse(inherited.stdout),
  { revalidated: true, nativeQualification: false, inputCount: 2515, commands: 9 });

const inventory = readFileSync(resolve(here, 'final-before-identity.txt'), 'utf8');
assert.equal(inventory, readFileSync(resolve(here, 'final-after-identity.txt'), 'utf8'));
const guest = new Map(inventory.trim().split('\n').map(row => {
  const match = /^([a-f0-9]{64})  (\/.+)$/.exec(row);
  assert(match, 'invalid guest inventory row');
  return [match[2], match[1]];
}));
assert.equal(guest.size, 3264);
assert.equal(guest.size, inventory.trim().split('\n').length);
let runtimeCopies = 0;
for (const [local, remote] of [['runtime-sys/sys', '/Users/admin/.config/modaliser/sys'],
  ['runtime-profile/User', '/tmp/k141-profile/User']]) {
  const base = resolve(here, local);
  for (const path of walk(base)) {
    assert.equal(digest(path), guest.get(remote + '/' + relative(base, path)));
    runtimeCopies++;
  }
}
assert.equal(runtimeCopies, 95);
const helper = json('helper-build.json');
assert.equal(digest(resolve(here, helper.source)), helper.sourceSHA256);
assert.equal(guest.get(helper.deployed), helper.binarySHA256);
assert.equal(digest(helper.binary), helper.binarySHA256);

const binary = json('candidate-binary-identity.json');
const prefixes = [];
for (const record of [binary.compiled, binary.deployed]) {
  const bytes = readFileSync(record.path);
  assert.equal(bytes.length, record.bytes);
  assert.equal(hash(bytes), record.sha256);
  assert.equal(bytes.readUInt32LE(0), 0xfeedfacf);
  assert.equal(bytes.readUInt32LE(record.signature.commandOffset), 29);
  assert.equal(bytes.readUInt32LE(record.signature.commandOffset + 8), record.signature.offset);
  assert.equal(bytes.readUInt32LE(record.signature.commandOffset + 12), record.signature.size);
  assert.equal(bytes.readUInt32LE(record.linkedit.commandOffset), 25);
  assert.equal(bytes.subarray(record.linkedit.commandOffset + 8, record.linkedit.commandOffset + 24)
    .toString().replace(/\0/g, ''), '__LINKEDIT');
  assert.equal(Number(bytes.readBigUInt64LE(record.linkedit.commandOffset + 48)), record.linkedit.size);
  assert.equal(record.signature.offset + record.signature.size, bytes.length);
  assert.equal(record.linkedit.offset + record.linkedit.size, bytes.length);
  const prefix = Buffer.from(bytes.subarray(0, record.signature.offset));
  prefix.fill(0, record.signature.commandOffset + 12, record.signature.commandOffset + 16);
  prefix.fill(0, record.linkedit.commandOffset + 48, record.linkedit.commandOffset + 56);
  assert.equal(hash(prefix), record.normalizedSHA256);
  prefixes.push(prefix);
}
assert.deepEqual(prefixes[0], prefixes[1]);
assert.equal(prefixes[0].length, binary.matchingPrefixBytes);
assert.equal(binary.compiled.sha256, build.binarySHA256);
assert.equal(guest.get('/Applications/Modaliser.app/Contents/MacOS/Modaliser'), binary.deployed.sha256);
const processes = phase => readFileSync(resolve(here, 'processes-final-' + phase + '.txt'), 'utf8')
  .split('\n').map(row => row.trim()).filter(row =>
    row.endsWith('/Applications/Modaliser.app/Contents/MacOS/Modaliser')
    || row.includes('/Applications/Visual Studio Code.app/Contents/MacOS/Code --user-data-dir '));
const identities = processes('before');
assert.equal(identities.length, 2);
assert.deepEqual(identities, processes('after'));
assert(identities.some(row => /^916\s/.test(row)));
assert(identities.some(row => /^784\s/.test(row)));

const cohort = json('final-cohort.json');
const entries = [], snapshots = [];
for (const phase of Object.values(cohort.phases)) {
  for (const position of ['Before', 'After']) {
    const sample = phase['keyboard' + position];
    const name = phase[position.toLowerCase()];
    const state = json(name + '-state.json');
    entries.push([name, state]);
    assert.deepEqual(state.host.events.find(row => row.name === 'keyboard-sample' && row.id === sample.id), sample);
    snapshots.push(sample.probe.permissionWitness);
  }
}
const inInterval = value => {
  const time = Date.parse(value);
  assert(time >= Date.parse(before.time) && time <= Date.parse(after.time), 'outside host measurement interval');
};
inInterval(cohort.started); inInterval(cohort.ended);
for (const [, state] of entries) { inInterval(state.captureStarted); inInterval(state.capturedAt); }
fails(() => verifyCohort('final'), 'the worker must witness actual apiDisabled with both trust reads true');
const witnessReceipt = json('final-witness-check.json');
const boundary = snapshots[0].events.find(row => row.stage === 'observation-finished');
assert(snapshots[0].events.every(row => row.revision === '0'));
assert.equal(boundary.denialDelivered, false);
assert.deepEqual(witnessReceipt.options, { afterSequence: boundary.seq });
assert.equal(witnessReceipt.error, 'AssertionError [ERR_ASSERTION]: missing true-trust/apiDisabled witness');
assert.equal(witnessReceipt.nativeQualification, false);
const options = witnessReceipt.options;
fails(() => verifyWitness(snapshots, options), 'missing true-trust/apiDisabled witness');
// That final assertion follows every per-row guard. Keep the default oracle,
// then count the linked recovery; do not disable its required native condition.
const rows = [...new Map(snapshots.flatMap(snapshot => snapshot.events)
  .filter(row => BigInt(row.seq) > BigInt(boundary.seq)).map(row => [row.seq, row])).values()]
  .sort((a, b) => Number(BigInt(a.seq) - BigInt(b.seq)));
assert.equal(rows.length, 865);
const native = rows.filter(row => row.stage === 'native-verdict');
assert.equal(native.length, 167);
assert(native.every(row => row.callingPID === 916 && row.targetPID === 784));
const denied = native.filter(row => row.verdict === 'denied');
assert.equal(denied.length, 24);
assert(denied.every(row => row.trustedBefore === false && row.readPerformed === false
  && row.trustedAfter === null && row.axError === null));
const enabled = rows.filter(row => row.stage === 'tap-enabled');
assert.equal(enabled.length, 1);
assert.equal(enabled[0].observation, '1717');
assert.equal(enabled[0].revision, '50');
const recovery = rows.filter(row => row.observation === enabled[0].observation
  || ['tap-cleanup-taken', 'cleanup-finished'].includes(row.stage));
for (const row of recovery) assert(row.time >= cohort.off.started && row.time <= cohort.phases.restored.observation.started);
const mutations = [
  ['gap', 'witness sequence gap', list => {
    for (const snapshot of list) snapshot.events = snapshot.events.filter(row => row.seq !== enabled[0].seq);
  }],
  ['self target', 'native read lacks remote trust samples', list => {
    for (const row of list.flatMap(snapshot => snapshot.events)) {
      if (row.stage === 'native-verdict' && row.observation === '1717') row.targetPID = row.callingPID;
    }
  }],
  ['wrong enable revision', 'tap enable lacks current resume admission', list => {
    for (const row of list.flatMap(snapshot => snapshot.events)) {
      if (row.seq === enabled[0].seq) row.revision = '49';
    }
  }],
];
for (const [, message, mutate] of mutations) {
  const changed = structuredClone(snapshots); mutate(changed);
  fails(() => verifyWitness(changed, options), message);
}

const trial = json('painted-retry.json');
const trialStates = ['start', 'before', 'after'].map(part => json('painted-retry-' + part + '-state.json'));
assert.equal(samples(['start', 'before', 'after'].map((part, i) =>
  ['painted-retry-' + part, trialStates[i]])), 916);
for (const state of trialStates) { inInterval(state.captureStarted); inInterval(state.capturedAt); }
inInterval(trial.started); inInterval(trial.ended);
for (const [index, action] of trial.input.entries()) {
  receipt(action, ['f6', 'h', 'space'][index]); inInterval(action.started); inInterval(action.ended);
}
assert.equal(trial.input.length, 3);
assert.deepEqual(verifyImage(trial, ...trialStates), trial.proof);
const imageAfter = structuredClone(trialStates[2]);
const image = imageDocument(imageAfter).find(doc => new URL(doc.url).searchParams.get('id') === trial.proof.mapping.container);
const imageBefore = imageDocument(trialStates[1]).find(doc => new URL(doc.url).searchParams.get('id') === trial.proof.mapping.container);
const space = image.events.find(row => row.time > imageBefore.time && row.type === 'keydown' && row.key === ' ');
assert(space); space.trusted = false;
fails(() => verifyImage(trial, trialStates[0], trialStates[1], imageAfter),
  'trusted unmodified Space inside the observed interval');
assert.throws(() => verifyImage(json('final-retry.json'),
  ...['start', 'before', 'after'].map(part => json('final-retry-' + part + '-state.json'))),
  error => error.code === 'ERR_ASSERTION' && error.message.startsWith('discriminating scroll starts at top'));
const visual = json('painted-overlay-review.json');
assert.equal(digest(resolve(here, visual.file)), visual.sha256);
assert.equal(imageBefore.scroll.y, 0);
assert.equal(trial.proof.scroll, 441);

const controls = ['native-read-check', 'access-check', 'tap-cleanup-check', 'escape-check',
  'replay-check', 'arbitration-check', 'trace-check', 'review-controls'];
for (const name of controls) {
  const saved = json(name + '-runtime-receipt.json');
  assert.equal(saved.status, 0);
  assert(Date.parse(saved.started) < Date.parse(saved.ended));
  assert(Date.parse(saved.ended) < Date.parse(before.time));
  assert.equal(saved.command[1], relative(repo, resolve(here, name + '.mjs')));
}
assert.deepEqual(json('vm-stop.json'),
  { id: 'custom-permission-k179', ok: true, schema_version: '1.0', stopped: true });
const listed = json('vm-list-after-stop.json');
assert(listed.ok && !listed.truncated);
assert(!listed.items.some(item => item.name === 'custom-permission-k179'));

console.log(JSON.stringify({
  evidenceConsistent: true, nativeQualification: false,
  hostInputs: Object.keys(current).length, predecessorInputs: Object.keys(predecessors).length,
  guestInputs: guest.size, runtimeCopies, inheritedCommands: 9, runtimeControlReceipts: controls.length,
  resultArchives: Object.keys(archives).length, processes: identities,
  witness: { first: rows[0].seq, last: rows.at(-1).seq, rows: rows.length,
    observations: native.length, deniedSkippedReads: denied.length, trueTrustApiDisabled: 0,
    recoveryObservation: enabled[0].observation, recoveryRevision: enabled[0].revision,
    tapEnableSequence: enabled[0].seq },
  expectedQualificationFailures: ['cohort: missing actual true/true/apiDisabled',
    'witness: missing true-trust/apiDisabled witness'],
  image: { from: imageBefore.scroll.y, to: trial.proof.scroll, zoom: imageBefore.image.zoom,
    container: trial.proof.mapping.container, visuallyReviewed: visual.file },
  rejectedEvidenceControls: ['gap', 'self target', 'wrong enable revision', 'untrusted Space',
    'retained nonzero image baseline'],
  guestStopped: true,
}, null, 2));
