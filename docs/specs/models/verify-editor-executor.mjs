import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url));
const subjects = ['editorExecutorLifecycle.qnt', 'editorExecutorLifecycle_test.qnt',
  'verify-editor-executor.mjs'];
const bytes = await Promise.all(subjects.map(name => readFile(join(directory, name))));
const hashes = buffers => buffers.map((buffer, index) => ({
  path: subjects[index], sha256: createHash('sha256').update(buffer).digest('hex'),
}));
const before = hashes(bytes);
const source = bytes[0].toString();
const tests = bytes[1].toString();
const expectedTests = [...tests.matchAll(/\brun (\w+Test)\b/g)].map(match => match[1]).sort();
assert(expectedTests.length > 0, 'no named lifecycle traces');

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
successful(['typecheck', subjects[1]]);
const testOutput = successful(['test', subjects[1], '--backend', 'typescript', '--max-samples', '1']);
const passed = [...testOutput.matchAll(/ok (\w+Test) passed 1 test\(s\)/g)]
  .map(match => match[1]).sort();
assert.deepEqual(passed, expectedTests, testOutput);
process.stderr.write(`Checked ${passed.length} named executor lifecycle traces.\n`);

const witnesses = ['witnessedAdmission', 'witnessedPreparation', 'witnessedFocus',
  'witnessedUncertainReturn', 'witnessedLateEffect', 'witnessedRecovery',
  'witnessedIndependentPeer', 'witnessedRetirement',
  'witnessedPeerExit', 'witnessedReclamation'];
const simulations = [];
function simulate() {
for (const [step, samples, required] of [
  ['step', 10000, ['witnessedAdmission', 'witnessedRecovery', 'witnessedRetirement',
    'witnessedPeerExit', 'witnessedReclamation']],
  ['steadyStep', 1000, ['witnessedAdmission', 'witnessedPreparation',
    'witnessedFocus', 'witnessedIndependentPeer', 'witnessedRetirement']],
  ['interruptionStep', 1000, ['witnessedPreparation', 'witnessedUncertainReturn',
    'witnessedLateEffect', 'witnessedRecovery', 'witnessedRetirement']],
]) {
  const output = successful(['run', subjects[0], '--backend', 'typescript',
    '--step', step, '--max-samples', String(samples), '--max-steps', '100',
    '--seed', '0x60', '--invariant', 'safety', '--witnesses', ...witnesses, '--verbosity', '1']);
  assert.match(output, /\[ok\] No violation found/);
  const counts = Object.fromEntries([...output.matchAll(
    /(witnessed\w+) was witnessed in (\d+) trace\(s\) out of (\d+) explored/g,
  )].map(match => {
    assert.equal(Number(match[3]), samples, output);
    return [match[1], Number(match[2])];
  }));
  assert.deepEqual(Object.keys(counts).sort(), [...witnesses].sort(), output);
  for (const witness of required) assert(counts[witness] > 0, `unreached ${step}/${witness}`);
  simulations.push({ step, samples, maxSteps: 100, seed: '0x60', witnesses: counts });
  process.stderr.write(`Sampled ${step}: ${samples} lifecycle traces.\n`);
}
}

const mutations = [
  ['wait-for-done-globally', 'x.slot == 0 and x.diskSlot == 0 and',
    'x.jobs.keys().forall(id => not(x.jobs.get(id).stored) or x.jobs.get(id).accepted) and x.slot == 0 and x.diskSlot == 0 and',
    'lostDoneDoesNotBlockOtherPeerTest'],
  ['cancel-unrelated-on-busy', 'else { ...x, reply: Busy }',
    'else { ...x, reply: Busy, jobs: x.jobs.keys().mapBy(id => { ...x.jobs.get(id), peerCancelled: true }) }',
    'busyDoesNotCancelUnrelatedSelectionTest'],
  ['forget-journal-on-restart', 'executor: s.executor + 1, slot: s.diskSlot',
    'executor: s.executor + 1, slot: 0, diskSlot: 0',
    'unarmedCrashRecoveryKeepsOriginalTupleTest'],
  ['death-settles-issued-effects', '{ ...j, pending: NoCall, cancelled: true }',
    '{ ...j, pending: NoCall, cancelled: true, armed: NoCall, debt: false }',
    'pendingEffectOutlivesExecutorTest'],
  ['timeout-settles-issued-effects', '...j, pending: NoCall, cancelled: true, peerCancelled: true',
    '...j, pending: NoCall, armed: NoCall, debt: false, cancelled: true, peerCancelled: true',
    'timeoutReturnDoesNotSettleEffectTest'],
  ['ignore-native-quiescence', 'and quiet(x, id) and', 'and',
    'expiryCannotReleasePendingPreparationTest'],
  ['ignore-observed-cancel', 'not(j.retired) and not(j.cancelled)', 'not(j.retired)',
    'observedCancellationPreventsWriteTest'],
  ['accept-foreign-executor', 'j.executor == actor and p.generation == generation and',
    'p.generation == generation and', 'foreignReceiptRefusedTest'],
  ['evict-live-record', 's.records.contains(id), canReclaim(s, id),',
    's.records.contains(id),', 'cannotEvictUnsettledRecordTest'],
  ['unbounded-receipt-bookkeeping', 'x.records.size() < 2 and x.next < requestBound',
    'x.next < requestBound',
    'boundedReceiptCapacityTest'],
  ['reuse-pre-issue-certificate', 'pending: j.armed, debt: true, certified: false',
    'pending: j.armed, debt: true', 'certificateBeforeIssueDoesNotCoverLaterEffectTest'],
  ['repeat-offer', `not(s.jobs.get(id).command), not(s.jobs.get(id).peerCancelled),
    not(s.jobs.get(id).offered),`,
    'not(s.jobs.get(id).command), not(s.jobs.get(id).peerCancelled),',
    'cannotRepeatOfferTest'],
  ['release-without-durable-receipt', 'retired: true, stored: true,',
    'retired: true, stored: false,', 'nativeReleaseRetainsReceiptTest'],
  ['assume-synchronous-retirement-knowledge',
    `not(s.jobs.get(id).command), not(s.jobs.get(id).peerCancelled),
    not(s.jobs.get(id).offered),`,
    `not(s.jobs.get(id).command), not(s.jobs.get(id).peerCancelled),
    not(s.jobs.get(id).offered), not(s.jobs.get(id).retired),`,
    'lateOfferAfterEarlyNativeRetirementTest'],
  ['new-address-proves-death', 'x.endedPeers.contains((j.peer, j.generation)) and',
    'x.peers.get(j.peer).generation != j.generation and',
    'replacementAddressIsNotRetirementTest'],
  ['skip-request-sweep', 'val x = swept(s)', 'val x = s',
    'fullTableReclaimsDeadBeforeRefusalTest'],
  ['ignore-probe-failure', 'not(x.unknownPeers.contains((j.peer, j.generation)))',
    'true', 'unknownProbeRetainsFullTableTest'],
  ['sweep-uncertain-native', 'j.stored and (j.accepted or\n      (x.endedPeers',
    '(j.accepted or\n      (x.endedPeers', 'peerExitDoesNotSettleEffectTest'],
  ['request-dead-current-address',
    'not(x.endedPeers.contains((peer, x.peers.get(peer).generation))) and',
    '', 'deadCurrentAddressIsRefusedTest'],
];
const scratch = await mkdtemp(join(tmpdir(), 'modaliser-executor-lifecycle-'));
const rejected = [];
try {
  await writeFile(join(scratch, subjects[1]), tests);
  for (const [name, oldText, newText, test] of mutations) {
    assert.equal(source.split(oldText).length - 1, 1, `mutation anchor ${name}`);
    await writeFile(join(scratch, subjects[0]), source.replace(oldText, newText));
    successful(['typecheck', subjects[1]], scratch);
    const result = run(['test', subjects[1], '--backend', 'typescript',
      '--max-samples', '1', '--match', `^${test}$`], scratch);
    assert.notEqual(result.status, 0, `mutation survived: ${name}`);
    assert.match(result.output, /QNT(?:508|511)/, `not an assertion failure: ${name}\n${result.output}`);
    assert(result.output.includes(`${test} failed`), result.output);
    rejected.push({ mutation: name, failingTest: test });
  }
} finally {
  await rm(scratch, { recursive: true, force: true });
}
simulate();
const after = hashes(await Promise.all(subjects.map(name => readFile(join(directory, name)))));
assert.deepEqual(after, before, 'verification subjects changed during measurement');
process.stdout.write(`${JSON.stringify({
  version, subjects: before, passedTests: passed, simulations, rejectedMutations: rejected,
}, null, 2)}\n`);
