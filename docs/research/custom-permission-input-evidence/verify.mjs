// Offline evidence assertions: diagnostic failure, input remedy, and explicit
// source-lifecycle boundary. A source still marked ready is k163's open defect.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { verifyLifecycle } from './lifecycle.mjs';
import { verifyEdge } from './edge.mjs';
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

export function verifyCohort(result, states, diagnostic = false) {
  const source = states.granted.before.host;
  assert(source.ready && source.watching && source.axWatching && source.bindingRunning);
  assert.equal(source.dropped, 0);
  const summary = {};
  for (const name of diagnostic ? ['granted', 'denied', 'stopped', 'restored'] : ['granted', 'denied', 'restored']) {
    const { before, after } = states[name];
    const phase = result.phases[name];
    const observation = phase.observation;
    const denied = name === 'denied' || name === 'stopped';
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
    assert.equal(observation.trustedBefore, !denied);
    assert.equal(observation.trustedAfter, !denied);
    assert.equal(observation.axError, denied ? -25211 : 0);
    assert.equal(observation.valuePresent, !denied);
    assert.equal(observation.sameSourceWindow, !denied);
    assert(after.terminal.startsWith(before.terminal));
    const additional = after.terminal.slice(before.terminal.length).trim().split('\n').filter(Boolean).map(JSON.parse);
    const keys = additional.map(row => row.text).join('');
    assert(additional.every(row => row.time > workbench(before).time));
    if (diagnostic && name === 'denied') assert.equal(keys, '', 'baseline reproduces missing input');
    else {
      assert.equal(keys, 'q\x1b[Bx\x1b[A', name + ': printable and arrow positive controls');
      const events = workbench(after).events.filter(event => event.type === 'keydown' &&
        event.time > workbench(before).time);
      assert.deepEqual(events.map(event => event.key), ['q', 'ArrowDown', 'x', 'ArrowUp']);
      assert(events.every(event => event.trusted && event.focused &&
        !event.ctrl && !event.meta && !event.alt && !event.shift));
    }
    // Match both bounded native snapshots to the exact in-app journal. Drops
    // before this phase are allowed; a gap anywhere in its sequence is not.
    for (const [position, state] of [['Before', before], ['After', after]]) {
      const sample = phase['keyboard' + position];
      assert.deepEqual(state.host.events.find(row => row.name === 'keyboard-sample' && row.id === sample.id), sample);
    }
    const low = phase.keyboardBefore.probe.lastSequence;
    const high = phase.keyboardAfter.probe.lastSequence;
    const events = phase.keyboardAfter.probe.events.filter(row => row.seq > low);
    assert(high >= low && events.length === high - low, name + ': complete native phase interval');
    assert.deepEqual(events.map(row => row.seq), Array.from({length: high - low}, (_, i) => low + i + 1));
    const tapped = diagnostic ? ['granted', 'denied'].includes(name) : name !== 'denied';
    if (tapped) {
      const expected = [12, 125, 7, 126].flatMap(keyCode => [10, 11].map(type => [keyCode, type]));
      assert.deepEqual(events.filter(row => row.stage === 'tap-entry').map(row => [row.keyCode, row.type]), expected);
      assert.deepEqual(events.filter(row => row.stage === 'dispatch-pass').map(row => [row.keyCode, row.type]), expected);
      assert(events.every(row => ['tap-entry', 'dispatch-pass'].includes(row.stage) && row.tag === 0));
    } else assert.deepEqual(events, [], name + ': disabled/stopped tap has no input callbacks');
    summary[name] = { process: observation.process, targetPID: observation.targetPID,
      trusted: observation.trustedAfter, axError: observation.axError, ready: after.host.ready,
      input: keys, sampleTime: observation.ended, sourceGeneration: after.host.generation,
      tapCallbacks: events.filter(row => row.stage === 'tap-entry').length };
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
  if (!diagnostic) {
    const loss = result.phases.denied.keyboardBefore.probe.events.findLast(row => row.stage === 'permission-suspended');
    const clean = result.phases.denied.keyboardBefore.probe.events.findLast(row => row.stage === 'permission-cleaned');
    const resume = result.phases.restored.keyboardBefore.probe.events.findLast(row => row.stage === 'permission-resumed');
    assert(loss && !loss.trusted && !loss.enabled && loss.time >= result.off.actionReturned);
    assert(clean && clean.seq > loss.seq && clean.time <= result.phases.denied.observation.started);
    assert(resume && resume.seq > clean.seq && resume.time >= result.on.actionReturned);
    assert(resume.time <= result.phases.restored.observation.started);
  }
  return summary;
}

export function verify(label = 'final') {
  const result = read(label + '-cohort.json');
  const states = Object.fromEntries(Object.entries(result.phases).map(([name, phase]) => [
    name, { before: read(phase.before + '-state.json'), after: read(phase.after + '-state.json') },
  ]));
  const diagnostic = label === 'diagnostic';
  const summary = verifyCohort(result, states, diagnostic);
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
    ['lost native interval', changed => { changed.result.phases.granted.keyboardAfter.probe.events.pop(); }],
    ['false input success', changed => { changed.states.denied.after.terminal = changed.states.denied.before.terminal; }],
  ];
  if (diagnostic) mutations.pop();
  for (const [name, mutate] of mutations) {
    const changed = structuredClone({ result, states });
    mutate(changed);
    assert.throws(() => verifyCohort(changed.result, changed.states, diagnostic), undefined, name);
  }
  if (diagnostic || label.startsWith('pilot-')) {
    const output = { label, summary, rejectedMutations: mutations.map(([name]) => name) };
    writeFileSync(new URL(label + '-verification.json', root), JSON.stringify(output, null, 2) + '\n');
    console.log(JSON.stringify(output, null, 2));
    return output;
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
  const binary = read('candidate-binary-identity.json'), build = read('candidate-build.json');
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
    lifecycle: verifyLifecycle(label),
    transitions: ['pilot', 'proxy', label].map(verifyEdge),
    qualification: 'settled suspension only; first-key transition remains k165; source authority and held native work remain k163' };
  assert.equal(output.transitions[0].passed, false, 'retain the original immediate-transition counterexample');
  assert.equal(output.transitions[1].passed, false, 'retain the failed callback-proxy control');
  assert.equal(output.lifecycle.pid, summary.granted.process);
  assert(Date.parse(after.time) > Date.parse(read(label + '-retry.json').ended));
  writeFileSync(new URL('verification.json', root), JSON.stringify(output, null, 2) + '\n');
  console.log(JSON.stringify(output, null, 2));
  return output;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) verify(process.argv[2] ?? 'final');
