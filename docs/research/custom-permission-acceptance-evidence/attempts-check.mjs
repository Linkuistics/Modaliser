import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { checkEdge, counterexamples, clockControls } from './check.mjs';

export function verifyAttempts(subject, files, bounds, exclusions = [], controls = true) {
  const hash = text => createHash('sha256').update(text).digest('hex');
  const attempted = Object.keys(files).filter(name => name.endsWith('-attempt.json')).filter(name => {
    const time = Date.parse(JSON.parse(files[name]).started);
    return name.includes('final') || (time >= Date.parse(bounds.before) && time <= Date.parse(bounds.after));
  }).map(name => name.replace(/-attempt.json$/, '')).sort();
  assert(attempted.length > 0 && attempted.length <= subject.groups['ax-only'].arms.length);
  assert.deepEqual(attempted, subject.groups['ax-only'].arms.slice(0, attempted.length).sort(), 'exhaustive planned final attempts');
  assert(exclusions.every(row => attempted.includes(row.label)), 'no unbound exclusion');
  const edges = [];
  for (const name of attempted) {
    const attempt = JSON.parse(files[name + '-attempt.json']);
    assert.equal(attempt.label, name);
    assert(Date.parse(attempt.started) > Date.parse(bounds.before));
    assert(Date.parse(attempt.ended) < Date.parse(bounds.after));
    const excluded = exclusions.filter(row => row.label === name);
    assert(excluded.length <= 1);
    if (excluded.length) {
      assert.equal(attempt.status, 'failed'); assert(attempt.error);
      assert(!files[name + '-edge.json'], 'do not exclude completed observations');
      assert.equal(excluded[0].attemptSHA256, hash(files[name + '-attempt.json']));
      assert(excluded[0].reason.length > 20 && excluded[0].phase === attempt.phase);
      continue;
    }
    assert.equal(attempt.status, 'complete', 'complete or explicitly excluded');
    assert(!edges.some(edge => edge.callbackFirst), 'stop after callback-first control');
    const evidence = {result: JSON.parse(files[name + '-edge.json']),
      before: JSON.parse(files[name + '-edge-before-state.json']), after: JSON.parse(files[name + '-edge-after-state.json'])};
    assert.deepEqual(attempt.evidence, evidence.result, 'result matches original attempt');
    const proof = checkEdge(evidence);
    assert.equal(proof.independentListenState, 'absent');
    edges.push({...proof, rejected: controls ? counterexamples(evidence) : [], clockControls: controls ? clockControls(evidence) : []});
  }
  assert(edges.some(edge => edge.callbackFirst), 'denial-observing callback required');
  return {attempted, edges, excluded: exclusions};
}
export function attemptCounterexamples(subject, files, bounds, exclusions) {
  const accepted = verifyAttempts(subject, files, bounds, exclusions, false);
  const name = accepted.edges[0].label;
  const mutations = [
    ['unlisted final attempt', v => { v['edge-final-unlisted-attempt.json'] = v[name + '-attempt.json']; }],
    ['contradictory attempt evidence', v => {
      const attempt = JSON.parse(v[name + '-attempt.json']); attempt.evidence.observation.trustedAfter = true;
      v[name + '-attempt.json'] = JSON.stringify(attempt);
    }],
    ['unaccounted incomplete final attempt', v => {
      const attempt = JSON.parse(v[name + '-attempt.json']); attempt.status = 'failed';
      v[name + '-attempt.json'] = JSON.stringify(attempt);
    }],
  ];
  for (const [label, mutate] of mutations) {
    const value = structuredClone(files); mutate(value);
    assert.throws(() => verifyAttempts(subject, value, bounds, exclusions, false), undefined, label);
  }
  return mutations.map(([label]) => label);
}
