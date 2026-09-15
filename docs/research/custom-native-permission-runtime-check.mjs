// Post-measurement analysis of immutable k175 evidence. No guest action.
// A bounded false-trust result never counts as k174 native qualification.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('./custom-permission-runtime-evidence/', import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = name => JSON.parse(readFileSync(resolve(root, name)));
const write = (name, value) => writeFileSync(resolve(root, name), JSON.stringify(value, null, 2) + '\n');
const archives = read('result-archives.json').archives;
for (const [name, entry] of Object.entries(archives)) {
  assert.match(name, /^[a-z-]+\.json$/);
  assert.equal(entry.archive, name + '.gz');
  const packed = readFileSync(resolve(root, entry.archive));
  assert.equal(sha(packed), entry.archiveSHA256);
  const bytes = gunzipSync(packed);
  assert.equal(bytes.length, entry.bytes); assert.equal(sha(bytes), entry.sha256);
  const path = resolve(root, name);
  if (existsSync(path)) assert.deepEqual(readFileSync(path), bytes);
  else writeFileSync(path, bytes); // Ignored, exact working copy for frozen oracles.
}

const before = read('measurement-before.json'), after = read('measurement-after.json');
assert.deepEqual(after.inputs, before.inputs);
for (const [name, hash] of Object.entries(before.inputs)) assert.equal(sha(readFileSync(resolve(root, name))), hash, name);
const guest = readFileSync(resolve(root, 'final-before-identity.txt'), 'utf8');
assert.equal(readFileSync(resolve(root, 'final-after-identity.txt'), 'utf8'), guest);
const inventory = Object.fromEntries(guest.trim().split('\n').map(line => [line.slice(66), line.slice(0, 64)]));
let sysFiles = 0;
for (const [name, hash] of Object.entries(before.inputs)) {
  if (name.startsWith('runtime-sys/')) {
    assert.equal(inventory['/Users/admin/.config/modaliser/sys/' + name.slice('runtime-sys/'.length)], hash, name);
    sysFiles++;
  }
  if (name.startsWith('runtime-profile/')) assert.equal(inventory['/tmp/k141-profile/User/' + name.slice('runtime-profile/'.length)], hash, name);
}
assert(sysFiles > 0);
const binary = read('candidate-binary-identity.json');
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert.equal(inventory['/Applications/Modaliser.app/Contents/MacOS/Modaliser'], binary.deployed.sha256);

const { verifyCohort } = await import('./custom-permission-runtime-evidence/cohort-check.mjs');
const { verifyAuthority, controls } = await import('./custom-permission-runtime-evidence/authority-check.mjs');
const { verify: verifyImage } = await import('./custom-permission-runtime-evidence/layout-trial.mjs');
const { samples, input, workbench } = await import('./custom-permission-runtime-evidence/evidence-check.mjs');
const cohort = read('final-cohort.json');
let qualificationFailure;
try { verifyCohort('final'); } catch (error) { qualificationFailure = error; }
assert.equal(qualificationFailure?.message, 'the worker must witness actual apiDisabled with both trust reads true');
writeFileSync(resolve(root, 'cohort-check.log'), qualificationFailure.stack + '\n');
const states = Object.fromEntries(Object.entries(cohort.phases).map(([name, phase]) => [name,
  Object.fromEntries(['before', 'after'].map(position => [position, read(phase[position] + '-state.json')]))]));
const entries = Object.entries(states).flatMap(([name, pair]) => ['before', 'after'].map(position => [cohort.phases[name][position], pair[position]]));
assert.equal(samples(entries), 956);
const phases = {};
for (const [name, pair] of Object.entries(states)) {
  const phase = cohort.phases[name];
  input(pair.before, pair.after, phase.input, ['q', 'down', 'x', 'up'], 'q\x1b[Bx\x1b[A');
  for (const p of [phase.observation, phase.afterObservation]) {
    assert.equal(p.trustedBefore, name !== 'denied');
    assert.equal(p.trustedAfter, name !== 'denied');
    assert.equal(p.axError, name === 'denied' ? -25211 : 0);
  }
  phases[name] = { trust: phase.observation.trustedBefore, axError: phase.observation.axError,
    ready: pair.after.host.ready, terminal: 'q\\x1b[Bx\\x1b[A',
    tapCallbacks: phase.keyboardAfter.probe.events.filter(e => e.seq > phase.keyboardBefore.probe.lastSequence && e.stage === 'tap-entry').length };
}
const gapControls = [];
for (const [old, current, name] of [[states.granted.after, states.denied.before, 'denial gap'], [states.denied.after, states.restored.before, 'restoration gap']]) {
  input(old, current, [], [], '');
  const changed = structuredClone(current);
  changed.terminal += JSON.stringify({ text: 'q', hex: '71', time: (workbench(old).time + workbench(current).time) / 2 }) + '\n';
  assert.throws(() => input(old, changed, [], [], ''), error => /exact terminal input/.test(error.message));
  gapControls.push(name + ' replay');
}
const probe = cohort.phases.restored.keyboardBefore.probe.events;
const resumed = probe.findLast(e => e.stage === 'permission-resumed');
const observed = probe.findLast(e => e.stage === 'native-permission-observed' && e.seq < resumed.seq);
assert(observed && observed.axError === 0 && observed.trustedBefore && observed.trustedAfter);
assert.equal(observed.targetPID, 736); assert(observed.time >= cohort.on.started);

const authority = read('final-authority.json');
const authorityResult = verifyAuthority(authority);
assert.equal(authorityResult.pid, 956); assert.equal(authorityResult.codePID, 736);
const rejectedMutations = controls(authority);
write('authority-check.json', { ...authorityResult, rejectedMutations,
  scope: 'Existing four-case checker; all-token and queued-work-in-tracking coverage remain open.' });
const lastAuthority = authority.cases.at(-1).snapshots.at(-1).host;
const imageResult = read('final-painted-image.json');
const imageStates = ['start', 'before', 'after'].map(p => read('final-painted-image-' + p + '-state.json'));
const imageProof = verifyImage(imageResult, ...imageStates);
assert.deepEqual(imageProof, imageResult.proof);
assert.deepEqual(imageStates[0].host.events.slice(0, lastAuthority.events.length), lastAuthority.events);
assert.equal(samples(imageStates.map((state, i) => ['final-painted-image-' + ['start', 'before', 'after'][i], state])), 956);
const frame = read('painted-frame-review.json');
assert.equal(frame.sha256, sha(readFileSync(resolve(root, frame.file))));
assert.equal(frame.painted, true); assert.deepEqual(frame.rows, ['h → focus.svg', 'j → alpha.txt']);
for (const name of ['final-image', 'final-image-retry']) {
  const badStates = ['start', 'before', 'after'].map(p => read(name + '-' + p + '-state.json'));
  assert.throws(() => verifyImage({ targetColumn: 1, targetRef: 1, marker: name.toUpperCase().replaceAll('-', '_') }, ...badStates),
    error => /discriminating scroll starts at top/.test(error.message));
}

const processBefore = readFileSync(resolve(root, 'processes-final-before.txt'), 'utf8').split('\n');
const processAfter = readFileSync(resolve(root, 'processes-final-after.txt'), 'utf8').split('\n');
const processes = {};
for (const pid of [956, 736]) {
  const matches = rows => rows.filter(line => new RegExp('^\\s*' + pid + '\\s').test(line)).map(line => line.trim());
  const previous = matches(processBefore); assert.equal(previous.length, 1);
  assert.deepEqual(matches(processAfter), previous); processes[pid] = previous[0];
}
const stop = read('vm-stop.json'); assert(stop.ok && stop.stopped && stop.id === 'custom-permission-k174');
const inherited = read('inherited-verification.json');
assert.equal(inherited.inheritedInputs, 2600);
assert.equal(inherited.baseline.status, 1); assert.equal(inherited.observation.status, 0);
assert.match(inherited.baseline.stderr, /actual permission denial must revoke source readiness/);
const inheritedRoot = resolve(root, '../custom-permission-authority-evidence');
const inheritedBefore = JSON.parse(readFileSync(resolve(inheritedRoot, 'measurement-before.json')));
const inheritedAfter = JSON.parse(readFileSync(resolve(inheritedRoot, 'measurement-after.json')));
assert.deepEqual(inheritedBefore.inputs, inheritedAfter.inputs);
for (const [path, hash] of Object.entries(inheritedBefore.inputs)) assert.equal(sha(readFileSync(resolve(inheritedRoot, path))), hash, path);
for (const [file, status] of [['baseline-check.mjs', 1], ['observation-check.mjs', 0]]) {
  const check = spawnSync(process.execPath, [resolve(inheritedRoot, file)], { encoding: 'utf8' });
  assert.equal(check.status, status);
  if (status) assert.match(check.stderr, /actual permission denial must revoke source readiness/);
}
const artifactHashes = {};
for (const name of readdirSync(root).sort()) {
  if (name === 'verification.json' || name in archives || !/\.(json|jsonl|gz|png|log|txt)$/.test(name)) continue;
  artifactHashes[name] = sha(readFileSync(resolve(root, name)));
}
const result = {
  fullQualification: false,
  scope: 'Post-measurement verification of the false-trust k175 cohort; frozen native oracle still fails its required stale-true witness.',
  interval: { before: before.time, after: after.time, hostInputs: Object.keys(before.inputs).length, guestInputs: Object.keys(inventory).length, sysFiles, processes },
  phases, transitionReplayControls: gapControls,
  authority: authorityResult, image: imageProof, paintedFrame: frame.file,
  requiredFailure: qualificationFailure.message,
  remaining: ['Actual true/true/apiDisabled candidate observation', 'Role/verdict/revision evidence tied to usable recovery', 'All saved/refused row tokens', 'Queued acquisition work during native menu tracking', 'Complete four-correction runtime evidence and k174/k172/k169 reconciliation'],
  analysisSHA256: sha(readFileSync(fileURLToPath(import.meta.url))), artifactHashes,
};
write('verification.json', result);
console.log(JSON.stringify({ fullQualification: result.fullQualification, hostInputs: result.interval.hostInputs,
  guestInputs: result.interval.guestInputs, phases, authority: authorityResult.cases, imageScroll: imageProof.scroll, requiredFailure: result.requiredFailure }));
