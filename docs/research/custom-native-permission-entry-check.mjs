// Offline consistency checks for a failed native attempt; never acceptance.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, readdirSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGunzip, gunzipSync } from 'node:zlib';
import { verifyWitness } from './custom-permission-entry-evidence/witness-oracle.mjs';

const root = fileURLToPath(new URL('./custom-permission-entry-evidence/', import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = name => readFileSync(resolve(root, name));
const json = name => JSON.parse(name.endsWith('.gz') ? gunzipSync(bytes(name)) : bytes(name));
const walk = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(resolve(directory, entry.name)) : [resolve(directory, entry.name)]);

const before = json('measurement-before.json');
const after = json('measurement-after.json');
assert.deepEqual(before.inputs, after.inputs, 'host input inventory changed');
for (const [path, expected] of Object.entries(before.inputs)) {
  assert.equal(hash(bytes(path)), expected, 'host input changed: ' + path);
}
assert.deepEqual(json('cleanup-host-identity.json').mismatches, []);
assert.equal(json('cleanup-host-identity.json').checked, Object.keys(before.inputs).length);

const inventory = bytes('entry-before-identity.txt').toString();
assert.equal(bytes('entry-after-identity.txt').toString(), inventory, 'guest input changed');
const guest = new Map(inventory.trim().split('\n').map(line => {
  assert(/^[0-9a-f]{64}  \/.+$/.test(line), 'invalid guest inventory');
  return [line.slice(66), line.slice(0, 64)];
}));
assert.equal(guest.size, inventory.trim().split('\n').length, 'duplicate guest path');
const runtimePaths = new Set();
for (const directory of ['runtime-sys', 'runtime-profile']) {
  for (const path of walk(resolve(root, directory))) {
    const suffix = relative(resolve(root, directory), path);
    const remote = directory === 'runtime-sys' ? '/Users/admin/.config/modaliser/sys/' + suffix
      : '/tmp/k141-profile/User/' + suffix.replace(/^User\//, '');
    assert.equal(hash(readFileSync(path)), guest.get(remote), 'runtime copy differs: ' + path);
    runtimePaths.add(remote);
  }
}
const binary = json('candidate-binary-identity.json');
assert.equal(binary.compiled.sha256, json('candidate-build.json').binarySHA256);
assert.equal(binary.deployed.sha256, guest.get('/Applications/Modaliser.app/Contents/MacOS/Modaliser'));
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert.equal(binary.matchingPrefixBytes, binary.compiled.signature.offset);

const processes = [];
for (const [pid, command] of [[1243, '/Applications/Modaliser.app/Contents/MacOS/Modaliser'],
  [739, '/Applications/Visual Studio Code.app/Contents/MacOS/Code --user-data-dir']]) {
  const processLine = name => bytes(name).toString().split('\n').filter(line =>
    line.trim().startsWith(pid + ' ') && line.includes(command));
  const first = processLine('processes-entry-before.txt');
  assert.equal(first.length, 1, 'main process identity missing');
  assert.deepEqual(processLine('processes-entry-after.txt'), first, 'main process restarted');
  processes.push(first[0].trim());
}
assert.equal(json('vm-stop.json').stopped, true);
assert.equal(json('vm-stop.json').id, 'custom-permission-k181');
assert.equal(json('vm-list-after-stop.json').truncated, false);
assert(!json('vm-list-after-stop.json').items.some(item => item.name === 'custom-permission-k181'));
const inherited = json('inherited-verification.json');
assert.equal(inherited.length, 8);
assert(inherited.every(result => result.status === 0), 'inherited control failed');

for (const item of json('archives.json').items) {
  const archive = bytes(item.archive);
  assert.equal(archive.length, item.compressed.bytes);
  assert.equal(hash(archive), item.compressed.sha256, 'compressed evidence changed');
  const digest = createHash('sha256');
  let length = 0;
  for await (const chunk of createReadStream(resolve(root, item.archive)).pipe(createGunzip())) {
    digest.update(chunk); length += chunk.length;
  }
  assert.equal(length, item.bytes);
  assert.equal(digest.digest('hex'), item.sha256, 'raw archive changed');
}
const projection = json('entry-projection.json.gz');
const raw = json('archives.json').items.find(item => item.raw === 'final-entry.json');
assert.equal(projection.rawSHA256, raw.sha256);
assert.equal(projection.rawBytes, raw.bytes);
const roundtrip = json('projection-roundtrip.json');
assert.equal(roundtrip.rawSHA256, raw.sha256);
assert.equal(roundtrip.projectionSHA256, hash(bytes('entry-projection.json.gz')));
assert.equal(roundtrip.rebuiltSHA256, roundtrip.projectionSHA256);
assert.equal(roundtrip.projectorSHA256, hash(readFileSync(new URL('./custom-native-permission-entry-project.mjs', import.meta.url))));

let references = 0;
const diagnostics = new Map();
const validateReference = event => {
  const probe = projection.probes[event.probe.reference];
  assert(probe, 'missing probe reference');
  assert.equal(event.probe.sha256, hash(JSON.stringify(probe)), 'probe reference changed');
};
for (const item of projection.record.cases) for (const snapshot of item.snapshots) {
  assert.equal(snapshot.host.error, null, 'host instrument failed');
  assert.equal(snapshot.host.dropped, 0, 'host journal gap');
  for (const event of snapshot.host.events) {
    if (event.name === 'keyboard-sample') { validateReference(event); references++; }
    if (event.name === 'permission-sample') {
      if (diagnostics.has(event.id)) assert.deepEqual(diagnostics.get(event.id), event);
      diagnostics.set(event.id, event);
    }
  }
}
assert.equal(references, projection.references);
const witnesses = Object.values(projection.probes).map(probe => probe.permissionWitness);
const retainedBoundary = witnesses[0].events[0];
assert.deepEqual([retainedBoundary.seq, retainedBoundary.stage, retainedBoundary.denialDelivered], ['1130', 'observation-finished', false]);
const allRows = [...new Map(witnesses.flatMap(witness => witness.events).map(row => [row.seq, row])).values()]
  .sort((a, b) => BigInt(a.seq) < BigInt(b.seq) ? -1 : 1);
// The host freeze precedes entry; the actual departure marks entry on the
// guest clock. Never compare a guest event timestamp to the host freeze clock.
assert(Date.parse(before.time) < Date.parse(projection.record.started));
const departure = projection.record.cases[0].snapshots[0].host.events.find(event => event.name === 'departure-action');
assert(departure);
const boundary = allRows.find(row => row.stage === 'observation-finished' && row.time >= departure.time);
assert(boundary && boundary.denialDelivered === false && boundary.revision === '0');
assert(boundary.time < projection.record.cases[0].off.started, 'entry lacks a completed pre-loss boundary');
const retainedPrefix = verifyWitness(witnesses, { afterSequence: retainedBoundary.seq, requireDisagreement: false });
const options = { afterSequence: boundary.seq };
let strictFailure;
try { verifyWitness(witnesses, options); }
catch (error) { strictFailure = error.message; }
assert.equal(strictFailure, 'missing true-trust/apiDisabled witness', 'unexpected strict qualification result');
// This reports structural facts only; the mandatory native criterion above failed.
const prefix = verifyWitness(witnesses, { ...options, requireDisagreement: false });
const nativeRows = new Map(allRows.filter(event => event.stage === 'native-verdict'
  && BigInt(event.seq) > BigInt(boundary.seq)).map(event => [event.seq, event]));
const distribution = {};
for (const row of nativeRows.values()) {
  const key = JSON.stringify([row.trustedBefore, row.readPerformed, row.axError, row.trustedAfter, row.verdict]);
  distribution[key] = (distribution[key] ?? 0) + 1;
}
const diagnosticDistribution = {};
for (const row of diagnostics.values()) {
  assert.equal(row.process, 1243); assert.equal(row.targetPID, 739);
  const key = JSON.stringify([row.trustedBefore, row.axError, row.trustedAfter]);
  diagnosticDistribution[key] = (diagnosticDistribution[key] ?? 0) + 1;
}
assert(![...diagnostics.values()].some(row => row.trustedBefore && row.trustedAfter && row.axError === -25211));

const cases = projection.record.cases;
assert.deepEqual(cases.map(item => item.kind), ['ready', 'read', 'publication']);
const at = (item, name) => {
  const found = item.snapshots.find(snapshot => snapshot.name === name);
  assert(found, 'missing snapshot: ' + name); return found.host;
};
const retained = (host, stage) => {
  assert.equal(host.ready, false); assert.equal(host.bindingWanted, false);
  assert.equal(host.bindingRunning, true);
  assert.equal(host.watching, true, 'watcher removed before return');
  assert.equal(host.axWatching, true, 'AX watcher removed before return');
  assert(host.lifetime.held.includes(stage));
};
const drained = host => {
  for (const key of ['ready', 'bindingWanted', 'bindingRunning', 'watching', 'axWatching']) assert.equal(host[key], false);
  assert.deepEqual(host.lifetime.held, []); assert.equal(host.error, null);
};
for (const item of cases) {
  for (const key of ['off', 'on', 'offAgain', 'onAgain']) if (item[key]) {
    const stimulus = item[key]; const on = key.startsWith('on');
    assert.equal(stimulus.action, 0);
    assert.equal(stimulus.before, on ? 0 : 1); assert.equal(stimulus.after, on ? 1 : 0);
    assert.equal(stimulus.pidBefore, 739); assert.equal(stimulus.pidAfter, 739);
    assert.equal(stimulus.frontBefore, 'com.microsoft.VSCode');
    assert.equal(stimulus.frontAfter, 'com.microsoft.VSCode');
  }
}
assert.equal(at(cases[0], 'acquired').ready, true);
retained(at(cases[0], 'denied'), 'source-return');
retained(at(cases[0], 'denied-again'), 'source-return');
retained(at(cases[1], 'denied'), 'source-read');
retained(at(cases[1], 'old-row-refused'), 'source-read');
retained(at(cases[1], 'read-released'), 'source-return');
for (const item of cases.slice(0, 2)) { assert(item.ended); drained(at(item, 'drained')); }
const publication = cases[2];
assert.equal(publication.ended, undefined); assert.equal(projection.record.ended, undefined);
const denied = publication.snapshots.filter(snapshot => snapshot.name.startsWith('publication-denied-'));
assert.equal(denied.length, 34);
denied.forEach((snapshot, index) => {
  assert.equal(snapshot.name, 'publication-denied-' + index);
  retained(snapshot.host, 'source-return');
  assert(snapshot.host.lifetime.held.includes('source-publication'));
});
const lastDiagnostic = denied.at(-1).host.events.filter(event => event.name === 'permission-sample').at(-1);
const retainedSecondsAfterOff = lastDiagnostic.ended - publication.off.ended;
assert(retainedSecondsAfterOff > 164);
assert(bytes('entry-progress.log').toString().includes('RangeError: Invalid string length'));

// Cleanup is outside the primary freeze; do not join its bounded witness ring.
const cleanup = json('cleanup-restoration.json.gz');
assert(Date.parse(cleanup.started) > Date.parse(after.time));
assert.equal(cleanup.on.before, 0); assert.equal(cleanup.on.after, 1);
retained(cleanup.restored, 'source-return');
retained(cleanup.publication, 'source-return');
drained(cleanup.drained);
assert.deepEqual(cleanup.drained.lifetime.events.slice(-4).map(event => [event.name, event.stage]), [
  ['released', 'source-publication'], ['released', 'source-return'],
  ['returned', 'source-return'], ['object-released', 'source-observation']]);
assert.equal(cleanup.drained.events.find(event => event.name === 'boot').pid, 1243);

// Observed controls: holes, altered raw answers, premature release and bad links fail.
const gap = structuredClone(witnesses);
for (const witness of gap) witness.events = witness.events.filter(row => BigInt(row.seq) !== BigInt(boundary.seq) + 1n);
assert.throws(() => verifyWitness(gap, options), /witness sequence gap/);
const forged = structuredClone(witnesses);
const usable = [...nativeRows.values()].find(row => row.verdict === 'usable').seq;
for (const witness of forged) for (const row of witness.events) if (row.seq === usable) row.axError = -25211;
assert.throws(() => verifyWitness(forged, options), /native classification disagrees/);
assert.throws(() => retained({ ...at(cases[0], 'denied'), watching: false }, 'source-return'), /watcher removed/);
const reference = cases[0].snapshots.flatMap(snapshot => snapshot.host.events).find(event => event.name === 'keyboard-sample');
assert.throws(() => validateReference({ ...reference, probe: { ...reference.probe, sha256: '0'.repeat(64) } }), /probe reference changed/);

console.log(JSON.stringify({ evidenceConsistent: true, nativeQualification: false,
  strictFailure, hostInputs: Object.keys(before.inputs).length, guestInputs: guest.size,
  distinctRuntimeCopies: runtimePaths.size, processes, inheritedChecks: inherited.length,
  retainedPrefix: { afterSequence: retainedBoundary.seq, includesSetupWarmup: true, ...retainedPrefix },
  prefix: { afterSequence: boundary.seq, afterGuestDeparture: departure.time, ...prefix }, probes: witnesses.length, references,
  nativeDistribution: distribution, diagnostics: diagnostics.size, diagnosticDistribution,
  publicationSamples: denied.length, retainedSecondsAfterOff,
  cleanup: { separateInterval: true, drained: true, guestStopped: true }, rejectingControls: 4
}, null, 2));
