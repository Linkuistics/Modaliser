// Read-only current-byte verification of the frozen k201 handoff.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyCausal } from './instrumented/causal-oracle.mjs';
const root = 'docs/research/custom-permission-row-evidence/repaired';
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const json = path => JSON.parse(readFileSync(path));
function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = resolve(directory, entry.name);
    return entry.isDirectory() ? files(path) : entry.isFile() ? [relative(process.cwd(), path)] : [];
  });
}

export function verifyInstrument(result) {
  assert.equal(result.task, 'custom-native-permission-causal-instrument-k201');
  assert.equal(result.passed, true);
  assert.equal(result.nativeAdmission, false);
  assert.equal(result.nativeQualification, false);
  for (const [path, hash] of Object.entries(result.files)) assert.equal(digest(path), hash, 'changed or missing input/receipt: ' + path);
  const audit = json(root + '/audit-result.json');
  const required = new Set([
    ...Object.keys(audit.inputsAfter), ...Object.keys(audit.receipts),
    ...files(root + '/instrument-controls-final'), ...files(root + '/instrument-build-final'),
    ...Object.keys(json(root + '/instrument-controls-final/inputs-before.json')),
    ...Object.keys(json(root + '/instrument-build-final/inputs-before.json')),
    root + '/verify-instrument.mjs', root + '/INSTRUMENT.md', root + '/audit-result.json',
  ]);
  assert.deepEqual(Object.keys(result.files).sort(), [...required].sort(), 'incomplete result inventory');
  for (const directory of [root + '/instrument-controls-final', root + '/instrument-build-final']) {
    assert.deepEqual(json(directory + '/inputs-before.json'), json(directory + '/inputs-after.json'));
    assert.equal(json(directory + '/result.json').passed, true);
  }
  const before = json(root + '/instrument-build-final/before.json');
  assert.deepEqual(before, json(root + '/instrument-build-final/after.json'));
  for (const [path, hash] of Object.entries(before)) assert.equal(digest(path), hash, 'production/dependency drift: ' + path);
  const build = json(root + '/instrument-build-final/result.json').result;
  assert.equal(digest(build.binary), build.binarySHA256, 'candidate missing or changed; rebuild into new receipts');
  assert.equal(result.binarySHA256, build.binarySHA256);
  const during = json(root + '/instrument-build-final/during.json');
  const replacements = json(root + '/instrument-build-final/replacement-map.json');
  const expected = { ...before, [replacements.engine.path]: replacements.engine.injected };
  for (const [target, value] of Object.entries(replacements.sourceMap)) {
    assert.equal(digest(value.source), value.sha256);
    expected[target] = value.sha256;
  }
  assert.deepEqual(during, expected);
  for (const entry of build.bootstrap) {
    assert.equal(during[entry.path], entry.sha256);
    assert.equal(json(root + '/baseline/candidate-build.json').before[entry.path], entry.sha256);
    assert.equal(json(root + '/references/rejected-candidate-build.json').before[entry.path], entry.sha256);
  }
  assert.equal(digest(root + '/instrumented/witness-oracle.mjs'), digest(root + '/baseline/witness-oracle.mjs'));
  assert(readFileSync(root + '/instrumented/KeyboardPermissionGate.swift', 'utf8')
    .startsWith(readFileSync(root + '/baseline/KeyboardPermissionGate.swift', 'utf8')), 'original witness/gate changed');
  const controls = json(root + '/instrument-controls-final/output-causal-check.json');
  for (const row of controls.results) {
    if (row.mode === 'recovery') assert.deepEqual(verifyCausal([row.snapshot]), row.result);
    else assert.throws(() => verifyCausal([row.snapshot]), undefined, row.mode);
  }
  return { revalidated: true, controlPrograms: result.controlPrograms.length,
    binarySHA256: build.binarySHA256, nativeAdmission: false, nativeQualification: false };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  if (process.argv.includes('--help')) {
    console.log('Read-only verification of ../instrument-result.json, frozen source/receipt inventories, candidate digest and causal fixtures.\nUsage: node docs/research/custom-permission-row-evidence/repaired/verify-instrument.mjs\nExit 0: current bytes verify, never native admission. Exit 1: drift/missing input; preserve receipts and rebuild/recheck separately.');
  } else {
    try { console.log(JSON.stringify(verifyInstrument(json(root + '/../instrument-result.json')))); }
    catch (error) { console.error(JSON.stringify({ code: 'INSTRUMENT_DRIFT', error: error.message, nativeAdmission: false })); process.exitCode = 1; }
  }
}
