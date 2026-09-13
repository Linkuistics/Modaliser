import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { run } from './drive.mjs';
import { control, snapshot, pause, probe } from './control.mjs';

const here = 'docs/research/custom-source-binding-evidence';
const label = process.argv[2];
assert(/^[a-z0-9-]+$/.test(label));
const trial = process.argv[3] ?? label;
assert(/^[a-z0-9-]+$/.test(trial));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
function inventory() {
  const paths = Object.keys(JSON.parse(readFileSync(`${here}/final-build.json`)).before);
  paths.push(...readdirSync(here).filter(p => /\.(mjs|swift|ts|scm)$/.test(p)).map(p => `${here}/${p}`));
  paths.push('docs/research/custom-native-host-evidence/HostAdmission.swift',
    'docs/research/custom-focus-lifetime-evidence/FocusCallbackRoute.swift',
    `${here}/final-build.json`, `${here}/assembly.json`, `${here}/companion-build.json`);
  return Object.fromEntries([...new Set(paths)].sort().map(path => [path, hash(path)]));
}
export function savedPeer() {
  const path = `/tmp/k133-peer-${randomUUID()}`;
  run('file', 'download', '/Users/admin/.config/modaliser/vscode/focused', path);
  const value = readFileSync(path, 'utf8').trim();
  rmSync(path);
  assert(value.startsWith('/Users/admin/.config/modaliser/vscode/vs-') && value.endsWith('.sock'));
  return value;
}
const beforeInputs = inventory();
const before = snapshot();
const steps = [];
const eventAfter = (state, name, since) => state.events.some(e => e.seq > since && e.name === name);
async function until(predicate, description) {
  for (let n = 0; n < 60; n++) {
    const state = snapshot();
    assert.equal(state.error, null);
    assert.equal(state.dropped, 0);
    if (predicate(state)) { steps.push({ description, state }); return state; }
    await pause(100);
  }
  assert.fail(`observation missing: ${description}`);
}
async function bind(peer, mode) {
  const since = snapshot().lastSequence;
  await control('bind', { peer, ...(mode === undefined ? {} : { mode }) });
  return until(s => eventAfter(s, 'binding-ready', since) || (!s.bindingRunning &&
    (eventAfter(s, 'bind-refused', since) || eventAfter(s, 'watch-refused', since))), 'source acquisition settled');
}
async function close() {
  await control('admit', { peer: '/missing', token: -1 });
  return until(s => !s.bindingRunning && s.retained === 0 && !s.ready, 'source closed');
}
let failure;
let details = {};
try {
  if (['positive', 'hidden-marker', 'missing-marker', 'invalid-frame'].includes(label)) {
    const peer = savedPeer();
    const native = probe();
    assert.equal(native.bundle, 'com.microsoft.VSCode');
    const mode = { 'hidden-marker': 1, 'missing-marker': 2, 'invalid-frame': 3 }[label];
    const result = await bind(peer, mode);
    const events = result.events.filter(e => e.seq > before.lastSequence);
    if (label === 'positive') {
      assert(result.ready && result.boundPeer === peer);
      const observed = events.find(e => e.name === 'binding-observed');
      assert(observed && observed.pid === native.pid && observed.marker.startsWith('antony.modaliser-companion.source-'));
      const repeat = probe();
      assert.equal(repeat.pid, native.pid);
      assert.equal(repeat.title, native.title);
      details = { peer, native, repeat, marker: observed.marker };
    } else {
      assert(!result.ready);
      assert(!events.some(e => e.name === 'binding-ready'), 'invalid source must never publish readiness');
      if (label === 'invalid-frame') assert(events.some(e => e.name === 'bind-refused' && e.reason === 'protocolMismatch'));
      else assert(events.some(e => e.name === 'bind-refused' && e.reason.includes('native-observation-bound')));
      await control('admit', { peer, token: 90 });
      assert(!snapshot().events.some(e => e.seq > before.lastSequence && e.name === 'worker-enter'));
      details = { peer, native };
    }
  } else if (label === 'close') {
    await close();
  } else if (label === 'wrong-admission') {
    assert(before.ready);
    await control('pause');
    await control('admit', { token: 101 });
    await control('admit', { token: 102 });
    await control('admit', { peer: '/different-peer', token: 103 });
    const held = snapshot();
    assert(!held.ready && held.queued && held.retained === 1);
    assert(eventAfter(held, 'result-cancelled', before.lastSequence));
    assert(!eventAfter(held, 'watch-stopped', before.lastSequence));
    await control('resume');
    const ended = await until(s => s.retained === 0 && !s.bindingRunning && eventAfter(s, 'watch-stopped', before.lastSequence), 'cancelled queued source retired');
    assert(!eventAfter(ended, 'worker-enter', before.lastSequence));
    assert(!ended.events.some(e => e.seq > before.lastSequence && e.name === 'admitted' && e.token === 103));
  } else if (label === 'app-drain') {
    assert(before.ready);
    await control('native');
    await control('admit', { token: 201 });
    await until(s => eventAfter(s, 'native-enter', before.lastSequence) && eventAfter(s, 'runner-return', before.lastSequence), 'native pending after runner return');
    run('file', 'exec', 'open -a Finder /tmp', '--detach', '--timeout', '2');
    const invalid = await until(s => eventAfter(s, 'app-departure', before.lastSequence) && !s.ready, 'actual app departure invalidated source');
    assert.equal(invalid.retained, 1);
    assert(!eventAfter(invalid, 'watch-stopped', before.lastSequence));
    await control('bind', { peer: before.boundPeer });
    assert(snapshot().events.some(e => e.seq > before.lastSequence && e.name === 'bind-refused' && e.reason === 'previous-source-retained'));
    await control('release');
    const ended = await until(s => s.retained === 0 && eventAfter(s, 'watch-stopped', before.lastSequence), 'native return permits source teardown');
    assert(ended.events.find(e => e.seq > before.lastSequence && e.name === 'native-return').seq < ended.events.find(e => e.seq > before.lastSequence && e.name === 'watch-stopped').seq);
    details = { native: probe() };
  } else if (label === 'window-change') {
    assert(before.ready);
    const native = probe();
    await control('pause');
    await control('admit', { token: 301 });
    await control('admit', { token: 302 });
    run('file', 'exec', 'open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k133-profile --extensions-dir /tmp/k133-extensions --disable-workspace-trust --skip-welcome /tmp/k133-two /tmp/k133-two/beta.txt', '--detach', '--timeout', '2');
    const invalid = await until(s => eventAfter(s, 'window-event', before.lastSequence) && !s.ready, 'actual same-app window event');
    assert.equal(invalid.retained, 1);
    assert(!eventAfter(invalid, 'watch-stopped', before.lastSequence));
    let other = probe();
    for (let n = 0; n < 60 && !other.title.includes('beta.txt'); n++) {
      await pause(100);
      other = probe();
    }
    assert(other.title.includes('beta.txt'), 'second fixture window must finish opening');
    assert.equal(other.pid, native.pid);
    assert.notEqual(other.title, native.title);
    await control('resume');
    const ended = await until(s => s.retained === 0 && eventAfter(s, 'watch-stopped', before.lastSequence), 'window change cancelled queued work');
    assert(!eventAfter(ended, 'worker-enter', before.lastSequence));
    let newPeer = savedPeer();
    for (let n = 0; n < 60 && newPeer === before.boundPeer; n++) {
      await pause(100);
      newPeer = savedPeer();
    }
    details = { native, other, originalPeer: before.boundPeer, newPeer };
    assert.notEqual(details.originalPeer, details.newPeer);
  } else if (label === 'other-peer') {
    const prior = JSON.parse(readFileSync(`${here}/cohort-window-change.json`));
    const native = probe();
    const state = await bind(prior.details.originalPeer);
    assert(!state.ready && !eventAfter(state, 'binding-ready', before.lastSequence));
    assert(state.events.some(e => e.seq > before.lastSequence && e.name === 'bind-refused' && e.reason.includes('peer-refused')));
    details = { native, originalPeer: prior.details.originalPeer, foregroundPeer: savedPeer() };
  } else if (label === 'replacement') {
    assert(before.ready);
    const peer = before.boundPeer;
    const peerPID = Number.parseInt(peer.split('/').at(-1).split('-')[2], 36);
    assert(Number.isSafeInteger(peerPID) && peerPID > 1);
    const native = probe();
    await control('pause');
    await control('admit', { token: 401 });
    await control('admit', { token: 402 });
    run('file', 'exec', `kill -TERM ${peerPID}`, '--detach', '--timeout', '2');
    const invalid = await until(s => !s.ready && eventAfter(s, 'binding-worker-return', before.lastSequence), 'connection loss invalidated source');
    assert.equal(invalid.retained, 1);
    assert(!eventAfter(invalid, 'watch-stopped', before.lastSequence));
    await control('resume');
    const ended = await until(s => s.retained === 0 && eventAfter(s, 'watch-stopped', before.lastSequence), 'disconnected queued work retired');
    assert(!eventAfter(ended, 'worker-enter', before.lastSequence));
    details = { peer, peerPID, native, afterNative: probe() };
  } else if (label === 'stale-peer') {
    const prior = JSON.parse(readFileSync(`${here}/cohort-replacement.json`));
    const state = await bind(prior.details.peer);
    assert(!state.ready && !eventAfter(state, 'binding-ready', before.lastSequence));
    details = { peer: prior.details.peer, native: probe() };
  } else if (label === 'unfocused') {
    const peer = savedPeer();
    const native = probe();
    assert.notEqual(native.bundle, 'com.microsoft.VSCode');
    const result = await bind(peer);
    assert(!result.ready && !eventAfter(result, 'binding-ready', before.lastSequence));
    assert(eventAfter(result, 'watch-refused', before.lastSequence));
    await control('admit', { peer, token: 490 });
    assert(!eventAfter(snapshot(), 'worker-enter', before.lastSequence));
    details = { peer, native };
  } else if (label === 'stale-cookie') {
    assert(before.ready);
    await control('stale-event');
    const result = snapshot();
    assert(result.ready);
    assert(eventAfter(result, 'stale-window-event', before.lastSequence));
    assert(!eventAfter(result, 'source-invalidated', before.lastSequence));
  } else if (label === 'dispose') {
    assert(before.ready);
    await control('native');
    await control('admit', { token: 501 });
    await until(s => eventAfter(s, 'native-enter', before.lastSequence), 'native call entered');
    await control('dispose');
    const held = snapshot();
    assert(held.disposed && !held.ready && held.retained === 1);
    assert(!eventAfter(held, 'watch-stopped', before.lastSequence));
    await control('admit', { token: 502 });
    await control('release');
    const ended = await until(s => s.retained === 0 && eventAfter(s, 'watch-stopped', before.lastSequence), 'disposed source drained');
    assert(!ended.events.some(e => e.seq > before.lastSequence && e.name === 'admitted' && e.token === 502));
  } else { assert.fail(`unknown cohort ${label}`); }
} catch (error) { failure = String(error.stack ?? error); }
const after = snapshot();
const afterInputs = inventory();
assert.deepEqual(afterInputs, beforeInputs, 'measurement inputs changed');
const record = { label, trial, passed: !failure, failure: failure ?? null, details, before, steps, after,
  localInputs: beforeInputs, inputsUnchanged: true };
writeFileSync(`${here}/cohort-${trial}.json`, JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify({ label, passed: record.passed, details,
  events: after.events.filter(e => e.seq > before.lastSequence), failure }));
if (failure) process.exitCode = 1;
