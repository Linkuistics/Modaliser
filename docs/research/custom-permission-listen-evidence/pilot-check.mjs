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
  assert(['accessibility', 'listen'].includes(result.permission));
  const deniedAX = result.permission === 'accessibility';
  assert.deepEqual(before.host.events.find(row => row.id === result.permissionBefore.id), result.permissionBefore);
  assert.equal(result.permissionBefore.process, observation.process);
  assert(result.permissionBefore.trusted && result.permissionBefore.listening);
  assert.equal(result.permissionRestored.process, observation.process);
  assert(result.permissionRestored.trusted && result.permissionRestored.listening);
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
  assert.equal(observation.trustedBefore, !deniedAX);
  assert.equal(observation.trustedAfter, !deniedAX);
  assert.equal(observation.axError, deniedAX ? -25211 : 0);
  assert.equal(observation.valuePresent, !deniedAX);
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
    assert.equal(action.permission, result.permission);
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
  assert.equal(losses.length, deniedAX ? 1 : 0);
  const loss = losses[0];
  if (deniedAX) assert(!loss.trusted && !loss.enabled && loss.time >= result.off.actionReturned && observation.started > loss.time);
  const callback = events.find(row => row.stage === 'tap-entry' && row.keyCode === 12 && row.type === 10);
  const callbackFirst = Boolean(callback && loss && callback.seq < loss.seq);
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
  if (!deniedAX) assert.equal(input, fullInput, 'independent listen revocation delivers every key');
  return { label: result.label, process: observation.process, targetPID: observation.targetPID,
    input, callbackFirst, completeInput: input === fullInput,
    lossAfterSwitchReturnSeconds: loss ? loss.time - result.off.actionReturned : null,
    terminalFirstAfterLossSeconds: loss ? terminal[0].time / 1000 - loss.time : null,
    permission: result.permission, listening: observation.listeningAfter, trusted: observation.trustedAfter,
    tapStages: events.map(row => row.stage), sourceStillReady: after.host.ready };
}
export function counterexamples(subject) {
  const syncKeyboard = value => Object.assign(value.after.host.events.find(row => row.id === value.result.afterKeyboard.id), structuredClone(value.result.afterKeyboard));
  const mutations = [
    ['missing input', value => { value.result.input = []; }],
    ['uncompleted key', value => { delete value.result.input[1].ended; }],
    ['stale focus', value => { document(value.after).focused = false; }, /actual terminal focus/],
    ['reused after snapshot', value => { value.after = structuredClone(value.before); }],
    ['contradictory trust journal', value => { value.after.host.events.find(row => row.id === value.result.observation.id).trustedAfter = !value.result.observation.trustedAfter; }],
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
  if (checkEdge(subject).callbackFirst && !checkEdge(subject).completeInput) mutations.push(['false callback-first order', value => {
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
