import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hostTime, switched } from './evidence-check.mjs';

export function verifyAuthority(result) {
  assert.deepEqual(result.cases.map(row => row.kind), ['ready', 'read', 'publication', 'tracking']);
  let previous;
  let pid;
  let codePID;
  for (const item of result.cases) {
    const at = name => {
      const hits = item.snapshots.filter(row => row.name === name);
      assert.equal(hits.length, 1, name);
      return hits[0].host;
    };
    for (const sample of item.snapshots) {
      const h = sample.host;
      assert.equal(h.error, null); assert.equal(h.dropped, 0);
      assert.deepEqual(h.events.map(e => e.seq), Array.from({ length: h.lastSequence }, (_, i) => i + 1));
      const boots = h.events.filter(e => e.name === 'boot'); assert.equal(boots.length, 1);
      pid ??= boots[0].pid; assert.equal(boots[0].pid, pid);
      if (previous) {
        assert(hostTime(sample.capturedAt) > hostTime(previous.capturedAt));
        assert.deepEqual(h.events.slice(0, previous.host.events.length), previous.host.events);
      }
      previous = sample;
    }
    const start = at('start'), acquired = at('acquired'), denied = at('denied'), restored = at('restored');
    const returned = at('returned'), drained = at('drained');
    const fresh = h => h.events.filter(e => e.seq > start.lastSequence);
    const loss = fresh(denied).filter(e => e.name === 'permission-revoked');
    assert.equal(loss.length, 1); assert(loss[0].time >= item.off.started);
    assert(['keyboard-trust', 'controller-trust', 'source-read-apiDisabled', 'source-trust', 'source-enable-apiDisabled', 'native-access-probe'].includes(loss[0].stage));
    assert(!loss[0].ready && !loss[0].bindingWanted && loss[0].bindingRunning);
    codePID ??= item.off.pidBefore;
    switched(item.off, 'off', codePID); switched(item.on, 'on', codePID);
    const permission = (h, value, action) => {
      const p = h.events.findLast(e => e.name === 'permission-sample');
      assert(p && p.started >= action.ended && p.ended >= p.started);
      assert.equal(p.process, pid); assert.equal(p.targetPID, action.pidBefore); assert.equal(p.frontPID, p.targetPID);
      assert.equal(typeof p.trustedBefore, 'boolean'); assert.equal(typeof p.trustedAfter, 'boolean');
      if (value) { assert.equal(p.trustedBefore, true); assert.equal(p.trustedAfter, true); }
      assert.equal(p.axError, value ? 0 : -25211); assert.equal(p.valuePresent, value);
      assert.equal(p.sameSourceWindow, false); assert.equal(p.ready, false);
    };
    permission(denied, false, item.off); permission(restored, true, item.on);
    assert.equal(acquired.ready, ['ready', 'tracking'].includes(item.kind));
    assert(acquired.bindingWanted && acquired.bindingRunning && acquired.watching && acquired.axWatching);
    for (const h of [denied, restored, at('old-row-refused')]) {
      assert(!h.ready && !h.bindingWanted && h.bindingRunning && h.permissionDenied);
      assert.equal(h.pendingPeer, null); assert.equal(h.retained, 0);
      assert(h.watching && h.axWatching, 'retain subscriptions with actual source work');
      assert(h.lifetime.held.includes(item.kind === 'read' ? 'source-read' : 'source-return'));
    }
    const refusals = fresh(at('old-row-refused')).filter(e => e.name === 'refused-unavailable');
    assert.equal(refusals.at(-1).token, item.token); assert.equal(refusals.at(-1).peer, item.peer);
    assert.equal(refusals.at(-1).preparing, false);
    assert.equal(fresh(drained).filter(e => ['admitted', 'preparation-enter', 'native-enter'].includes(e.name)).length, 0);
    assert.equal(fresh(drained).filter(e => e.name === 'automatic-bind').length, 1, 'restoration never starts another acquisition');
    assert.equal(fresh(drained).filter(e => e.name === 'binding-ready').length, acquired.ready ? 1 : 0, 'no transient stale publication');
    const released = drained.lifetime.events.filter(e => e.sequence > start.lifetime.sequence);
    const heldReturn = released.find(e => e.name === 'held' && e.stage === 'source-return');
    const releaseReturn = released.find(e => e.name === 'released' && e.stage === 'source-return');
    const returnedGate = released.find(e => e.name === 'returned' && e.stage === 'source-return');
    const deinit = released.find(e => e.name === 'object-released' && e.stage === 'source-observation');
    assert(heldReturn && releaseReturn && returnedGate && deinit);
    assert(heldReturn.sequence < releaseReturn.sequence && releaseReturn.sequence < returnedGate.sequence && returnedGate.sequence < deinit.sequence);
    assert(!denied.lifetime.events.some(e => e.sequence > start.lifetime.sequence && e.name === 'object-released' && e.stage === 'source-observation'));
    assert(!returned.bindingRunning && !returned.ready);
    assert(!drained.bindingRunning && !drained.ready && !drained.watching && !drained.axWatching);
    const worker = fresh(drained).find(e => e.name === 'binding-worker-return');
    const removals = fresh(drained).filter(e => e.name === 'watch-stopped');
    assert(worker && removals.length > 0 && removals.every(e => worker.seq < e.seq),
      'every subscription removal follows actual source worker return');
    if (item.kind === 'read') {
      const counter = name => (acquired.lifetime.counters[name] ?? 0) - (start.lifetime.counters[name] ?? 0);
      assert.equal(counter('source-read'), 1); assert.equal(counter('source-os-return'), 1);
      for (const h of [denied, restored, at('read-released'), drained]) {
        assert.equal(h.lifetime.counters['source-read'], acquired.lifetime.counters['source-read'], 'no next source AX read after loss');
      }
      assert(at('read-released').lifetime.held.includes('source-return'));
      assert.equal(fresh(at('early-row')).findLast(e => e.name === 'refused-unavailable').preparing, true);
    }
    if (item.kind === 'publication') {
      assert(acquired.lifetime.held.includes('source-publication'));
      const h = at('stale-publication-released');
      assert(!h.ready && !h.lifetime.held.includes('source-publication') && h.lifetime.held.includes('source-return'));
    }
    if (item.kind === 'ready') {
      assert.equal(at('pending-retry').pendingPeer, item.peer);
      assert.equal(at('denied-again').pendingPeer, null);
      switched(item.offAgain, 'off', item.off.pidBefore); switched(item.onAgain, 'on', item.off.pidBefore);
      permission(at('denied-again'), false, item.offAgain); permission(at('restored-again'), true, item.onAgain);
      assert.equal(fresh(at('denied-again')).filter(e => e.name === 'permission-revoked').length, 2);
    }
    if (item.kind === 'tracking') {
      for (const key of ['menuOpen', 'menuHeld']) assert(item[key].detections.some(e => e.text === 'Quit Modaliser'));
      assert(!item.expiredUI.windows.some(w => w.appName === 'Modaliser' && w.title === 'Accessibility permission is required'));
      assert.equal(loss[0].mainThread, false, 'loss while main is tracking is observed off main');
      const expiry = fresh(denied).find(e => e.name === 'application-notice-expired');
      assert(expiry && expiry.mode.includes('Tracking') && expiry.time > loss[0].time && expiry.time - loss[0].time < 9);
      assert.equal(denied.originWanted, false);
    }
  }
  return { pid, codePID, cases: result.cases.map(row => row.kind), sameProcess: true };
}

export function controls(result) {
  const mutations = [
    ['stale ready', r => { r.cases[0].snapshots.find(s => s.name === 'denied').host.ready = true; }],
    ['denial without AX failure', r => { r.cases[0].snapshots.find(s => s.name === 'denied').host.events.findLast(e => e.name === 'permission-sample').axError = 0; }],
    ['pending survives repeated loss', r => { r.cases[0].snapshots.find(s => s.name === 'denied-again').host.pendingPeer = 'old'; }],
    ['premature subscriptions', r => { r.cases[1].snapshots.find(s => s.name === 'denied').host.watching = false; }],
    ['fabricated OS return', r => { r.cases[1].snapshots.find(s => s.name === 'acquired').host.lifetime.counters['source-os-return'] -= 1; }],
    ['read after cancel', r => { r.cases[1].snapshots.find(s => s.name === 'read-released').host.lifetime.counters['source-read'] += 1; }],
    ['stale publication', r => { r.cases[2].snapshots.find(s => s.name === 'stale-publication-released').host.ready = true; }],
    ['default-mode notice', r => { r.cases[3].snapshots.find(s => s.name === 'denied').host.events.find(e => e.name === 'application-notice-expired' && e.seq > r.cases[3].snapshots[0].host.lastSequence).mode = 'kCFRunLoopDefaultMode'; }],
  ];
  for (const [name, mutate] of mutations) {
    const changed = structuredClone(result); mutate(changed);
    assert.throws(() => verifyAuthority(changed), undefined, name + ' must be rejected');
  }
  return mutations.map(([name]) => name);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const value = JSON.parse(readFileSync(new URL((process.argv[2] ?? 'final') + '-authority.json', import.meta.url)));
  console.log(JSON.stringify({ ...verifyAuthority(value), rejectedMutations: controls(value) }));
}
