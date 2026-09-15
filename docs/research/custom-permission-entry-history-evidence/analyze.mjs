// Report actual retained diagnostics. This never grants native qualification.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readSnapshot } from '../custom-permission-entry-recorder/snapshot.mjs';
const arm = process.argv[2];
assert(['procedure', 'history'].includes(arm));
const root = new URL(arm + '/', import.meta.url);
const record = JSON.parse(readFileSync(new URL('final-entry.json', root)));
const references = [...record.cases.flatMap(item => item.snapshots), ...(record.waits ?? [])];
assert.equal(new Set(references.map(reference => reference.file)).size, references.length);
const states = references.map(reference => readSnapshot(fileURLToPath(root), reference));
const diagnostics = new Map();
for (const state of states) for (const event of state.host.events) {
  if (event.name !== 'permission-sample') continue;
  if (diagnostics.has(event.seq)) assert.deepEqual(event, diagnostics.get(event.seq));
  diagnostics.set(event.seq, event);
}
const values = [...diagnostics.values()];
const publication = record.cases.find(item => item.kind === 'publication');
const result = { arm, ended: record.ended ?? null, failure: record.failure ?? null,
  failedPredicates: record.failures, snapshotCount: references.length,
  diagnostics: { total: values.length,
    disagreements: values.filter(event => event.trustedBefore === true && event.trustedAfter === true && event.axError === -25211),
    values: [...new Set(values.map(event => JSON.stringify([event.trustedBefore, event.axError, event.trustedAfter])))] },
  publicationDwell: publication?.dwell ?? null, nativeQualification: false };
writeFileSync(new URL('entry-analysis.json', root), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(result));
