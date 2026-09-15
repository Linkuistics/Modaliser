// Lossless probe interning for the retained, failed aggregate recorder.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';

const root = new URL('./custom-permission-entry-evidence/', import.meta.url);
const input = process.argv[2] ?? new URL('final-entry.json.gz', root);
const source = readFileSync(input);
const bytes = String(input).endsWith('.gz') ? gunzipSync(source) : source;
const record = JSON.parse(bytes);
const probes = {};
const probeHashes = new Map();
const hash = value => createHash('sha256').update(value).digest('hex');
let references = 0;
for (const item of record.cases) {
  for (const snapshot of item.snapshots) {
    snapshot.host.events = snapshot.host.events.map(event => {
      if (event.name !== 'keyboard-sample') return event;
      const digest = hash(JSON.stringify(event.probe));
      if (probeHashes.has(event.id)) assert.equal(probeHashes.get(event.id), digest, 'conflicting repeated probe');
      else { probes[event.id] = event.probe; probeHashes.set(event.id, digest); }
      references++;
      return { ...event, probe: { reference: event.id, sha256: digest } };
    });
  }
}
const output = { rawSHA256: hash(bytes), rawBytes: bytes.length, references, record, probes };
writeFileSync(process.argv[3] ?? new URL('entry-projection.json.gz', root),
  gzipSync(JSON.stringify(output) + '\n'), { flag: 'wx' });
const samples = record.cases.flatMap(item => item.snapshots).flatMap(s => s.host.events)
  .filter(e => e.name === 'permission-sample');
const native = new Map();
for (const probe of Object.values(probes)) for (const row of probe.permissionWitness.events) native.set(row.seq, row);
const verdicts = [...native.values()].filter(row => row.stage === 'native-verdict');
console.log(JSON.stringify({ rawBytes: bytes.length, probes: Object.keys(probes).length, references,
  cases: record.cases.map(item => ({ kind: item.kind, snapshots: item.snapshots.length, ended: item.ended })),
  diagnostics: new Set(samples.map(row => row.id)).size,
  diagnosticDisagreement: samples.filter(row => row.trustedBefore && row.trustedAfter && row.axError === -25211).length,
  nativeVerdicts: verdicts.length,
  nativeDisagreement: verdicts.filter(row => row.trustedBefore && row.trustedAfter && row.axError === -25211).length
}, null, 2));
