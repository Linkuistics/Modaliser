// One declared matched sequence. Native answers and authority are never injected.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { writeSnapshot } from '../custom-permission-entry-recorder/snapshot.mjs';
import { sampleUntil } from './sampling.mjs';

const root = new URL('.', import.meta.url);
const plan = JSON.parse(readFileSync(new URL('comparison.json', root)));
const arm = process.argv[2];
assert(plan.arms.includes(arm));
const directory = new URL(arm + '/', root);
const { run } = await import(new URL('drive.mjs', directory));
const { control, pause, snapshot } = await import(new URL('control.mjs', directory));
const { peer, parts } = await import(new URL('guest.mjs', directory));
const { stimulus } = await import(new URL('cohort.mjs', directory));
const { press } = await import(new URL('layout-trial.mjs', directory));
const path = new URL('final-entry.json', directory);
assert(!existsSync(path), 'preserve every observed arm');
const started = performance.now();
const result = { arm, started: new Date().toISOString(), startedMonotonicMilliseconds: started, cases: [], failures: [], waits: [] };
const save = () => writeFileSync(path, JSON.stringify(result, null, 2) + '\n');
const guard = () => assert(performance.now() - started < plan.armStopMilliseconds, 'declared arm wall-clock stop');
const until = async (predicate, reason, required = true) => {
  const start = performance.now();
  let value;
  const preserve = outcome => {
    const reference = writeSnapshot(fileURLToPath(directory), 'wait-' + result.waits.length,
      { reason, outcome, host: value, capturedAt: new Date().toISOString() });
    result.waits.push({ reason, outcome, ...reference }); save();
  };
  do {
    guard();
    value = snapshot();
    if (value.error !== null) { preserve('instrument-error'); assert.equal(value.error, null); }
    if (predicate(value)) { preserve('satisfied'); return value; }
    await pause(200);
  } while (performance.now() - start < plan.stateWaitMilliseconds);
  preserve('timeout');
  result.failures.push({ reason, at: new Date().toISOString(), required }); save();
  if (required) assert.fail(reason);
  return value;
};
const departure = async () => {
  await control('depart-app');
  await until(h => !h.bindingRunning && !h.watching, 'departure drains old source');
  run('file', 'exec', 'open -a "Visual Studio Code"', '--detach', '--timeout', '2');
  await pause(500);
  await press('f8');
};

save();
try {
  for (const kind of ['ready', 'read', 'publication']) {
    guard();
    await departure();
    const savedPeer = peer();
    const token = parts(savedPeer).result.editors[0].token;
    const item = { kind, peer: savedPeer, token, started: new Date().toISOString(), snapshots: [], transitions: [] };
    result.cases.push(item); save();
    const take = async (name, sampleStart = performance.now()) => {
      guard();
      const host = await control('snapshot');
      const value = { name, host, capturedAt: new Date().toISOString(), elapsedMilliseconds: performance.now() - started };
      const reference = writeSnapshot(fileURLToPath(directory), kind + '-' + name, value);
      item.snapshots.push({ name, ...reference, capturedAt: value.capturedAt,
        sampleStartMilliseconds: sampleStart - started, sampleMilliseconds: performance.now() - sampleStart });
      save();
      return host;
    };
    const sample = async name => {
      const sampleStart = performance.now();
      await control('permission-sample');
      await control('keyboard-sample');
      return take(name, sampleStart);
    };
    const switchTo = mode => {
      const value = stimulus(mode, 'accessibility', response => { item.transitions.push({ mode, response }); save(); });
      item.transitions.push({ mode, value }); save();
      return value;
    };
    await take('start');
    await control('hold', { stage: 'source-return' });
    if (kind === 'read') await control('hold', { stage: 'source-read' });
    if (kind === 'publication') await control('hold', { stage: 'source-publication' });
    await control('prepare', { peer: savedPeer });
    await until(h => kind === 'read' ? h.lifetime.held.includes('source-read') :
      kind === 'publication' ? h.lifetime.held.includes('source-publication') : h.ready, 'acquisition reaches ' + kind);
    await control('keyboard-sample');
    await take('acquired');
    if (kind === 'read') { await control('admit', { peer: savedPeer, token }); await take('early-row'); }
    const off = switchTo('off');
    if (kind === 'publication') {
      const dwellStart = performance.now();
      item.dwell = { started: new Date().toISOString(), startMilliseconds: dwellStart - started,
        off, stopMilliseconds: plan.deniedDwellMilliseconds };
      save();
      await sampleUntil(async index => {
        const value = await sample('denied-' + index);
        const diagnostic = value.events.filter(event => event.name === 'permission-sample').at(-1);
        const probe = value.events.filter(event => event.name === 'keyboard-sample').at(-1)?.probe;
        const native = probe?.permissionWitness?.events.filter(event => event.stage === 'native-verdict') ?? [];
        console.log(JSON.stringify({ arm, index, elapsedMilliseconds: performance.now() - dwellStart,
          diagnostic: [diagnostic.trustedBefore, diagnostic.axError, diagnostic.trustedAfter],
          retainedWindowDisagreement: native.some(event => event.trustedBefore === true && event.trustedAfter === true && event.axError === -25211),
          ready: value.ready, bindingWanted: value.bindingWanted }));
      }, plan.deniedDwellMilliseconds, 5000, () => performance.now(), pause);
      item.dwell.ended = new Date().toISOString();
      item.dwell.actualMilliseconds = performance.now() - dwellStart;
      item.ended = new Date().toISOString(); save();
      break;
    }
    await until(h => h.permissionDenied && !h.ready && !h.bindingWanted &&
      h.lifetime.held.includes(kind === 'read' ? 'source-read' : 'source-return'), 'denial revokes in ' + kind, false);
    await sample('denied');
    switchTo('on'); await pause(500); await sample('restored');
    if (kind === 'ready') {
      await control('prepare', { peer: savedPeer }); await take('pending-retry');
      switchTo('off'); await pause(500); await sample('denied-again');
      switchTo('on'); await pause(500); await sample('restored-again');
    }
    await control('admit', { peer: savedPeer, token }); await take('old-row-attempt');
    if (kind === 'read') {
      await control('release', { stage: 'source-read' });
      await until(h => h.lifetime.held.includes('source-return'), 'wrapper reaches source-return', false);
      await take('read-released');
    }
    await control('release', { stage: 'source-return' });
    const returned = await until(h => !h.bindingRunning, 'real source worker returns', false);
    await take('returned');
    if (returned.bindingRunning) { await control('depart-app'); await take('cleanup-departure'); }
    await until(h => !h.watching && !h.axWatching, 'subscriptions drain after actual return');
    await take('drained');
    item.ended = new Date().toISOString(); save();
    console.log(arm + ': ' + kind);
  }
  result.ended = new Date().toISOString();
} catch (error) {
  result.failure = { at: new Date().toISOString(), message: String(error), stack: error.stack };
  throw error;
} finally {
  result.elapsedMilliseconds = performance.now() - started;
  save();
}
