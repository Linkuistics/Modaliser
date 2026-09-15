// Join the raw snapshots retained by the physical cohort. The k178 oracle is
// unchanged, including its mandatory actual-disagreement and recovery checks.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { verifyWitness } from './witness-oracle.mjs';

const label = process.argv[2] ?? 'final';
assert(/^[a-z-]+$/.test(label), 'use a recorded cohort label such as final');
const read = name => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url)));
const cohort = read(label + '-cohort');
const snapshots = [];
for (const name of ['granted', 'denied', 'restored']) {
  const phase = cohort.phases[name];
  for (const position of ['Before', 'After']) {
    const sample = phase['keyboard' + position];
    const state = read(phase[position.toLowerCase()] + '-state');
    assert.deepEqual(state.host.events.find(e => e.name === 'keyboard-sample' && e.id === sample.id), sample);
    snapshots.push(sample.probe.permissionWitness);
  }
}
// Begin within the granted initial interval, after an actual completed read.
// This omits an incomplete prefix; it never drops any denial/recovery rows.
assert(snapshots[0].events.every(e => e.revision === '0'), 'initial interval must precede the first loss');
const boundary = snapshots[0].events.find(e => e.stage === 'observation-finished');
assert(boundary && boundary.denialDelivered === false, 'no completed initial usable-read boundary');
const options = { afterSequence: boundary.seq };
const output = new URL(label + '-witness-check.json', import.meta.url);
assert(!existsSync(output), 'preserve the previous witness receipt; use a new label');
try {
  const result = verifyWitness(snapshots, options);
  writeFileSync(output, JSON.stringify({ label, options, result, nativeQualification: false }, null, 2) + '\n');
  console.log(JSON.stringify(result));
} catch (error) {
  writeFileSync(output, JSON.stringify({ label, options, error: String(error), nativeQualification: false }, null, 2) + '\n');
  throw error;
}
