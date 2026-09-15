// Shared offline checks. Host receipt times and guest observation times are
// separate clock domains; each ordering below stays within one domain.
import assert from 'node:assert/strict';

export const documents = state => state.runtime.results.flatMap(row =>
  row.entries.map(entry => entry.result.result?.value)).filter(value => value?.document);
export function workbench(state) {
  const found = documents(state).filter(doc => doc.url.endsWith('/workbench.html'));
  assert.equal(found.length, 1, 'one observed workbench');
  assert(Number.isFinite(found[0].time));
  return found[0];
}
export const hostTime = value => {
  const time = Date.parse(value);
  assert(Number.isFinite(time), 'valid host timestamp');
  return time;
};
export function samples(entries) {
  const publications = new Set();
  let previous;
  for (const [name, state] of entries) {
    assert.equal(state.sample, name);
    assert(state.publication.startsWith(name + '-'));
    assert.match(state.publication.slice(name.length + 1), /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/);
    assert(!publications.has(state.publication), 'unique publication'); publications.add(state.publication);
    assert.equal(state.runtime.sample, state.publication);
    assert(hostTime(state.capturedAt) >= hostTime(state.captureStarted));
    assert.equal(state.host.error, null);
    assert.equal(state.host.dropped, 0, 'complete host journal');
    assert.deepEqual(state.host.events.map(row => row.seq),
      Array.from({length: state.host.lastSequence}, (_, i) => i + 1));
    assert.equal(state.host.events.filter(row => row.name === 'boot').length, 1);
    assert(state.host.events.every(row => Number.isFinite(row.time)));
    const doc = workbench(state);
    assert(doc.events.every(row => Number.isFinite(row.time) && row.time <= doc.time), 'no future DOM event');
    if (previous) {
      assert(hostTime(state.captureStarted) > hostTime(previous.capturedAt), 'ordered captures');
      assert(doc.time > workbench(previous).time, 'fresh guest snapshot');
      assert.deepEqual(state.host.events.slice(0, previous.host.events.length), previous.host.events, 'journal prefix');
      assert(state.terminal.startsWith(previous.terminal), 'terminal prefix');
    }
    previous = state;
  }
  return entries[0][1].host.events.find(row => row.name === 'boot').pid;
}
export function receipt(action, key) {
  assert.equal(action.key, key);
  assert(hostTime(action.ended) > hostTime(action.started));
  for (const part of ['down', 'up']) {
    assert.equal(action[part].ok, true); assert.equal(action[part].key, key);
  }
}
export function input(before, after, actions, keys, bytes) {
  const old = workbench(before), current = workbench(after);
  assert.equal(actions.length, keys.length);
  let time = hostTime(before.capturedAt);
  for (let i = 0; i < keys.length; i++) {
    receipt(actions[i], keys[i]);
    assert(hostTime(actions[i].started) >= time);
    time = hostTime(actions[i].ended);
  }
  assert(hostTime(after.captureStarted) >= time);
  assert(old.focused && current.focused && before.tabs.focused && after.tabs.focused);
  assert(old.active.tag === 'TEXTAREA' && old.active.classes.includes('xterm-helper-textarea'));
  assert(Number.isSafeInteger(old.active.elementId) && old.active.elementId > 0);
  assert.deepEqual(current.active, old.active, 'same terminal element');
  assert.deepEqual(after.parts.result.terminals, before.parts.result.terminals, 'same terminal token');
  assert(after.terminal.startsWith(before.terminal));
  const terminal = after.terminal.slice(before.terminal.length).trim().split('\n').filter(Boolean).map(JSON.parse);
  assert.equal(terminal.map(row => row.text).join(''), bytes, 'exact terminal input');
  assert(terminal.every((row, i) => row.time > old.time && row.time <= current.time &&
    (i === 0 || row.time >= terminal[i - 1].time) && row.hex === Buffer.from(row.text).toString('hex')));
  const events = current.events.filter(row => ['keydown', 'keyup'].includes(row.type) && row.time > old.time);
  const domKey = key => ({down: 'ArrowDown', up: 'ArrowUp', space: ' '})[key] ?? key;
  assert.deepEqual(events.map(row => [row.key, row.type]), keys.flatMap(key =>
    ['keydown', 'keyup'].map(type => [domKey(key), type])));
  for (const [i, row] of events.entries()) {
    assert(row.time <= current.time && (i === 0 || row.time >= events[i - 1].time));
    assert(row.trusted && row.focused && !row.ctrl && !row.meta && !row.alt && !row.shift);
    assert.deepEqual(row.active, old.active); assert.deepEqual(row.target, old.active);
  }
}
export function switched(action, mode, pid) {
  assert.equal(action.mode, mode); assert.equal(action.permission, 'accessibility');
  assert.equal(action.before, mode === 'off' ? 1 : 0); assert.equal(action.after, mode === 'off' ? 0 : 1);
  assert.equal(action.action, 0); assert(action.helperTrusted);
  assert.equal(action.frontBefore, 'com.microsoft.VSCode'); assert.equal(action.frontAfter, action.frontBefore);
  assert.equal(action.pidBefore, pid); assert.equal(action.pidAfter, pid);
  assert(action.started <= action.actionReturned && action.actionReturned <= action.ended);
  assert(action.observations.length > 0 && action.observations.length <= 100);
  assert.equal(action.observations.at(-1).value, action.after);
  assert(action.observations.every(row => row.time >= action.actionReturned && row.time <= action.ended));
}
export function permission(state, expected) {
  assert(expected && typeof expected === 'object', 'separate trust, native access and source expectations');
  const { trustedBefore, trustedAfter, axError, valuePresent, sameSourceWindow } = expected;
  const observation = state.host.events.findLast(row => row.name === 'permission-sample');
  assert(observation && observation.started <= observation.ended && observation.ended * 1000 <= workbench(state).time);
  assert.equal(observation.trustedBefore, trustedBefore); assert.equal(observation.trustedAfter, trustedAfter);
  assert.equal(observation.axError, axError);
  assert.equal(observation.valuePresent, valuePresent); assert.equal(observation.sameSourceWindow, sameSourceWindow);
  const keyboard = state.host.events.findLast(row => row.name === 'keyboard-sample');
  assert(keyboard && keyboard.seq > observation.seq);
  return { observation, keyboard: keyboard.probe };
}
