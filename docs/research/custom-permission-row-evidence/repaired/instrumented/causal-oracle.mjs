// Offline evidence only. The unchanged raw witness remains independently binding.
import assert from 'node:assert/strict';
import { verifyWitness } from './witness-oracle.mjs';

const counter = value => {
  assert(typeof value === 'string' && /^(0|[1-9][0-9]*)$/.test(value), 'invalid counter');
  return BigInt(value);
};
const maximum = (1n << 64n) - 1n;

function merge(snapshots, afterSequence = '0') {
  const rows = new Map();
  const boundary = counter(afterSequence);
  let previous = boundary;
  for (const snapshot of snapshots) {
    assert(snapshot && Array.isArray(snapshot.events), 'missing stream');
    const end = counter(snapshot.lastSequence);
    const dropped = counter(snapshot.dropped);
    assert(end >= previous && end < maximum, 'stream wrap or backwards boundary');
    assert(snapshot.events.length <= 512 && BigInt(snapshot.events.length) + dropped === end,
      'invalid bounded stream');
    snapshot.events.forEach((row, index) => {
      assert.equal(counter(row.seq), dropped + 1n + BigInt(index), 'stream sequence gap');
      if (counter(row.seq) > boundary) {
        if (rows.has(row.seq)) assert.deepEqual(rows.get(row.seq), row, 'conflicting overlap');
        rows.set(row.seq, row);
      }
    });
    if (previous > boundary) assert(dropped < previous, 'incomplete overlap');
    previous = end;
  }
  assert.equal(BigInt(rows.size), previous - boundary, 'missing stream prefix or gap');
  return [...rows.values()].sort((a, b) => counter(a.seq) < counter(b.seq) ? -1 : 1);
}

function sourceState(state) {
  assert(state && Number.isSafeInteger(state.generation) && state.generation >= 0, 'invalid generation');
  assert.equal(state.generationTransition, false, 'generation transition unresolved');
  for (const field of ['ready', 'bindingWanted', 'bindingRunning', 'disposed', 'permissionDenied']) {
    assert.equal(typeof state[field], 'boolean', 'invalid source state');
  }
  for (const field of ['peer', 'pendingPeer']) {
    assert(state[field] === null || typeof state[field] === 'string', 'invalid saved peer');
  }
}

export function verifyCausal(snapshots, { witnessAfterSequence = '0', deliveryAfterSequence = '0' } = {}) {
  assert(snapshots.length > 0, 'no snapshots');
  const raw = merge(snapshots.map(snapshot => snapshot.permissionWitness), witnessAfterSequence);
  const causal = merge(snapshots.map(snapshot => snapshot.denialDelivery), deliveryAfterSequence);
  const strict = verifyWitness(snapshots.map(snapshot => snapshot.permissionWitness), { afterSequence: witnessAfterSequence });
  // Qualification consumes a complete worker interval. An export during a
  // delivery is incomplete even when an earlier denial/recovery pair passed.
  assert(!strict.pendingAtEnd, 'incomplete worker interval: end snapshot must have no occupied observation');
  const deliveries = new Map(), returns = new Map();
  for (const row of causal) {
    assert(['source-delivery', 'delivery-return'].includes(row.stage), 'unknown causal stage');
    if (row.observation === null) {
      assert.equal(row.stage, 'source-delivery', 'return without observation');
      assert.notEqual(row.cause, 'native-access-probe', 'native delivery lost identity');
      continue;
    }
    assert(counter(row.observation) > 0n && counter(row.revision) < maximum, 'invalid observation');
    const map = row.stage === 'source-delivery' ? deliveries : returns;
    assert(!map.has(row.observation), 'duplicate causal identity');
    map.set(row.observation, row);
  }
  const qualifying = [], rejected = [];
  for (const [observation, delivery] of deliveries) {
    assert(raw.some(row => row.stage === 'observation-finished' && row.observation === observation
      && row.denialDelivered), 'orphan or incomplete delivery');
    assert.equal(returns.get(observation)?.revision, delivery.revision, 'missing or mismatched delivery return');
  }
  for (const observation of returns.keys()) assert(deliveries.has(observation), 'orphan delivery return');
  for (const native of raw.filter(row => row.stage === 'native-verdict' && row.verdict === 'denied')) {
    const observation = native.observation;
    const result = raw.find(row => row.stage === 'worker-result' && row.observation === observation);
    const finish = raw.find(row => row.stage === 'observation-finished' && row.observation === observation);
    if (!result || result.stopped || !finish?.denialDelivered) continue;
    try {
      assert(native.readPerformed && native.trustedBefore === true && native.trustedAfter === true
        && native.axError === -25211, 'not a native disagreement');
      const delivery = deliveries.get(observation), returned = returns.get(observation);
      assert(delivery && returned, 'missing delivery or actual return');
      assert.equal(delivery.cause, 'native-access-probe', 'unrelated cause');
      assert.equal(delivery.mainThread, false, 'delivery moved to main');
      assert.equal(returned.mainThread, false, 'return moved to main');
      assert.equal(delivery.revision, native.revision, 'captured revision mismatch');
      assert.equal(returned.revision, native.revision, 'returned revision mismatch');
      assert(counter(delivery.seq) < counter(returned.seq), 'return precedes delivery');
      assert(counter(delivery.captureIdentity) > 0n && counter(delivery.sourceIdentity) > 0n,
        'missing recipient');
      assert.equal(delivery.captureBefore, native.revision, 'stale denial revision');
      const current = counter(delivery.revisionBeforeSource);
      assert(current < maximum && current === counter(native.revision) + 1n, 'unresolved capture revision');
      assert.equal(delivery.revisionBeforeSource, delivery.revisionAfterSource, 'overlapping loss revision');
      assert.equal(delivery.sourceIdentity, delivery.origin.sourceIdentity, 'changed source recipient');
      const origin = delivery.origin.state;
      sourceState(origin);
      const pairs = delivery.transitions;
      assert(Array.isArray(pairs) && pairs.length >= 1 && pairs.length <= 2, 'missing source arbitration');
      assert.equal(pairs[0].step, 'pending', 'missing pending arbitration');
      if (pairs.length === 2) assert.equal(pairs[1].step, 'source', 'missing source revocation');
      let revoked = false;
      for (const pair of pairs) {
        const before = pair.before, after = pair.after;
        sourceState(before); sourceState(after);
        for (const state of [before, after]) {
          assert.equal(state.generation, origin.generation, 'changed source generation');
          assert.equal(state.peer, origin.peer, 'changed saved peer');
          assert.equal(state.disposed, false, 'disposed source');
        }
        if (pair.step === 'pending') {
          assert.equal(after.pendingPeer, null, 'pending intent survived');
          assert.equal(after.ready, before.ready, 'pending step changed readiness');
          assert.equal(after.bindingWanted, before.bindingWanted, 'pending step changed binding');
          revoked ||= before.pendingPeer !== null;
        } else {
          assert.equal(after.ready, false, 'ready authority survived');
          assert.equal(after.bindingWanted, false, 'binding authority survived');
          revoked ||= before.ready || before.bindingWanted;
        }
      }
      assert(revoked, 'no mutation-local authority revocation');
      // IDs carry causation. Timestamps are only a conservative order check;
      // clock reversal rejects evidence rather than inventing a native interval.
      assert(result.time <= delivery.time && delivery.time <= returned.time && returned.time <= finish.time,
        'delivery not within occupied-worker interval');
      qualifying.push({ observation, revision: native.revision, sourceIdentity: delivery.sourceIdentity });
    } catch (error) {
      rejected.push({ observation, reason: error.message });
    }
  }
  assert(qualifying.length > 0, 'no coupled revocation: ' + rejected.map(row => row.reason).join('; '));
  return { strict, qualifying, rejected, nativeQualification: false };
}
