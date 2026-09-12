import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url));
const names = ['peer_lifetime.c', 'verify_peer_lifetime.py', 'verify-peer-lifetime.mjs'];
const bytes = await Promise.all(names.map(name => readFile(join(directory, name))));
const digest = value => createHash('sha256').update(value).digest('hex');
const subjects = Object.fromEntries(names.map((name, i) => [name, digest(bytes[i])]));
function run(args) {
  const result = spawnSync('python3', args, { encoding: 'utf8', timeout: 30_000 });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return result;
}
const baseline = run([join(directory, names[1])]);
assert.equal(baseline.status, 0, baseline.stderr);
const observation = JSON.parse(baseline.stdout);
assert.equal(observation.trials.length, 24);
for (const name of names.slice(0, 2)) assert.equal(observation.subjects[name], subjects[name]);
const mutations = [
  ['ignore-birth-change', 'if (valid_birth && (sec !=', 'if (valid_birth && 0 && (sec !=',
    'constructed PID reuse was not detected'],
  ['ignore-kernel-absence', 'if (zero_signal_error == ESRCH) return PEER_ENDED;',
    'if (zero_signal_error == ESRCH) return PEER_UNKNOWN;',
    'exited peer remained present/unknown'],
  ['error-proves-death',
    'if (valid_birth && zero_signal_error == 0) return PEER_PRESENT;\n    return PEER_UNKNOWN;',
    'if (valid_birth && zero_signal_error == 0) return PEER_PRESENT;\n    return PEER_ENDED;',
    'permission/observation error became retirement'],
];
const scratch = await mkdtemp(join(tmpdir(), 'modaliser-peer-controls-'));
const rejected = [];
try {
  await writeFile(join(scratch, names[1]), bytes[1]);
  const source = bytes[0].toString();
  for (const [name, oldText, newText, expectedFailure] of mutations) {
    assert.equal(source.split(oldText).length - 1, 1, name);
    await writeFile(join(scratch, names[0]), source.replace(oldText, newText));
    const result = run([join(scratch, names[1])]);
    assert.notEqual(result.status, 0, name);
    assert(result.stderr.includes(expectedFailure), result.stderr);
    assert(result.stderr.includes('AssertionError'), result.stderr);
    rejected.push({ mutation: name, expectedFailure });
  }
} finally {
  await rm(scratch, { recursive: true, force: true });
}
for (const name of names) {
  assert.equal(digest(await readFile(join(directory, name))), subjects[name], name);
}
process.stdout.write(JSON.stringify({ subjects, observation, rejectedMutations: rejected }, null, 2) + '\n');
