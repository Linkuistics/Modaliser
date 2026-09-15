import assert from 'node:assert/strict';

export function verifyReturns(start, result) {
  const events = result.host.events.filter(row => row.seq > start.host.lastSequence);
  const admitted = events.filter(row => row.name === 'admitted');
  assert.equal(admitted.length, 1);
  const token = admitted[0].token;
  const stages = ['admitted', 'preparation-enter', 'preparation-return', 'native-enter',
    'native-return', 'native-returned', 'peer-retired', 'result-returned'];
  let sequence = start.host.lastSequence;
  for (const name of stages) {
    const found = events.filter(row => row.name === name);
    assert.equal(found.length, 1, 'one ' + name);
    assert.equal(found[0].token, token); assert(found[0].seq > sequence);
    sequence = found[0].seq;
  }
  const mappings = events.filter(row => row.name === 'image-observed' && row.mapping);
  assert.equal(mappings.length, 1);
  const mapped = mappings[0]; assert.equal(mapped.token, token, 'mapping admission identity');
  assert(mapped.seq > events.find(row => row.name === 'preparation-enter').seq);
  assert(mapped.seq < events.find(row => row.name === 'preparation-return').seq);
  assert.deepEqual(result.peer.events.slice(0, start.peer.events.length), start.peer.events);
  assert.deepEqual(result.peer.events.map(row => row.sequence),
    Array.from({length: result.peer.sequence}, (_, i) => i + 1));
  const peer = result.peer.events.filter(row => row.sequence > start.peer.sequence);
  sequence = start.peer.sequence;
  for (const [name, value] of [['activation-enter', token], ['image-hook-enter', mapped.key],
    ['image-prepared', mapped.key], ['image-validated', mapped.key], ['image-ready-return', mapped.key],
    ['image-hook-return', mapped.key], ['adapter-return', token], ['activation-return', token]]) {
    const found = peer.filter(row => row.name === name);
    assert.equal(found.length, 1, 'one peer ' + name); assert.equal(found[0].value, value);
    assert(found[0].sequence > sequence, 'ordered peer return'); sequence = found[0].sequence;
  }
  assert.deepEqual(result.peer.transportEvents.slice(0, start.peer.transportEvents.length), start.peer.transportEvents);
  assert.deepEqual(result.peer.transportEvents.slice(start.peer.transportEvents.length),
    ['opened', 'ready', 'returned', 'released'].map(op => ({op, key: mapped.key, dropped: false})));
  assert.equal(result.peer.image, null); assert.equal(result.host.retained, 0);
  return {token, key: mapped.key, stages, heldWorkUnderRevocation: 'k163'};
}
