import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readSnapshot } from '../custom-permission-entry-recorder/snapshot.mjs';
import { verifyWitness } from './repaired/witness-oracle.mjs';
const arm = process.argv[2];
assert(['rejected', 'repaired'].includes(arm));
const root = new URL(arm + '/', import.meta.url);
const record = JSON.parse(readFileSync(new URL('final-entry.json', root)));
const references = [...record.cases.flatMap(item => item.snapshots), ...(record.waits ?? [])];
assert.equal(new Set(references.map(reference => reference.file)).size, references.length);
const states = references.map(reference => readSnapshot(fileURLToPath(root), reference));
const diagnostics = new Map(), probes = new Map(), rows = new Map();
for (const state of states) for (const event of state.host.events) {
  if (event.name === 'permission-sample') {
    if (diagnostics.has(event.seq)) assert.deepEqual(event, diagnostics.get(event.seq));
    diagnostics.set(event.seq, event);
  }
  if (event.name === 'keyboard-sample') {
    if (probes.has(event.seq)) assert.deepEqual(event.probe, probes.get(event.seq));
    probes.set(event.seq, event.probe);
    for (const row of event.probe.permissionWitness?.events ?? []) {
      assert.match(row.seq, /^[0-9]+$/);
      if (rows.has(row.seq)) assert.deepEqual(row, rows.get(row.seq));
      rows.set(row.seq, row);
    }
  }
}
const isDisagreement = event => event.trustedBefore === true && event.trustedAfter === true && event.axError === -25211;
const publication = record.cases.find(item => item.kind === 'publication');
const granted = record.cases.find(item => item.kind === 'ready')?.snapshots.find(item => item.name === 'acquired');
const result = { arm, ended: record.ended ?? null, failure: record.failure ?? null,
  failedPredicates: record.failures, snapshotCount: references.length,
  diagnostics: { total: diagnostics.size, disagreements: [...diagnostics.values()].filter(isDisagreement),
    values: [...new Set([...diagnostics.values()].map(event => JSON.stringify([event.trustedBefore, event.axError, event.trustedAfter])))] },
  publicationDwell: publication?.dwell ?? null, sourceStates: states.map(state => ({ name: state.name ?? state.reason,
    ready: state.host.ready, bindingWanted: state.host.bindingWanted, bindingRunning: state.host.bindingRunning,
    watching: state.host.watching, axWatching: state.host.axWatching, held: state.host.lifetime.held })),
  nativeQualification: false };
if (arm === 'repaired' && granted) {
  const acquired = readSnapshot(fileURLToPath(root), granted);
  const baseline = acquired.host.events.filter(event => event.name === 'keyboard-sample').at(-1).probe.permissionWitness;
  const finished = baseline.events.filter(event => event.stage === 'observation-finished').at(-1);
  assert(finished, 'acquired baseline includes an actual returned observation');
  const snapshots = [...probes.values()].filter(probe => probe.permissionWitness).map(probe => probe.permissionWitness);
  const options = { afterSequence: finished.seq };
  try { result.strictWitness = { passed: true, result: verifyWitness(snapshots, options) }; }
  catch (error) { result.strictWitness = { passed: false, error: String(error) }; }
  // This separate structural result never substitutes for the strict result.
  try { result.structuralWitness = verifyWitness(snapshots, { ...options, requireDisagreement: false, requireRecovery: false }); }
  catch (error) { result.structuralWitness = { error: String(error) }; }
  const native = [...rows.values()].filter(row => row.stage === 'native-verdict' && BigInt(row.seq) > BigInt(finished.seq));
  result.native = { afterSequence: finished.seq, retainedRows: rows.size, verdicts: native.length,
    disagreements: native.filter(isDisagreement), performed: native.filter(row => row.readPerformed).length,
    skipped: native.filter(row => !row.readPerformed).length,
    classifications: [...new Set(native.map(row => JSON.stringify([row.trustedBefore, row.axError, row.trustedAfter, row.verdict])))] };
}
writeFileSync(new URL('entry-analysis.json', root), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ arm, ended: result.ended, failure: result.failure,
  failedPredicates: record.failures, snapshots: references.length,
  diagnosticCount: diagnostics.size, diagnosticDisagreements: result.diagnostics.disagreements.length,
  dwell: publication?.dwell?.actualMilliseconds, strict: result.strictWitness,
  native: result.native, structural: result.structuralWitness }));
