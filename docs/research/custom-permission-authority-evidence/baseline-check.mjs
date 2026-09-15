// Removing source revocation must fail this real-runtime authority check.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root = new URL('.', import.meta.url);
const value = JSON.parse(readFileSync(new URL('inherited-final-cohort.json', root)));
const denied = JSON.parse(readFileSync(new URL(value.phases.denied.after + '-state.json', root)));
assert.equal(value.phases.denied.afterObservation.trustedBefore, false);
assert.equal(value.phases.denied.afterObservation.trustedAfter, false);
assert.equal(value.phases.denied.afterObservation.axError, -25211);
assert.equal(denied.host.ready, false, 'actual permission denial must revoke source readiness');
