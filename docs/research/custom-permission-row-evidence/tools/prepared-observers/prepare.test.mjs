import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, writeFileSync, renameSync, rmSync, chmodSync, lstatSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { prepareObservers, verifyObservers } from './prepare.mjs';

test('actual observer preparation rejects substituted, missing, added and late resources', async () => {
  const scratch = mkdtempSync('/tmp/k250-test-');
  const anchor = await prepareObservers(join(scratch, 'prepared'));
  assert(anchor?.path, 'must publish the actual prepared resource');
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const originalStartupMs = Date.now();
  const consume = () => verifyObservers(anchor, originalStartupMs);
  assert.equal(consume().consistent, true);
  const work = join(dirname(anchor.path), 'work');
  const helper = join(work, 'helper-capture/helper.mjs'), bytes = readFileSync(helper);
  try {
    writeFileSync(helper, '// wrong helper');
    assert.throws(consume, /changed/);
  } finally { writeFileSync(helper, bytes); }
  const held = join(scratch, 'held');
  try { renameSync(helper, held); assert.throws(consume, /changed|ENOENT/); }
  finally { renameSync(held, helper); }
  const extra = join(work, 'extra');
  try { writeFileSync(extra, 'undeclared'); assert.throws(consume, /changed/); }
  finally { rmSync(extra); }
  const binary = join(work, 'bin/monitor'), mode = lstatSync(binary).mode & 0o7777;
  try { chmodSync(binary, 0o644); assert.throws(consume, /changed/); }
  finally { chmodSync(binary, mode); }
  assert.throws(() => verifyObservers(anchor, anchor.publishedAtMs), /late observer completion/);
  assert.equal(consume().consistent, true);
  await assert.rejects(prepareObservers(dirname(anchor.path)), /EEXIST/);
});
