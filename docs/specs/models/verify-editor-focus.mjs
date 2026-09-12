import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url));
const subjects = ['editorFocusOwnership.qnt', 'editorFocusOwnership_test.qnt', 'verify-editor-focus.mjs'];
const bytes = await Promise.all(subjects.map(name => readFile(join(directory, name))));
const hashes = buffers => buffers.map((buffer, index) => ({
  path: subjects[index], sha256: createHash('sha256').update(buffer).digest('hex'),
}));
const before = hashes(bytes);
const source = bytes[0].toString();
const tests = bytes[1].toString();
const expectedTests = [...tests.matchAll(/\brun (\w+Test)\b/g)].map(match => match[1]).sort();
assert(expectedTests.length > 0, 'no named tests');

function run(args, cwd = directory) {
  const result = spawnSync('quint', args, { cwd, encoding: 'utf8', timeout: 120_000 });
  assert.ifError(result.error);
  assert.equal(result.signal, null, 'Quint was terminated');
  return { status: result.status, output: result.stdout + result.stderr };
}
function successful(args, cwd) {
  const result = run(args, cwd);
  assert.equal(result.status, 0, result.output);
  return result.output;
}
const version = successful(['--version']).trim();
successful(['typecheck', 'editorFocusOwnership_test.qnt']);
const testOutput = successful(['test', 'editorFocusOwnership_test.qnt', '--backend', 'typescript', '--max-samples', '1']);
const passed = [...testOutput.matchAll(/ok (\w+Test) passed 1 test\(s\)/g)].map(match => match[1]).sort();
assert.deepEqual(passed, expectedTests, testOutput);
process.stderr.write(`Checked ${passed.length} named ownership traces.\n`);

const witnesses = ['witnessedOffer', 'witnessedRevalidation', 'witnessedPermit',
  'witnessedEffect', 'witnessedDrain', 'witnessedLostReceipt', 'witnessedReceipt', 'witnessedRetirement'];
const simulations = [];
for (const [step, samples, required] of [
  ['step', 10000, ['witnessedOffer', 'witnessedDrain', 'witnessedLostReceipt', 'witnessedRetirement']],
  ['steadyStep', 1000, ['witnessedOffer', 'witnessedRevalidation', 'witnessedPermit', 'witnessedEffect', 'witnessedReceipt', 'witnessedRetirement']],
]) {
  const output = successful(['run', 'editorFocusOwnership.qnt', '--backend', 'typescript',
    '--step', step, '--max-samples', String(samples), '--max-steps', '60',
    '--seed', '0x56', '--invariant', 'safety', '--witnesses', ...witnesses, '--verbosity', '1']);
  assert.match(output, /\[ok\] No violation found/);
  const counts = Object.fromEntries([...output.matchAll(/(witnessed\w+) was witnessed in (\d+) trace\(s\) out of (\d+) explored/g)].map(match => {
    assert.equal(Number(match[3]), samples, output);
    return [match[1], Number(match[2])];
  }));
  assert.deepEqual(Object.keys(counts).sort(), [...witnesses].sort(), output);
  for (const witness of required) assert(counts[witness] > 0, `unreached ${step}/${witness}`);
  simulations.push({ step, samples, maxSteps: 60, seed: '0x56', witnesses: counts });
  process.stderr.write(`Sampled ${step}: ${samples} traces.\n`);
}

const mutations = [
  ['release-pending-navigation', 'not(x.navPending) and not(x.outstanding) and\n    (x.cancelled', 'not(x.outstanding) and\n    (x.cancelled', 'cannotRetirePendingNavigationTest'],
  ['release-pending-native', 'not(x.navPending) and not(x.outstanding) and\n    (x.cancelled', 'not(x.navPending) and\n    (x.cancelled', 'cannotRetirePendingNativeTest'],
  ['ignore-native-cancellation', 'not(x.nativeCancelled) and x.nativeChecks', 'x.nativeChecks', 'cannotSetAfterLocalCancelTest'],
  ['accept-stale-request', 'and request == x.active and', 'and', 'staleReceiptCannotReleaseNewOwnerTest'],
  ['accept-foreign-peer', 'peer == 1 and actor == 1 and', 'actor == 1 and', 'foreignSettlementRefusedTest'],
  ['accept-foreign-executor', 'peer == 1 and actor == 1 and', 'peer == 1 and', 'foreignSettlementRefusedTest'],
  ['forget-waiting-focus-loss', 'cancelled: x.waitingCancelled or not(x.focused)', 'cancelled: not(x.focused)', 'waitingFocusLossIsStickyTest'],
  ['keep-oldest-waiting', 'waiting: x.newest + 1,', 'waiting: if (x.waiting == 0) x.newest + 1 else x.waiting,', 'latestWaitingRequestTest'],
];
const scratch = await mkdtemp(join(tmpdir(), 'modaliser-focus-ownership-'));
const rejected = [];
try {
  await writeFile(join(scratch, 'editorFocusOwnership_test.qnt'), tests);
  for (const [name, oldText, newText, test] of mutations) {
    assert.equal(source.split(oldText).length - 1, 1, `mutation anchor ${name}`);
    await writeFile(join(scratch, 'editorFocusOwnership.qnt'), source.replace(oldText, newText));
    successful(['typecheck', 'editorFocusOwnership_test.qnt'], scratch);
    const result = run(['test', 'editorFocusOwnership_test.qnt', '--backend', 'typescript', '--max-samples', '1', '--match', `^${test}$`], scratch);
    assert.notEqual(result.status, 0, `mutation survived: ${name}`);
    assert.match(result.output, /QNT(?:508|511)/, `not an assertion failure: ${name}\n${result.output}`);
    assert(result.output.includes(`${test} failed`), result.output);
    rejected.push({ mutation: name, failingTest: test });
  }
} finally {
  await rm(scratch, { recursive: true, force: true });
}
const after = hashes(await Promise.all(subjects.map(name => readFile(join(directory, name)))));
assert.deepEqual(after, before, 'verification subjects changed during measurement');
process.stdout.write(`${JSON.stringify({ version, subjects: before, passedTests: passed, simulations, rejectedMutations: rejected }, null, 2)}\n`);
