// Bounded offline evidence. Early suspension is not callback-first proof.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../custom-permission-acceptance-evidence/', import.meta.url);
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
  assert.deepEqual(result.restoration.events.find(row => row.id === result.permissionRestored.id), result.permissionRestored, 'journal-bound restoration');
  assert.equal(result.restoration.events.find(row => row.name === 'boot').pid, observation.process);
  assert.equal(result.restoration.error, null);
  assert.equal(result.restoration.dropped, 0);
  assert(result.permissionRestored.time > result.on.ended, 'fresh restoration after permission return');
  assert.notEqual(result.permissionRestored.id, result.permissionBefore.id);
  assert.equal(result.consent.label, result.label);
  assert.equal(result.consent.measured, result.permission);
  assert.equal(result.consent.callingApp.process, observation.process);
  assert(result.consent.callingApp.trusted && result.consent.callingApp.listening);
  assert.deepEqual(before.host.events.find(row => row.id === result.consent.callingApp.id), result.consent.callingApp);
  assert(Date.parse(result.consent.ended) < Date.parse(before.captureStarted));
  const services = ['kTCCServiceAccessibility', 'kTCCServiceListenEvent'];
  for (const value of [result.consent.tcc, result.consentAfter]) {
    assert(/^\/tmp\/k167-consent-[a-f0-9-]+$/.test(value.publication), 'nonce consent publication');
    assert(value.command.includes('sqlite3 -readonly -json') && value.command.includes(value.publication));
    assert(Date.parse(value.ended) >= Date.parse(value.started));
    assert.deepEqual(value.rows.map(row => row.service), services.slice(0, value.rows.length));
    assert([1, 2].includes(value.rows.length));
    assert(value.rows.every(row => row.client === 'dev.antony.Modaliser' && [0, 2].includes(row.auth_value)));
  }
  assert.notEqual(result.consent.tcc.publication, result.consentAfter.publication);
  const consentBefore = services.map(service => result.consent.tcc.rows.find(row => row.service === service)?.auth_value ?? null);
  const consentAfter = services.map(service => result.consentAfter.rows.find(row => row.service === service)?.auth_value ?? null);
  assert.equal(consentBefore[0], 2);
  assert.equal(consentAfter[0], deniedAX ? 0 : 2);
  assert.equal(consentAfter[1], deniedAX ? consentBefore[1] : 0, 'other consent remains unchanged');
  assert(Date.parse(result.consent.tcc.ended) < Date.parse(before.captureStarted));
  assert(Date.parse(result.consentAfter.started) > Date.parse(after.capturedAt));
  assert(Date.parse(result.consentAfter.ended) <= Date.parse(result.onHost.started));
  assert(Date.parse(result.onHost.ended) > Date.parse(result.onHost.started));
  assert(Date.parse(result.offHost.started) >= Date.parse(before.capturedAt));
  assert(Date.parse(result.offHost.ended) > Date.parse(result.offHost.started));
  assert(Date.parse(result.input[0]?.started) >= Date.parse(result.offHost.ended));
  assert.equal(result.consent.accessibility.after, 1);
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
  assert.deepEqual(final.active, initial.active, 'same focused terminal element');
  assert(Number.isSafeInteger(initial.active.elementId) && initial.active.elementId > 0, 'element identity token');
  assert.deepEqual(after.parts.result.terminals, before.parts.result.terminals, 'same terminal identity');
  assert(before.parts.result.terminals.some(row => row.active));
  assert.equal(after.parts.result.peer, before.parts.result.peer);
  assert.equal(after.parts.result.workspace, before.parts.result.workspace);
  for (const [sample, state] of [[result.beforeKeyboard, before], [result.afterKeyboard, after]]) {
    assert.deepEqual(state.host.events.find(row => row.name === 'keyboard-sample' && row.id === sample.id), sample);
  }
  assert.deepEqual(after.host.events.find(row => row.name === 'permission-sample' && row.id === observation.id), observation);
  assert.equal(observation.trustedBefore, !deniedAX);
  assert.equal(observation.trustedAfter, !deniedAX);
  assert.equal(observation.axError, deniedAX ? -25211 : 0);
  assert.equal(observation.valuePresent, !deniedAX);
  assert.equal(typeof observation.listeningBefore, 'boolean', 'calling-app listen observation');
  assert.equal(typeof observation.listeningAfter, 'boolean', 'calling-app listen observation');
  assert.equal(observation.listeningBefore, observation.listeningAfter);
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
  // The first q can observe denial on either down or up. Identify the actual
  // callback enclosing suspension; do not assume its key-down observed denial.
  const callback = loss && events.findLast(row => row.stage === 'tap-entry' &&
    row.keyCode === 12 && [10, 11].includes(row.type) && row.seq < loss.seq);
  const callbackFirst = Boolean(callback && loss && callback.seq < loss.seq);
  if (callbackFirst) {
    assert(callback.time >= result.off.ended && callback.tag === 0);
    const passed = events.find(row => row.stage === 'permission-pass' && row.eventTime === callback.eventTime && row.type === callback.type);
    assert(passed && passed.seq > loss.seq && passed.keyCode === 12 && passed.tag === 0, 'matching denial callback return');
    assert(!events.some(row => row.eventTime === callback.eventTime && row.stage.startsWith('dispatch-')));
    const earlier = events.filter(row => [10, 11].includes(row.type) && row.seq < callback.seq);
    assert.deepEqual(earlier.map(row => [row.stage, row.keyCode, row.type]), callback.type === 11
      ? [['tap-entry', 12, 10], ['dispatch-pass', 12, 10]] : [], 'ordinary down before release-observed denial');
    if (earlier.length) {
      assert.equal(earlier[0].eventTime, earlier[1].eventTime);
      assert.notEqual(earlier[0].eventTime, callback.eventTime);
      assert(earlier.every(row => row.tag === 0 && row.time >= result.off.ended));
    }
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
  for (const event of delivered) {
    assert.deepEqual(event.active, initial.active, 'same active element during every key');
    assert.deepEqual(event.target, initial.active, 'same target element during every key');
  }
  if (input !== fullInput) assert(callbackFirst, 'first-key loss requires the exact denial-observing callback');
  if (!deniedAX) assert.equal(input, fullInput, 'independent listen revocation delivers every key');
  return { label: result.label, process: observation.process, targetPID: observation.targetPID,
    input, callbackFirst, denialCallbackType: callbackFirst ? callback.type : null,
    completeInput: input === fullInput,
    lossAfterSwitchReturnSeconds: loss ? loss.time - result.off.actionReturned : null,
    terminalFirstAfterLossSeconds: loss ? terminal[0].time / 1000 - loss.time : null,
    permission: result.permission, listening: observation.listeningAfter, trusted: observation.trustedAfter,
    independentListenConsent: consentBefore[1] / 2,
    independentListenState: consentBefore[1] === null ? 'absent' : consentBefore[1] === 2 ? 'granted' : 'denied',
    tapStages: events.map(row => row.stage), sourceStillReady: after.host.ready };
}
export function counterexamples(subject) {
  const syncKeyboard = value => Object.assign(value.after.host.events.find(row => row.id === value.result.afterKeyboard.id), structuredClone(value.result.afterKeyboard));
  const mutations = [
    ['missing listen observations', value => {
      for (const row of [value.result.observation, value.after.host.events.find(row => row.id === value.result.observation.id)]) {
        delete row.listeningBefore; delete row.listeningAfter;
      }
    }, /calling-app listen observation/],
    ['stale restoration', value => { value.result.permissionRestored = value.result.permissionBefore; }],
    ['missing consent linkage', value => { delete value.result.consent; }],
    ['other permission changed', value => {
      if (value.result.consentAfter.rows.length === 1) value.result.consentAfter.rows.push({service:'kTCCServiceListenEvent',client:'dev.antony.Modaliser',auth_value:2});
      else value.result.consentAfter.rows[1].auth_value = 2 - value.result.consent.tcc.rows[1].auth_value;
    }, /other consent remains unchanged/],
    ['reused consent publication', value => { value.result.consentAfter.publication = value.result.consent.tcc.publication; }],
    ['different terminal identity', value => { value.after.parts.result.terminals[0].token = 999; }, /same terminal identity/],
    ['different same-class target', value => { document(value.after).events.findLast(row => row.type === 'keyup').target.elementId = 999; }, /same target element/],
    ['different active element', value => { document(value.after).events.findLast(row => row.type === 'keyup').active.elementId = 999; }, /same active element/],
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
    const callback = events.findLast(row => row.seq > value.result.beforeKeyboard.probe.lastSequence &&
      row.seq < loss.seq && row.stage === 'tap-entry' && row.keyCode === 12 && [10, 11].includes(row.type));
    [loss.seq, callback.seq] = [callback.seq, loss.seq];
    events.sort((a, b) => a.seq - b.seq);
    loss.time = callback.time - 0.000001;
    syncKeyboard(value);
  }], ['wrong denial callback phase', value => {
    const events = value.result.afterKeyboard.probe.events;
    const loss = events.findLast(row => row.stage === 'permission-suspended');
    const callback = events.findLast(row => row.seq < loss.seq && row.stage === 'tap-entry' && row.keyCode === 12 && [10, 11].includes(row.type));
    events.find(row => row.stage === 'permission-pass' && row.eventTime === callback.eventTime).type = callback.type === 10 ? 11 : 10;
    syncKeyboard(value);
  }, /matching denial callback return/], ['missing native key identity', value => {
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

// A guest wall-clock offset must not change a conclusion. Physical receipt
// strings stay on the host clock; numeric native/CDP times and terminal times
// move together on the guest clock. Native event identities are unchanged.
export function clockControls(subject) {
  const expected = checkEdge(subject);
  for (const seconds of [-43200, 43200]) {
    const value = structuredClone(subject);
    const shift = object => {
      if (!object || typeof object !== 'object') return;
      for (const [key, item] of Object.entries(object)) {
        if (['time', 'started', 'ended', 'actionReturned'].includes(key) && typeof item === 'number') {
          object[key] += Math.abs(item) > 1e11 ? seconds * 1000 : seconds;
        } else shift(item);
      }
    };
    shift(value);
    for (const state of [value.before, value.after]) state.terminal = state.terminal.trim().split('\n').filter(Boolean)
      .map(JSON.parse).map(row => JSON.stringify({...row, time: row.time + seconds * 1000})).join('\n') + '\n';
    const proof = checkEdge(value);
    for (const key of ['input', 'process', 'targetPID', 'callbackFirst', 'denialCallbackType', 'completeInput', 'sourceStillReady']) {
      assert.equal(proof[key], expected[key], 'independent guest clock offset: ' + key);
    }
  }
  return ['guest clock minus twelve hours', 'guest clock plus twelve hours'];
}
