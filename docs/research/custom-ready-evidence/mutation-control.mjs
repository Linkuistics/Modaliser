// Mutate scratch evidence only, keeping the retained measurement untouched.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('.', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'k43-evidence-control-'));
const verifier = fileURLToPath(new URL('verify-evidence.mjs', import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const check = () => spawnSync(process.execPath, [verifier, scratch], { encoding: 'utf8' });
const results = [];
function changeWorkbenchSpace(value, change) {
  let count = 0;
  for (const target of value.results.filter(target => target.target.type === 'page')) {
    for (const entry of target.entries) {
      for (const event of entry.result.result.value.events) {
        if (event.code === 'Space' && event.type === 'keydown' && event.trusted) {
          change(event);
          count++;
        }
      }
    }
  }
  assert.equal(count, 1, 'Mutation must alter exactly the measured trusted Space');
}
try {
  cpSync(source, scratch, { recursive: true });
  assert.equal(check().status, 0, 'Unmodified scratch evidence must pass');
  for (const mutation of [
    {
      name: 'stale-parts-sample', file: 'observed-hidden-focused-parts.json',
      expected: 'Stale parts sample',
      change: value => { value.sample = 'observed-hidden-before'; },
    },
    {
      name: 'untrusted-workbench-event', file: 'observed-hidden-after-runtime.json',
      expected: 'observed-hidden: unexpected trusted Space count in workbench',
      change: value => changeWorkbenchSpace(value, event => { event.trusted = false; }),
    },
    {
      name: 'non-body-workbench-target', file: 'observed-hidden-after-runtime.json',
      expected: 'observed-hidden: trusted Space target must be BODY',
      change: value => changeWorkbenchSpace(value, event => { event.target.tag = 'TEXTAREA'; }),
    },
    {
      name: 'modified-workbench-space', file: 'observed-hidden-after-runtime.json',
      expected: 'observed-hidden: trusted Space must have no shift modifier',
      change: value => changeWorkbenchSpace(value, event => { event.shift = true; }),
    },
  ]) {
    const original = readFileSync(join(source, mutation.file));
    const value = JSON.parse(original);
    mutation.change(value);
    const changed = JSON.stringify(value, null, 2);
    writeFileSync(join(scratch, mutation.file), changed);
    const result = check();
    assert.notEqual(result.status, 0, `${mutation.name}: mutant passed`);
    assert(result.stderr.includes(mutation.expected), `${mutation.name}: failed for another reason`);
    results.push({ name: mutation.name, file: mutation.file, originalSHA256: hash(original),
      mutatedSHA256: hash(changed), exitCode: result.status, rejectedFor: mutation.expected });
    writeFileSync(join(scratch, mutation.file), original);
    assert.equal(check().status, 0, `${mutation.name}: restored evidence must pass`);
    assert.equal(hash(readFileSync(join(source, mutation.file))), hash(original));
  }
  writeFileSync(join(source, 'mutation-control.json'), JSON.stringify({ controlsPassed: true, results }, null, 2));
  console.log(JSON.stringify({ controlsPassed: true, mutations: results.map(result => result.name) }));
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
