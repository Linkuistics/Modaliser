// Bounded offline evidence. Early suspension is not callback-first proof.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('.', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, root)));
const text = name => readFileSync(new URL(name, root), 'utf8');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const fullInput = 'q\x1b[Bx\x1b[A';
function document(state) {
  const found = state.runtime.results.flatMap(row => row.entries.map(entry => entry.result.result?.value))
    .filter(value => value?.url?.endsWith('/workbench.html'));
  assert.equal(found.length, 1);
  return found[0];
}
export function loadEdge(label) {
  return { result: read(label + '-edge.json'), before: read(label + '-edge-before-state.json'), after: read(label + '-edge-after-state.json') };
}
export function checkEdge({ result, before, after }) {
  const initial = document(before), final = document(after), observation = result.observation;
  assert.notEqual(before.publication, after.publication);
  assert.equal(before.sample, result.label + '-edge-before');
  assert.equal(after.sample, result.label + '-edge-after');
  assert.equal(before.runtime.sample, before.publication);
  assert.equal(after.runtime.sample, after.publication);
  assert(final.time > initial.time);
  for (const state of [before, after]) {
    const doc = document(state);
    assert(doc.focused && doc.active.tag === 'TEXTAREA' && doc.active.classes.includes('xterm-helper-textarea'), 'actual terminal focus');
    assert(state.tabs.focused && state.host.ready && state.host.error === null && state.host.dropped === 0);
    assert.equal(state.host.events.find(row => row.name === 'boot').pid, observation.process);
    assert.equal(state.host.retained, 0);
  }
  assert.equal(after.host.boundPeer, before.host.boundPeer);
  assert.equal(after.host.generation, before.host.generation);
  assert.deepEqual(after.tabs.groups, before.tabs.groups);
  for (const [sample, state] of [[result.beforeKeyboard, before], [result.afterKeyboard, after]]) {
    assert.deepEqual(state.host.events.find(row => row.name === 'keyboard-sample' && row.id === sample.id), sample);
  }
  assert.deepEqual(after.host.events.find(row => row.name === 'permission-sample' && row.id === observation.id), observation);
  assert.equal(observation.trustedBefore, false);
  assert.equal(observation.trustedAfter, false);
  assert.equal(observation.axError, -25211);
  assert.equal(observation.valuePresent, false);
  assert.equal(observation.frontPID, observation.targetPID);
  assert.equal(observation.targetPID, result.off.pidBefore);
  assert.deepEqual(result.input.map(row => row.key), ['q', 'down', 'x', 'up']);
  let previous = Date.parse(before.capturedAt);
  for (const action of result.input) {
    assert(Date.parse(action.started) >= previous);
    assert(Date.parse(action.ended) > Date.parse(action.started));
    assert(action.down.ok && action.up.ok && action.down.key === action.key && action.up.key === action.key);
    previous = Date.parse(action.ended);
  }
  assert(Date.parse(after.captureStarted) >= previous);
  for (const [mode, action] of [['off', result.off], ['on', result.on]]) {
    assert.equal(action.mode, mode);
    assert.equal(action.before, mode === 'off' ? 1 : 0);
    assert.equal(action.after, mode === 'off' ? 0 : 1);
    assert.equal(action.action, 0);
    assert(action.helperTrusted);
    assert.equal(action.frontBefore, 'com.microsoft.VSCode');
    assert.equal(action.frontAfter, action.frontBefore);
    assert.equal(action.pidBefore, observation.targetPID);
    assert.equal(action.pidAfter, action.pidBefore);
    assert(action.started <= action.actionReturned && action.actionReturned <= action.ended);
    assert(action.observations.length > 0 && action.observations.length <= 100);
    assert.equal(action.observations.at(-1).value, action.after);
    assert(action.observations.every(row => row.time >= action.actionReturned && row.time <= action.ended));
  }
  assert(result.off.started > initial.time / 1000);
  assert(observation.started >= result.off.ended && observation.ended >= observation.started);
  assert(final.time / 1000 >= observation.ended && result.on.started > final.time / 1000);
  const low = result.beforeKeyboard.probe.lastSequence, high = result.afterKeyboard.probe.lastSequence;
  const events = result.afterKeyboard.probe.events.filter(row => row.seq > low);
  assert.deepEqual(events.map(row => row.seq), Array.from({ length: high - low }, (_, i) => low + i + 1), 'complete native sequence');
  let nativeTime = result.beforeKeyboard.time;
  for (const event of events) {
    assert(Number.isFinite(event.time) && event.time >= nativeTime && event.time <= result.afterKeyboard.time, 'native timestamps within ordered sample interval');
    if ([10, 11].includes(event.type)) assert(Number.isSafeInteger(event.eventTime) && event.eventTime > 0, 'native key timestamp identity');
    nativeTime = event.time;
  }
  const losses = events.filter(row => row.stage === 'permission-suspended');
  assert.equal(losses.length, 1);
  const loss = losses[0];
  assert(!loss.trusted && !loss.enabled && loss.time >= result.off.actionReturned && observation.started > loss.time);
  const callback = events.find(row => row.stage === 'tap-entry' && row.keyCode === 12 && row.type === 10);
  const callbackFirst = Boolean(callback && callback.seq < loss.seq);
  if (callbackFirst) {
    assert(callback.time >= result.off.ended && callback.tag === 0);
    const passed = events.find(row => row.stage === 'permission-pass' && row.eventTime === callback.eventTime && row.type === 10);
    assert(passed && passed.seq > loss.seq && passed.keyCode === 12 && passed.tag === 0);
    assert(!events.some(row => row.eventTime === callback.eventTime && row.stage.startsWith('dispatch-')));
  }
  assert(after.terminal.startsWith(before.terminal));
  const terminal = after.terminal.slice(before.terminal.length).trim().split('\n').filter(Boolean).map(JSON.parse);
  assert(terminal.every(row => row.time > result.off.ended * 1000 && row.time <= final.time), 'target input after actual denial');
  const input = terminal.map(row => row.text).join('');
  assert([fullInput, '\x1b[Bx\x1b[A'].includes(input), 'exact input or specific first-q counterexample');
  const keys = input === fullInput ? ['q', 'ArrowDown', 'x', 'ArrowUp'] : ['ArrowDown', 'x', 'ArrowUp'];
  const delivered = final.events.filter(row => ['keydown', 'keyup'].includes(row.type) && row.time > initial.time);
  assert.deepEqual(delivered.map(row => [row.key, row.type]), keys.flatMap(key => ['keydown', 'keyup'].map(type => [key, type])));
  assert(delivered.every(row => row.trusted && row.focused && row.time <= final.time &&
    row.time > result.off.ended * 1000 && !row.ctrl && !row.meta && !row.alt && !row.shift && row.target.classes.includes('xterm-helper-textarea')));
  if (input !== fullInput) assert(callbackFirst, 'first-key loss requires the exact denial-observing callback');
  return { label: result.label, process: observation.process, targetPID: observation.targetPID,
    input, callbackFirst, completeInput: input === fullInput,
    lossAfterSwitchReturnSeconds: loss.time - result.off.actionReturned,
    terminalFirstAfterLossSeconds: terminal[0].time / 1000 - loss.time,
    tapStages: events.map(row => row.stage), sourceStillReady: after.host.ready };
}
function counterexamples(subject) {
  const syncKeyboard = value => Object.assign(value.after.host.events.find(row => row.id === value.result.afterKeyboard.id), structuredClone(value.result.afterKeyboard));
  const mutations = [
    ['missing input', value => { value.result.input = []; }],
    ['uncompleted key', value => { delete value.result.input[1].ended; }],
    ['stale focus', value => { document(value.after).focused = false; }, /actual terminal focus/],
    ['reused after snapshot', value => { value.after = structuredClone(value.before); }],
    ['contradictory trust journal', value => { value.after.host.events.find(row => row.id === value.result.observation.id).trustedAfter = true; }],
    ['lost native interval', value => { value.result.afterKeyboard.probe.events.pop(); syncKeyboard(value); }, /complete native sequence/],
    ['missing terminal input', value => { value.after.terminal = value.before.terminal; }],
    ['synthetic target input', value => { document(value.after).events.find(row => row.type === 'keydown' && row.time > document(value.before).time).trusted = false; }],
    ['target input before denial', value => {
      for (const row of document(value.after).events.filter(row => row.time > document(value.before).time)) row.time = document(value.before).time + 1;
      const rows = value.after.terminal.slice(value.before.terminal.length).trim().split('\n').map(JSON.parse);
      for (const row of rows) row.time = document(value.before).time + 1;
      value.after.terminal = value.before.terminal + rows.map(JSON.stringify).join('\n') + '\n';
    }, /target input after actual denial/],
  ];
  if (checkEdge(subject).callbackFirst) mutations.push(['false callback-first order', value => {
    const events = value.result.afterKeyboard.probe.events;
    const loss = events.findLast(row => row.stage === 'permission-suspended');
    const callback = events.find(row => row.seq > value.result.beforeKeyboard.probe.lastSequence && row.stage === 'tap-entry' && row.keyCode === 12 && row.type === 10);
    [loss.seq, callback.seq] = [callback.seq, loss.seq];
    events.sort((a, b) => a.seq - b.seq);
    loss.time = callback.time - 0.000001;
    syncKeyboard(value);
  }, /first-key loss requires/], ['missing native key identity', value => {
    for (const row of value.result.afterKeyboard.probe.events.filter(row => row.seq > value.result.beforeKeyboard.probe.lastSequence)) delete row.eventTime;
    syncKeyboard(value);
  }, /native key timestamp identity/], ['callback after completed capture', value => {
    for (const row of value.result.afterKeyboard.probe.events.filter(row => row.seq > value.result.beforeKeyboard.probe.lastSequence && row.keyCode === 12)) row.time = value.result.on.ended + 10;
    syncKeyboard(value);
  }, /native timestamps within ordered sample interval/], ['loss after terminal input', value => {
    value.result.afterKeyboard.probe.events.findLast(row => row.stage === 'permission-suspended').time = value.result.observation.started - 0.001;
    syncKeyboard(value);
  }, /native timestamps within ordered sample interval/]);
  for (const [name, mutate, expected] of mutations) {
    const copy = structuredClone(subject);
    mutate(copy);
    assert.throws(() => checkEdge(copy), expected, name);
  }
  return mutations.map(([name]) => name);
}
function identity(variant, summary, evidence) {
  const inventory = text(variant + '-before-identity.txt');
  assert.equal(inventory, text(variant + '-after-identity.txt'));
  const rows = inventory.trim().split('\n');
  assert.equal(rows.filter(row => row.includes('/.config/modaliser/sys/')).length, 93);
  const guest = Object.fromEntries(rows.map(row => { const [digest, path] = row.split('  '); return [path, digest]; }));
  const fixtures = {
    '/tmp/k141-runtime.mjs': 'fixture/runtime.mjs',
    '/tmp/k141-terminal.mjs': 'fixture/terminal.mjs',
    '/tmp/k148-request.mjs': 'fixture/request.mjs',
    '/tmp/k148-dispose-trigger.mjs': 'fixture/dispose-trigger.mjs',
    '/tmp/k154-matrix-trigger.mjs': 'fixture/matrix-trigger.mjs',
    '/tmp/k141-profile/User/settings.json': 'fixture/settings.json',
    '/tmp/k141-profile/User/keybindings.json': 'fixture/keybindings.json',
    '/tmp/k141-extensions/fixture.k41-observer/package.json': 'fixture/package.json',
    '/tmp/k141-extensions/fixture.k41-observer/observer.cjs': 'fixture/observer.cjs',
    '/tmp/k141-one/focus.svg': 'fixture/focus.svg',
    '/Users/admin/.config/modaliser/config.scm': 'config.scm',
  };
  for (const [remote, digest] of Object.entries(guest)) {
    if (remote.startsWith('/Users/admin/.config/modaliser/sys/')) fixtures[remote] = remote.replace('/Users/admin/.config/modaliser/', 'runtime-sys/');
  }
  for (const [remote, local] of Object.entries(fixtures)) assert.equal(guest[remote], hash(readFileSync(new URL(local, root))), 'guest fixture matches retained source: ' + remote);
  const inherited = text('../custom-permission-input-evidence/final-before-identity.txt').trim().split('\n');
  const stableInherited = rows.filter(row => row.includes('  /tmp/k141-extensions/antony.modaliser-companion-dev/') || row.endsWith('  /tmp/k160-permission-stimulus'));
  assert.equal(stableInherited.length, 43);
  assert(stableInherited.every(row => inherited.includes(row)), 'same companion build and permission helper as predecessor');
  const binary = read(variant + '-binary-identity.json');
  assert.equal(binary.compiled.sha256, read(variant + '-build.json').binarySHA256);
  assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
  assert(rows.includes(binary.deployed.sha256 + '  /Applications/Modaliser.app/Contents/MacOS/Modaliser'));
  const actions = text('actions.jsonl').trim().split('\n').map(JSON.parse);
  const downloads = phase => actions.filter(row => row.status === 0 && row.args[0] === 'file' && row.args[1] === 'download' && row.args[3].endsWith('/' + variant + '-' + phase + '-identity.txt'));
  assert.equal(downloads('before').length, 1);
  assert.equal(downloads('after').length, 1);
  const beforeDownload = downloads('before')[0], afterDownload = downloads('after')[0];
  assert(Date.parse(beforeDownload.ended) < Date.parse(evidence.before.captureStarted), 'guest inventory frozen before measurement');
  const afterStem = afterDownload.args[2].replace(/\.txt$/, '.next');
  const afterCollection = actions.filter(row => row.args[0] === 'file' && row.args[1] === 'exec' && row.args[2].includes(afterStem));
  assert.equal(afterCollection.length, 1);
  assert(Date.parse(afterCollection[0].started) > Date.parse(evidence.after.capturedAt), 'guest inventory rechecked after measurement');
  for (const pid of [summary.process, summary.targetPID]) {
    const selected = phase => text('processes-' + variant + '-' + phase + '.txt').split('\n').filter(row => row.trim().startsWith(pid + ' '));
    assert.equal(selected('before').length, 1);
    assert.deepEqual(selected('after'), selected('before'), 'same PID, command and process start time');
  }
  return rows.length;
}
export function verify() {
  const start = read('measurement-before.json'), end = read('measurement-after.json');
  assert.deepEqual(start.inputs, end.inputs);
  for (const [path, expected] of Object.entries(start.inputs)) assert.equal(hash(readFileSync(new URL(path, root))), expected, path);
  const declared = read('subject.json').finalArms;
  const attempts = declared.filter(label => existsSync(new URL(label + '-attempt.json', root))).map(label => read(label + '-attempt.json'));
  assert(attempts.some(row => row.label === 'passive-final') && attempts.some(row => row.label === 'annotated-final-a'));
  assert(attempts.every(row => ['complete', 'failed'].includes(row.status)));
  const exclusions = attempts.filter(row => row.status === 'failed');
  assert(exclusions.every(row => row.error && row.ended));
  const labels = attempts.filter(row => row.status === 'complete').map(row => row.label);
  assert(labels.includes('passive-final'));
  const summaries = labels.map(label => {
    const evidence = loadEdge(label);
    assert(Date.parse(start.time) < Date.parse(evidence.before.captureStarted));
    assert(Date.parse(end.time) > Date.parse(evidence.after.capturedAt));
    const summary = checkEdge(evidence);
    const variant = label.startsWith('passive') ? 'passive' : 'annotated';
    return { ...summary, guestInputs: identity(variant, summary, evidence), rejectedMutations: counterexamples(evidence) };
  });
  assert(summaries.some(row => row.label.startsWith('annotated') && row.callbackFirst && !row.completeInput), 'retain a frozen callback-first counterexample');
  const output = { task: 'custom-native-permission-tap-boundary-k166', verifiedAt: new Date().toISOString(),
    hostInputs: Object.keys(start.inputs).length, summaries, exclusions,
    qualification: 'Annotated active placement does not close the first-key gap. Passive schedules do not qualify modal suppression. k167/k168 remain open.' };
  writeFileSync(new URL('verification.json', root), JSON.stringify(output, null, 2) + '\n');
  console.log(JSON.stringify(output, null, 2));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'pilot') {
    for (const label of ['annotated-first', 'passive-bound']) {
      const evidence = loadEdge(label);
      console.log(JSON.stringify({ ...checkEdge(evidence), rejectedMutations: counterexamples(evidence) }));
    }
  } else verify();
}
