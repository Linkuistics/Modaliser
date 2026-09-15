// Offline evidence consistency; a partial or inconclusive experiment stays so.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSnapshot } from '../custom-permission-entry-recorder/snapshot.mjs';

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log(`Check the retained k185 history experiment without running a guest.
Usage: node check.mjs [--current-inputs]
Default: check archives, identities, process starts, cohort input and recorded limits.
--current-inputs: also hash every frozen host input, including retained /tmp binaries.
Outputs one JSON object. Exit 0 means consistent evidence, never native qualification.
Exit 1 means an evidence mismatch; inspect it and preserve the original receipts.
Exit 2 means invalid arguments.
Examples:
  node docs/research/custom-permission-entry-history-evidence/check.mjs
  node docs/research/custom-permission-entry-history-evidence/check.mjs --current-inputs`);
  process.exit(0);
}
if (args.some(arg => arg !== '--current-inputs')) {
  console.error(JSON.stringify({ code: 'USAGE', error: 'Use --help for supported options.' }));
  process.exit(2);
}
const root = fileURLToPath(new URL('.', import.meta.url));
const json = path => JSON.parse(readFileSync(path));
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const inventory = path => new Map(readFileSync(path, 'utf8').trim().split('\n').map(row => {
  assert.match(row, /^[0-9a-f]{64}  \/.+/); return [row.slice(66), row.slice(0, 64)];
}));
const processes = path => readFileSync(path, 'utf8').split('\n').flatMap(row => {
  const match = row.match(/^\s*(\d+)\s+(\w+\s+\w+\s+\d+\s+[\d:]+\s+\d+)\s+(.+)$/);
  if (!match) return [];
  const command = match[3];
  return command === '/Applications/Modaliser.app/Contents/MacOS/Modaliser' ||
    command.startsWith('/Applications/Visual Studio Code.app/Contents/MacOS/Code --user-data-dir')
    ? [{ pid: Number(match[1]), started: match[2], command }] : [];
});
const walk = path => readdirSync(path, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
const documents = state => state.runtime.results.flatMap(row => row.entries.map(entry => entry.result.result?.value)).filter(value => value?.document);
try {
  const plan = json(resolve(root, 'comparison.json'));
  const output = { evidenceConsistent: true, nativeQualification: false, comparison: 'inconclusive',
    currentHostInputsChecked: args.includes('--current-inputs'), checkerSHA256: digest(fileURLToPath(import.meta.url)), arms: {} };
  const guests = {};
  for (const arm of plan.arms) {
    const directory = resolve(root, arm), read = name => json(resolve(directory, name));
    const summary = { intervals: {} };
    for (const interval of ['preliminary', 'measurement']) {
      const before = read(interval + '-before.json'), after = read(interval + '-after.json');
      assert.deepEqual(before.inputs, after.inputs, arm + ': frozen host input change');
      for (const receipt of ['initial-build.json', 'candidate-build.json']) {
        const build = read(receipt);
        for (const [path, hash] of Object.entries(build.before))
          assert.equal(before.inputs[relative(directory, resolve(path))], hash, path);
        assert.equal(before.inputs[relative(directory, build.binary)], build.binarySHA256);
      }
      if (args.includes('--current-inputs')) for (const [path, hash] of Object.entries(before.inputs))
        assert.equal(digest(resolve(directory, path)), hash, path);
      const label = interval === 'measurement' ? 'entry' : interval;
      const guest = inventory(resolve(directory, label + '-before-identity.txt'));
      assert.deepEqual(inventory(resolve(directory, label + '-after-identity.txt')), guest);
      const pids = processes(resolve(directory, 'processes-' + label + '-before.txt'));
      assert.equal(pids.length, 2);
      assert.deepEqual(processes(resolve(directory, 'processes-' + label + '-after.txt')), pids);
      const runtime = resolve(directory, 'runtime', interval);
      for (const file of walk(resolve(runtime, 'sys')))
        assert.equal(digest(file), guest.get('/Users/admin/.config/modaliser/sys/' + relative(resolve(runtime, 'sys'), file)), file);
      for (const name of ['settings.json', 'keybindings.json'])
        assert.equal(digest(resolve(runtime, 'profile/User', name)), guest.get('/tmp/k141-profile/User/' + name));
      const binary = read('runtime/' + interval + '/deployed.json');
      assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
      assert.equal(binary.compiled.sha256, read(interval === 'preliminary' ? 'initial-build.json' : 'candidate-build.json').binarySHA256);
      assert.equal(binary.deployed.sha256, guest.get('/Applications/Modaliser.app/Contents/MacOS/Modaliser'));
      summary.intervals[interval] = { hostInputs: Object.keys(before.inputs).length, guestInputs: guest.size, processes: pids };
      if (interval === 'measurement') guests[arm] = guest;
    }
    const cohort = read((arm === 'procedure' ? 'preliminary-continuation' : 'preliminary') + '-cohort.json');
    assert(cohort.ended);
    summary.preliminary = {};
    for (const phase of ['granted', 'denied', 'restored']) {
      const item = cohort.phases[phase];
      assert.deepEqual(item.input.map(action => action.key), ['q', 'down', 'x', 'up']);
      assert(item.input.every(action => action.down.ok && action.up.ok && action.ended));
      const before = read(item.before + '-state.json'), after = read(item.after + '-state.json');
      assert(after.terminal.startsWith(before.terminal));
      const bytes = after.terminal.slice(before.terminal.length).trim().split('\n').filter(Boolean).map(row => JSON.parse(row).hex);
      assert.deepEqual(bytes, ['71', '1b5b42', '78', '1b5b41']);
      const events = documents(after).flatMap(document => document.events ?? [])
        .filter(event => event.time >= Date.parse(item.input[0].started) && event.time <= Date.parse(item.input.at(-1).ended));
      for (const key of ['q', 'ArrowDown', 'x', 'ArrowUp']) for (const type of ['keydown', 'keyup'])
        assert(events.some(event => event.key === key && event.type === type && event.trusted), arm + ': trusted input ' + key + ' ' + type);
      summary.preliminary[phase] = { terminalBytes: bytes, trustedKeyPairs: 4,
        native: [item.observation.trustedBefore, item.observation.axError, item.observation.trustedAfter] };
    }
    const entry = read('final-entry.json'), cleanup = read('cleanup.json');
    const refs = [...entry.cases.flatMap(item => item.snapshots), ...entry.waits];
    const all = [...refs, ...cleanup.snapshots];
    assert.equal(new Set(all.map(ref => ref.file)).size, all.length);
    const states = refs.map(ref => readSnapshot(directory, ref));
    for (const ref of cleanup.snapshots) readSnapshot(directory, ref);
    assert(states.every(state => state.host.error === null));
    const diagnostics = new Map();
    for (const state of states) for (const event of state.host.events.filter(event => event.name === 'permission-sample')) {
      if (diagnostics.has(event.seq)) assert.deepEqual(diagnostics.get(event.seq), event);
      diagnostics.set(event.seq, event);
    }
    const values = [...diagnostics.values()];
    const disagreements = values.filter(event => event.trustedBefore && event.trustedAfter && event.axError === -25211);
    assert.deepEqual(disagreements, read('entry-analysis.json').diagnostics.disagreements);
    const publication = entry.cases.at(-1);
    assert.deepEqual(entry.cases.map(item => item.kind), ['ready', 'read', 'publication']);
    assert(entry.elapsedMilliseconds < plan.armStopMilliseconds);
    if (arm === 'procedure') {
      assert(entry.ended && !entry.failure); assert.deepEqual(entry.failures, []);
      assert(publication.dwell.actualMilliseconds >= plan.deniedDwellMilliseconds);
      for (const ref of publication.snapshots.filter(ref => ref.name.startsWith('denied-')))
        assert(ref.sampleStartMilliseconds < publication.dwell.startMilliseconds + plan.deniedDwellMilliseconds);
    } else {
      assert(!entry.ended && entry.failure);
      assert.equal(entry.waits.at(-1).outcome, 'timeout');
      assert.equal(entry.waits.at(-1).reason, 'acquisition reaches publication');
      assert(!publication.dwell, 'do not invent a dwell for the partial arm');
    }
    const stop = read('vm-stop.json');
    assert(cleanup.drained && !cleanup.failure && cleanup.final.after === 1);
    assert(stop.ok && stop.stopped && stop.id === 'custom-permission-k185-' + arm);
    summary.entry = { snapshots: refs.length, cleanupSnapshots: cleanup.snapshots.length,
      diagnostics: values.length, measuredDiagnostics: values.filter(event => event.started * 1000 >= Date.parse(entry.started)).length,
      disagreements: disagreements.length, failure: entry.failure ?? null,
      dwellMilliseconds: publication.dwell?.actualMilliseconds ?? null,
      freezeCompletedBeforeDriverStart: read('measurement-before.json').time <= entry.started,
      elapsedMilliseconds: entry.elapsedMilliseconds, stopped: true };
    output.arms[arm] = summary;
  }
  output.guestDifferences = [...new Set([...guests.procedure.keys(), ...guests.history.keys()])]
    .filter(path => guests.procedure.get(path) !== guests.history.get(path)).sort();
  output.conditionalRepairedAuthorized = Object.values(output.arms).some(arm => arm.entry.disagreements > 0);
  console.log(JSON.stringify(output, null, 2));
} catch (error) {
  console.error(JSON.stringify({ code: 'EVIDENCE_MISMATCH', error: String(error), stack: error.stack }));
  process.exitCode = 1;
}
