// Offline evidence assertions. A passing baseline verifier does not mean that
// denied input or the inherited source lifecycle satisfies the product contract.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('.', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, root)));
const text = name => readFileSync(new URL(name, root), 'utf8');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const documents = state => state.runtime.results.flatMap(row =>
  row.entries.map(entry => entry.result.result?.value)).filter(value => value?.document);
const workbench = state => {
  const found = documents(state).filter(doc => doc.url.endsWith('/workbench.html'));
  assert.equal(found.length, 1);
  return found[0];
};

export function verifyCohort(result, states) {
  const source = states.granted.before.host;
  assert(source.ready && source.watching && source.axWatching && source.bindingRunning);
  assert.equal(source.dropped, 0);
  const summary = {};
  for (const name of ['granted', 'denied', 'restored']) {
    const { before, after } = states[name];
    const phase = result.phases[name];
    const observation = phase.observation;
    assert.equal(before.sample, phase.before);
    assert.equal(after.sample, phase.after);
    assert.notEqual(before.publication, after.publication);
    assert.equal(before.runtime.sample, before.publication);
    assert.equal(after.runtime.sample, after.publication);
    assert.deepEqual(phase.input.map(action => action.key), ['q', 'down', 'x', 'up']);
    // Driver receipts use the host clock. AX/CDP observations use the guest
    // clock; compare each within its own domain, without assuming clock sync.
    let preceding = Date.parse(before.capturedAt);
    for (const action of phase.input) {
      assert(Date.parse(action.started) >= preceding, name + ': input follows before snapshot');
      assert(Date.parse(action.ended) > Date.parse(action.started), name + ': input completed');
      for (const receipt of [action.down, action.up]) {
        assert(receipt.ok && receipt.key === action.key, name + ': physical input accepted');
      }
      preceding = Date.parse(action.ended);
    }
    assert(Date.parse(after.captureStarted) >= preceding, name + ': after capture follows input');
    assert(phase.afterObservation.started > observation.ended, name + ': fresh after probe');
    assert(workbench(before).time >= observation.ended * 1000);
    assert(workbench(after).time >= phase.afterObservation.ended * 1000);
    assert(workbench(after).time > workbench(before).time);
    for (const state of [before, after]) {
      const doc = workbench(state);
      assert(doc.focused && doc.active.tag === 'TEXTAREA' &&
        doc.active.classes.includes('xterm-helper-textarea'), name + ': terminal remains focused');
      assert(state.tabs.focused, name + ': peer window remains focused');
      assert(state.host.ready && state.host.watching && state.host.axWatching && state.host.bindingRunning);
      assert.equal(state.host.generation, source.generation);
      assert.equal(state.host.boundPeer, source.boundPeer);
      assert.equal(state.host.dropped, 0);
      assert.equal(state.host.error, null);
      assert.equal(state.host.retained, 0);
      const fresh = state.host.events.filter(row => row.seq > source.lastSequence);
      assert(!fresh.some(row => ['app-departure', 'source-invalidated', 'watch-stopped',
        'binding-ready', 'binding-worker-return', 'admitted', 'native-enter'].includes(row.name)));
      assert.deepEqual(state.tabs.groups, states.granted.before.tabs.groups);
    }
    assert.deepEqual(before.host.events.find(row => row.name === 'permission-sample' &&
      row.id === observation.id), observation, name + ': exact before journal observation');
    const afterObservation = phase.afterObservation;
    assert.notEqual(afterObservation.id, observation.id);
    assert.deepEqual(after.host.events.find(row => row.name === 'permission-sample' &&
      row.id === afterObservation.id), afterObservation, name + ': exact after journal observation');
    for (const field of ['process', 'targetPID', 'frontPID', 'ready', 'trustedBefore',
      'trustedAfter', 'axError', 'valuePresent', 'sameSourceWindow']) {
      assert.equal(afterObservation[field], observation[field], name + ': same permission state after input');
    }
    assert.equal(observation.process, result.phases.granted.observation.process);
    assert.equal(observation.targetPID, result.off.pidBefore);
    assert.equal(observation.frontPID, observation.targetPID);
    assert(observation.ready && observation.ended >= observation.started);
    assert.equal(observation.trustedBefore, name !== 'denied');
    assert.equal(observation.trustedAfter, name !== 'denied');
    assert.equal(observation.axError, name === 'denied' ? -25211 : 0);
    assert.equal(observation.valuePresent, name !== 'denied');
    assert.equal(observation.sameSourceWindow, name !== 'denied');
    assert(after.terminal.startsWith(before.terminal));
    const additional = after.terminal.slice(before.terminal.length).trim().split('\n').filter(Boolean).map(JSON.parse);
    const keys = additional.map(row => row.text).join('');
    assert(additional.every(row => row.time > workbench(before).time));
    if (name === 'denied') assert.equal(keys, '', 'baseline reproduces missing input');
    else {
      assert.equal(keys, 'q\x1b[Bx\x1b[A', name + ': printable and arrow positive controls');
      const events = workbench(after).events.filter(event => event.type === 'keydown' &&
        event.time > workbench(before).time);
      assert.deepEqual(events.map(event => event.key), ['q', 'ArrowDown', 'x', 'ArrowUp']);
      assert(events.every(event => event.trusted && event.focused &&
        !event.ctrl && !event.meta && !event.alt && !event.shift));
    }
    summary[name] = { process: observation.process, targetPID: observation.targetPID,
      trusted: observation.trustedAfter, axError: observation.axError, ready: after.host.ready,
      input: keys, sampleTime: observation.ended, sourceGeneration: after.host.generation };
  }
  for (const [mode, action] of [['off', result.off], ['on', result.on]]) {
    assert.equal(action.mode, mode);
    assert.equal(action.before, mode === 'off' ? 1 : 0);
    assert.equal(action.after, mode === 'off' ? 0 : 1);
    assert.equal(action.action, 0);
    assert(action.helperTrusted);
    assert.equal(action.frontBefore, 'com.microsoft.VSCode');
    assert.equal(action.frontAfter, action.frontBefore);
    assert.equal(action.pidBefore, action.pidAfter);
    assert.equal(action.pidBefore, result.off.pidBefore);
    assert(action.started <= action.actionReturned && action.actionReturned <= action.ended);
    assert(action.observations.length > 0 && action.observations.length <= 100);
    assert.equal(action.observations.at(-1).value, action.after);
    assert(action.observations.every(row => row.time >= action.actionReturned && row.time <= action.ended));
  }
  const grantedEnd = workbench(states.granted.after).time / 1000;
  const deniedEnd = workbench(states.denied.after).time / 1000;
  assert(result.off.started > grantedEnd);
  assert(result.phases.denied.observation.started > result.off.ended);
  assert(result.on.started > deniedEnd);
  assert(result.phases.restored.observation.started > result.on.ended);
  return summary;
}

export function verify(label = 'final') {
  const result = read(label + '-cohort.json');
  const states = Object.fromEntries(Object.entries(result.phases).map(([name, phase]) => [
    name, { before: read(phase.before + '-state.json'), after: read(phase.after + '-state.json') },
  ]));
  const summary = verifyCohort(result, states);
  const mutations = [
    ['missing input', changed => { changed.result.phases.denied.input = []; }],
    ['uncompleted key', changed => { delete changed.result.phases.denied.input[1].ended; }],
    ['stale focus', changed => {
      changed.states.denied.before.runtime = structuredClone(changed.states.granted.before.runtime);
      changed.states.denied.after.runtime = structuredClone(changed.states.granted.before.runtime);
    }],
    ['reused after snapshot', changed => { changed.states.denied.after = structuredClone(changed.states.denied.before); }],
    ['contradictory trust journal', changed => {
      const observation = changed.result.phases.denied.observation;
      Object.assign(changed.states.denied.before.host.events.find(row => row.id === observation.id),
        { trustedBefore: true, trustedAfter: true, axError: 0 });
    }],
  ];
  for (const [name, mutate] of mutations) {
    const changed = structuredClone({ result, states });
    mutate(changed);
    assert.throws(() => verifyCohort(changed.result, changed.states), undefined, name);
  }
  const before = read('measurement-before.json'), after = read('measurement-after.json');
  assert.deepEqual(before.inputs, after.inputs);
  assert(Date.parse(before.time) < Date.parse(result.started));
  assert(Date.parse(after.time) > Date.parse(result.ended));
  for (const [path, expected] of Object.entries(before.inputs)) assert.equal(hash(readFileSync(new URL(path, root))), expected, path);
  assert.equal(text('final-before-identity.txt'), text('final-after-identity.txt'));
  const inventory = text('final-before-identity.txt').trim().split('\n');
  assert.equal(inventory.filter(row => row.includes('/.config/modaliser/sys/')).length, 93);
  assert(inventory.some(row => row.endsWith('  /tmp/k160-permission-stimulus')));
  const binary = read('diagnostic-binary-identity.json'), build = read('diagnostic-build.json');
  assert.equal(binary.compiled.sha256, build.binarySHA256);
  assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
  assert(inventory.includes(binary.deployed.sha256 + '  /Applications/Modaliser.app/Contents/MacOS/Modaliser'));
  for (const pid of [summary.granted.process, summary.granted.targetPID]) {
    const rows = phase => text('processes-' + phase + '.txt').split('\n')
      .filter(row => row.trim().startsWith(pid + ' '));
    assert.equal(rows('before').length, 1);
    assert.deepEqual(rows('after'), rows('before'), 'same process identity and start time');
  }
  const output = { label, verifiedAt: new Date().toISOString(), summary, guestInputs: inventory.length,
    hostInputs: Object.keys(before.inputs).length, rejectedMutations: mutations.map(([name]) => name),
    qualification: 'stimulus and failing baseline only' };
  writeFileSync(new URL('verification.json', root), JSON.stringify(output, null, 2) + '\n');
  console.log(JSON.stringify(output, null, 2));
  return output;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) verify(process.argv[2] ?? 'final');
