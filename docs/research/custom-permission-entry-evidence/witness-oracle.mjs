// Evidence validation, never a permission decision. Inputs are raw journal
// snapshots. A controlled trace passing this file is not native qualification.
import assert from 'node:assert/strict';

export function verifyWitness(snapshots, { afterSequence = '0', requireDisagreement = true,
  requireRecovery = true } = {}) {
  assert(snapshots.length > 0, 'no witness snapshots');
  const rows = new Map();
  const first = BigInt(afterSequence) + 1n;
  let last = first - 1n;
  for (const snapshot of snapshots) {
    assert(Array.isArray(snapshot.events) && snapshot.events.length <= 512, 'unbounded witness snapshot');
    const end = BigInt(snapshot.lastSequence);
    if (end > last) last = end;
    for (const row of snapshot.events) {
      const sequence = BigInt(row.seq);
      assert(sequence <= end, 'row beyond snapshot boundary');
      if (sequence < first) continue;
      if (rows.has(row.seq)) assert.deepEqual(rows.get(row.seq), row, 'conflicting witness record');
      rows.set(row.seq, row);
    }
  }
  assert(last >= first, 'empty witness interval');
  const events = [...rows.values()].sort((a,b) => BigInt(a.seq) < BigInt(b.seq) ? -1 : 1);
  assert.equal(BigInt(events.length), last - first + 1n, 'witness sequence gap');
  events.forEach((row,index) => assert.equal(BigInt(row.seq), first + BigInt(index), 'witness sequence gap'));
  const observations = new Map();
  let occupied;
  let revision;
  let cleanupTaken;
  let cleanupFinished;
  let latestUsable;
  let resumed;
  let disagreement = 0;
  let recoveries = 0;
  let stopped = false;
  for (const row of events) {
    if (row.stage === 'loss') {
      if (revision !== undefined) assert(BigInt(row.revision) >= BigInt(revision), 'loss revision went backwards');
      revision = row.revision; latestUsable = undefined; resumed = undefined;
      // Repeated loss during suspension shares the existing canonical cleanup.
      if (!row.alreadySuspended) { cleanupTaken = undefined; cleanupFinished = undefined; }
    } else if (row.stage === 'observation-start') {
      assert(!stopped, 'observation after stop');
      assert.equal(occupied, undefined, 'overlapping native observations');
      assert(!observations.has(row.observation) && row.observation !== '0', 'reused observation identity');
      observations.set(row.observation, { start: row }); occupied = row.observation;
      if (revision === undefined) revision = row.revision;
      assert.equal(row.revision, revision, 'observation starts at wrong revision');
    } else if (row.stage === 'native-verdict') {
      const observation = observations.get(row.observation);
      assert(observation && !observation.native && occupied === row.observation, 'native result lacks unique start');
      assert.equal(row.revision, observation.start.revision, 'native revision mismatch');
      assert.equal(row.mainThread, false, 'native observation on main');
      const remote = row.targetPID > 0 && row.targetPID !== row.callingPID;
      let expected;
      if (!row.readPerformed) {
        assert.equal(row.axError, null, 'skipped read has AX result');
        assert.equal(row.trustedAfter, null, 'skipped read has invented trust-after');
        assert.equal(row.role, null, 'skipped read has value');
        assert(!row.trustedBefore || !remote, 'eligible native read was skipped');
        expected = !row.trustedBefore ? 'denied' : 'unknown';
      } else {
        assert(remote && row.trustedBefore === true && typeof row.trustedAfter === 'boolean', 'native read lacks remote trust samples');
        assert.equal(row.attribute, 'AXRole', 'unexpected native attribute');
        if (row.axError === -25211 || row.trustedAfter === false) expected = 'denied';
        else if (row.axError === 0 && row.role === 'AXApplication' && row.roleTruncated === false
          && typeof row.valueType === 'string' && /^[1-9][0-9]*$/.test(row.valueType)
          && typeof row.stringType === 'string' && /^[1-9][0-9]*$/.test(row.stringType)
          && row.valueType === row.stringType) expected = 'usable';
        else expected = 'unknown';
      }
      assert.equal(row.verdict, expected, 'native classification disagrees with raw result');
      observation.native = row;
    } else if (row.stage === 'worker-result') {
      const observation = observations.get(row.observation);
      assert(observation?.native && !observation.result && occupied === row.observation, 'worker result lacks native return');
      assert.equal(row.revision, observation.start.revision, 'worker revision mismatch');
      assert.equal(row.verdict, observation.native.verdict, 'worker changed native verdict');
      assert.equal(row.stopped, stopped, 'stopped result mislabeled');
      observation.result = row;
    } else if (row.stage === 'usable-admission') {
      const observation = observations.get(row.observation);
      assert(!stopped && observation?.result?.verdict === 'usable' && !observation.result.stopped, 'usable admission lacks live usable result');
      assert(!observation.admission, 'duplicate usable admission');
      assert.equal(row.revision, observation.start.revision, 'admission revision mismatch');
      assert.equal(row.currentRevision, revision, 'admission current revision mismatch');
      if (row.accepted) {
        assert.equal(row.revision, revision, 'stale usable result accepted');
        latestUsable = row.observation;
      }
      observation.admission = row;
    } else if (row.stage === 'observation-finished') {
      const observation = observations.get(row.observation);
      assert(observation?.result && !observation.finished && occupied === row.observation, 'worker released before return');
      assert.equal(row.revision, observation.start.revision, 'finish revision mismatch');
      assert.equal(row.denialDelivered, !observation.result.stopped && observation.result.verdict === 'denied', 'denial delivery missing');
      if (row.denialDelivered) {
        assert(BigInt(revision) > BigInt(observation.start.revision), 'denial did not revoke capture revision');
        if (observation.native.trustedBefore && observation.native.trustedAfter
          && observation.native.axError === -25211) disagreement++;
      }
      observation.finished = row; occupied = undefined;
    } else if (row.stage === 'tap-cleanup-taken') {
      assert.equal(row.revision, revision, 'cleanup request revision mismatch');
      cleanupTaken = row; cleanupFinished = undefined;
    } else if (row.stage === 'cleanup-finished') {
      assert(cleanupTaken, 'canonical cleanup preceded tap cleanup');
      assert.equal(row.revision, revision, 'cleanup acknowledgement revision mismatch');
      cleanupFinished = row;
    } else if (row.stage === 'resume-admitted') {
      assert(latestUsable && row.observation === latestUsable, 'resume lacks accepted observation');
      assert.equal(row.revision, revision, 'resume revision mismatch');
      assert(cleanupTaken && cleanupFinished && row.cleaned === true && row.cleanupRequested === false, 'resume before canonical cleanup');
      resumed = row;
    } else if (row.stage === 'tap-enabled') {
      assert(resumed && resumed.observation === row.observation && resumed.revision === row.revision
        && row.revision === revision, 'tap enable lacks current resume admission');
      assert.equal(row.enabled, true, 'tap did not enable');
      recoveries++; resumed = undefined;
    } else if (row.stage === 'worker-stopped') {
      stopped = true;
      assert.equal(row.pending, occupied !== undefined, 'stop forgot occupied read');
    } else assert.fail('unknown witness stage: ' + row.stage);
  }
  if (requireDisagreement) assert(disagreement > 0, 'missing true-trust/apiDisabled witness');
  if (requireRecovery) assert(recoveries > 0, 'missing witnessed tap recovery');
  return { events: events.length, observations: observations.size, disagreement, recoveries,
    pendingAtEnd: occupied !== undefined, nativeQualification: false };
}
