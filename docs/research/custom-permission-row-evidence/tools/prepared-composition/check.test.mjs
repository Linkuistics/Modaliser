import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateSpec } from './check.mjs';

const example = () => ({ version: 1, resources: Object.fromEntries(
  ['observers', 'fixtures', 'code', 'instrument'].map((name, i) => [name, {
    anchor: { path: `/tmp/resource-${i}/completed.json`, sha256: 'a'.repeat(64), publishedAtMs: 10 },
    originalStartupMs: 11,
  }])) });

test('composition requires the exact four named resource requests', () => {
  assert.deepEqual(validateSpec(example()), example());
  for (const name of Object.keys(example().resources)) {
    const missing = example(); delete missing.resources[name];
    assert.throws(() => validateSpec(missing), /exactly/);
  }
  const added = example(); added.resources.runtime = added.resources.code;
  assert.throws(() => validateSpec(added), /exactly/);
  const duplicate = example(); duplicate.resources.code = duplicate.resources.instrument;
  assert.throws(() => validateSpec(duplicate), /distinct/);
  const unknown = example(); unknown.nativeAdmission = true;
  assert.throws(() => validateSpec(unknown), /fields/);
});

test('resource anchors must precede their original consuming time', () => {
  for (const value of [10, 9, NaN, 1.5, '11']) {
    const input = example(); input.resources.code.originalStartupMs = value;
    assert.throws(() => validateSpec(input), /time/);
  }
  for (const path of ['relative/completed.json', '/tmp/../resource/completed.json']) {
    const input = example(); input.resources.code.anchor.path = path;
    assert.throws(() => validateSpec(input), /absolute/);
  }
  const input = example(); input.resources.code.anchor.sha256 = 'bad';
  assert.throws(() => validateSpec(input), /digest/);
});
