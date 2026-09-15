// Post-run evidence consistency check. The strict native oracle is unchanged.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSnapshot } from '../custom-permission-entry-recorder/snapshot.mjs';
import { verifyWitness } from './repaired/witness-oracle.mjs';

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log(`Check the retained k183 comparison without running a guest.
Usage: node check.mjs [--current-inputs]
Default: validate archives, stored input identities, timing, processes and native rows.
--current-inputs: also hash every original host input; retained /tmp binaries must exist.
Output: one JSON object. Exit 0 means evidence consistency, never native qualification.
Exit 1: evidence mismatch (inspect the named assertion; do not replace receipts).
Exit 2: invalid option.
Examples:
  node docs/research/custom-permission-entry-control-evidence/check.mjs
  node docs/research/custom-permission-entry-control-evidence/check.mjs --current-inputs`);
  process.exit(0);
}
if (args.some(arg => arg !== '--current-inputs')) {
  console.error(JSON.stringify({ code: 'USAGE', error: 'Use --help for supported options.' }));
  process.exit(2);
}
const root = fileURLToPath(new URL('.', import.meta.url));
const json = path => JSON.parse(readFileSync(path));
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const walk = path => readdirSync(path, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
const processes = value => value.split('\n').filter(row =>
  row.includes('/Applications/Modaliser.app/Contents/MacOS/Modaliser') ||
  (row.includes('/Applications/Visual Studio Code.app/Contents/MacOS/Code') && row.includes('--user-data-dir')));
const inventory = path => new Map(readFileSync(path, 'utf8').trim().split('\n').map(row => {
  assert.match(row, /^[0-9a-f]{64}  \/.+/); return [row.slice(66), row.slice(0, 64)];
}));
const unique = values => {
  const result = new Map();
  for (const row of values) {
    assert.match(String(row.seq), /^[0-9]+$/);
    if (result.has(row.seq)) assert.deepEqual(row, result.get(row.seq));
    result.set(row.seq, row);
  }
  return [...result.values()];
};

try {
  const plan = json(resolve(root, 'comparison.json'));
  const result = { evidenceConsistent: true, nativeQualification: false,
    currentHostInputsChecked: args.includes('--current-inputs'), checkerSHA256: digest(fileURLToPath(import.meta.url)), arms: {} };
  const inventories = {};
  for (const arm of plan.arms) {
    const directory = resolve(root, arm);
    const read = name => json(resolve(directory, name));
    const before = read('measurement-before.json'), after = read('measurement-after.json');
    assert.deepEqual(before.inputs, after.inputs, arm + ': frozen host inputs changed');
    const build = read('candidate-build.json');
    for (const [path, hash] of Object.entries(build.before))
      assert.equal(before.inputs[relative(directory, resolve(path))], hash, arm + ': original build input ' + path);
    if (args.includes('--current-inputs')) for (const [path, hash] of Object.entries(before.inputs))
      assert.equal(digest(resolve(directory, path)), hash, arm + ': current input ' + path);
    const guest = inventory(resolve(directory, 'entry-before-identity.txt'));
    assert.deepEqual(inventory(resolve(directory, 'entry-after-identity.txt')), guest);
    inventories[arm] = guest;
    for (const file of walk(resolve(directory, 'runtime-sys')))
      assert.equal(digest(file), guest.get('/Users/admin/.config/modaliser/sys/' + file.slice(resolve(directory, 'runtime-sys').length + 1)), file);
    for (const name of ['settings.json', 'keybindings.json'])
      assert.equal(digest(resolve(directory, 'runtime-profile/User', name)), guest.get('/tmp/k141-profile/User/' + name));
    const pids = processes(readFileSync(resolve(directory, 'processes-entry-before.txt'), 'utf8'));
    assert.equal(pids.length, 2);
    assert.deepEqual(processes(readFileSync(resolve(directory, 'processes-entry-after.txt'), 'utf8')), pids);
    const binary = read('candidate-binary-identity.json');
    assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
    assert.equal(binary.compiled.sha256, build.binarySHA256);
    assert.equal(binary.deployed.sha256, guest.get('/Applications/Modaliser.app/Contents/MacOS/Modaliser'));
    const record = read('final-entry.json'), cleanup = read('cleanup.json'), stop = read('vm-stop.json');
    assert(record.ended && !record.failure && !cleanup.failure);
    assert.deepEqual(record.failures, []);
    assert(record.elapsedMilliseconds < plan.armStopMilliseconds);
    assert.deepEqual(record.cases.map(item => item.kind), ['ready', 'read', 'publication']);
    assert(record.waits.every(wait => wait.outcome === 'satisfied'));
    const refs = [...record.cases.flatMap(item => item.snapshots), ...record.waits];
    const allRefs = [...refs, ...cleanup.snapshots];
    assert.equal(new Set(allRefs.map(ref => ref.file)).size, allRefs.length);
    const states = refs.map(ref => readSnapshot(directory, ref));
    for (const ref of cleanup.snapshots) assert.equal(readSnapshot(directory, ref).host.error, null);
    assert(states.every(state => state.host.error === null));
    const publication = record.cases.at(-1), samples = publication.snapshots.filter(ref => ref.name.startsWith('denied-'));
    assert(publication.dwell.actualMilliseconds >= plan.deniedDwellMilliseconds);
    assert(samples.every(ref => ref.sampleStartMilliseconds >= publication.dwell.startMilliseconds &&
      ref.sampleStartMilliseconds < publication.dwell.startMilliseconds + plan.deniedDwellMilliseconds));
    const diagnostics = unique(states.flatMap(state => state.host.events.filter(event => event.name === 'permission-sample')));
    const disagreements = diagnostics.filter(row => row.trustedBefore && row.trustedAfter && row.axError === -25211);
    assert.equal(disagreements.length, 0);
    assert(cleanup.drained && cleanup.final.after === 1 && stop.ok && stop.stopped);
    assert.equal(stop.id, 'custom-permission-k183-' + arm);
    const summary = { snapshots: refs.length, cleanupSnapshots: cleanup.snapshots.length,
      diagnostics: diagnostics.length, diagnosticDisagreements: disagreements.length,
      dwellMilliseconds: publication.dwell.actualMilliseconds, dwellSamples: samples.length,
      maximumSampleMilliseconds: Math.max(...samples.map(ref => ref.sampleMilliseconds)),
      lastSampleStartAfterOffMilliseconds: samples.at(-1).sampleStartMilliseconds - publication.dwell.startMilliseconds,
      hostInputs: Object.keys(before.inputs).length, guestInputs: guest.size, processes: pids, stopped: true };
    if (arm === 'repaired') {
      const acquired = readSnapshot(directory, record.cases[0].snapshots.find(ref => ref.name === 'acquired'));
      const baseline = acquired.host.events.filter(event => event.name === 'keyboard-sample').at(-1).probe.permissionWitness;
      const afterSequence = baseline.events.filter(row => row.stage === 'observation-finished').at(-1).seq;
      const probes = unique(states.flatMap(state => state.host.events.filter(event => event.name === 'keyboard-sample')));
      const witnesses = probes.map(event => event.probe.permissionWitness);
      assert.throws(() => verifyWitness(witnesses, { afterSequence }), /missing true-trust\/apiDisabled witness/);
      summary.strictWitness = 'missing true-trust/apiDisabled witness';
      summary.structuralWitness = verifyWitness(witnesses, { afterSequence, requireDisagreement: false, requireRecovery: false });
      const rows = unique(witnesses.flatMap(witness => witness.events));
      const native = rows.filter(row => row.stage === 'native-verdict' && BigInt(row.seq) > BigInt(afterSequence));
      const performed = native.filter(row => row.readPerformed), skipped = native.filter(row => !row.readPerformed);
      assert(performed.every(row => row.trustedBefore && row.trustedAfter && row.axError === 0 && row.verdict === 'usable'));
      assert(skipped.every(row => row.trustedBefore === false && row.axError === null && row.trustedAfter === null && row.verdict === 'denied'));
      summary.native = { afterSequence, retainedRows: rows.length, observations: native.length,
        actualSuccessfulReads: performed.length, falseBeforeSkippedReads: skipped.length, disagreements: 0 };
      assert.equal(read('entry-analysis.json').native.verdicts, native.length);
    }
    result.arms[arm] = summary;
  }
  const paths = [...new Set([...inventories.rejected.keys(), ...inventories.repaired.keys()])];
  result.guestDifferences = paths.filter(path => inventories.rejected.get(path) !== inventories.repaired.get(path)).sort();
  assert.deepEqual(result.guestDifferences, ['/Applications/Modaliser.app/Contents/MacOS/Modaliser', '/Users/admin/.config/modaliser/sys/.bundle-fingerprint']);
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(JSON.stringify({ code: 'EVIDENCE_MISMATCH', error: String(error), stack: error.stack }));
  process.exitCode = 1;
}
