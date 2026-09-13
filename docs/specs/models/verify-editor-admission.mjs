import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url));
const subjects = ['editorAdmissionRecovery.qnt', 'editorAdmissionRecovery_test.qnt',
  'verify-editor-admission.mjs'];
const buffers = await Promise.all(subjects.map(name => readFile(join(directory, name))));
const digest = bytes => bytes.map((buffer, index) => ({
  path: subjects[index], sha256: createHash('sha256').update(buffer).digest('hex'),
}));
const before = digest(buffers);
const source = buffers[0].toString();
const tests = buffers[1].toString();
const expected = [...tests.matchAll(/\brun (\w+Test)\b/g)].map(match => match[1]).sort();
assert(expected.length > 0);
function run(args, cwd = directory) {
  const result = spawnSync('quint', args, { cwd, encoding: 'utf8', timeout: 60_000 });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return { status: result.status, output: result.stdout + result.stderr };
}
function successful(args, cwd) {
  const result = run(args, cwd);
  assert.equal(result.status, 0, result.output);
  return result.output;
}
const version = successful(['--version']).trim();
successful(['typecheck', subjects[1]]);
const testArgs = ['test', subjects[1], '--backend', 'typescript', '--max-samples', '1', '--seed', '0x73'];
const testOutput = successful(testArgs);
const passed = output => [...output.matchAll(/ok (\w+Test) passed 1 test\(s\)/g)]
  .map(match => match[1]).sort();
assert.deepEqual(passed(testOutput), expected, testOutput);
process.stderr.write(`Checked ${expected.length} admission traces.\n`);

const mutations = [
  ["accept-unattached-focus-receipt", "x.jobs.get(k).phase != UnattachedRetired or payload == 1",
    "true", "unattachedFocusReceiptRefusedTest"],
  ["admit-waiter-before-old-active-recovery","x.jobs.get(x.active).owner == x.executor and","true and","recoveryPrecedesNewWaiterTest"],
  ["recover-active-before-waiter-reclamation","recoveryWaitersCleared(x, j.owner)","true","recoveryWaiterMustBeReclaimedFirstTest"],
  [
    "live-no-send-receipt",
    "if (j.owner == x.executor) j.sentAttach else x.excluded.contains(j.owner)",
    "if (j.owner == x.executor) true else x.excluded.contains(j.owner)",
    "fullActiveLiveMustRetireLocallyTest"
  ],
  [
    "forget-waiter-no-attachment-evidence",
    "j.disk == Partial or j.role == Waiter",
    "j.disk == Partial",
    "waiterNeverReleasesArmedOwnerTest"
  ],
  [
    "recover-live-witness-from-full-active",
    "j.disk == Partial or j.role == Waiter",
    "j.disk == Partial or j.disk == Full",
    "fullActiveCrashCannotUseNoSendTest"
  ],
  [
    "waiter-retirement-releases-active",
    "terminal and x.active == k",
    "terminal",
    "waiterNeverReleasesArmedOwnerTest"
  ],
  [
    "omit-retained-tuples",
    "keep: retained(s)",
    "keep: Set()",
    "retainedActiveSurvivesWaiterReplacementTest"
  ],
  [
    "reject-first-retired-receipt",
    "x.jobs.get(k).outcome == 0 or x.jobs.get(k).outcome == payload",
    "x.jobs.get(k).outcome == payload",
    "firstRecoveredReceiptAfterEOFTest"
  ],
  [
    "accept-conflicting-history",
    "x.historyOutcome == payload",
    "true",
    "conflictingReceiptRefusedTest"
  ],
  [
    "accept-foreign-owner",
    "x.jobs.get(k).owner == owner and (",
    "true and (",
    "foreignReceiptRefusedTest"
  ],
  [
    "accept-unknown-tuple",
    "x.jobs.get(k).owner == owner and (",
    "x.jobs.get(k).owner == owner or (",
    "unknownReceiptRefusedTest"
  ],
  [
    "delete-without-ack",
    "s.jobs.get(k).disk == Receipt and s.jobs.get(k).ack",
    "s.jobs.get(k).disk == Receipt",
    "unacknowledgedReceiptCannotDeleteTest"
  ],
  [
    "promote-before-receipt-reclamation",
    "x.waiter == k and x.active == 0 and not(unresolved(x))",
    "x.waiter == k and x.active == 0",
    "promotionCannotOvertakeReceiptDeletionTest"
  ],
  [
    "attach-before-promotion-commit",
    "sending(s, k), s.active == k, s.jobs.get(k).role == Active,\n    s.jobs.get(k).disk == Full, idle(s), not(s.jobs.get(k).sentAttach)",
    "sending(s, k), s.jobs.get(k).disk == Full, not(s.jobs.get(k).sentAttach)",
    "promotionMustCommitBeforeAttachTest"
  ],
  [
    "stale-begin-applies-retention",
    "x.streams.contains(k) and k > x.lastBegin and",
    "x.streams.contains(k) and",
    "delayedOlderBeginCannotEvictNewFullTest"
  ],
  [
    "late-drain-overwrites-history",
    "val remember = done and k > x.history",
    "val remember = done",
    "lateOldDrainCannotEvictNewReceiptTest"
  ],
  [
    "late-first-receipt-overwrites-history",
    "val remember = not(drain) and k > x.history",
    "val remember = not(drain)",
    "lateFirstReceiptCannotEvictNewReceiptTest"
  ],
  [
    "retire-over-pending-bind",
    "x.alive and idle(x) and j.held and j.stopped and j.joined and",
    "x.alive and j.held and j.stopped and j.joined and",
    "pendingBindCannotRetireTest"
  ],
  [
    "retire-uncertified-effect",
    "(j.disk != Armed or j.effectDone) and",
    "true and",
    "armedOwnerNeedsCompletionTest"
  ],
  [
    "ignore-capacity",
    "capacity(x) < 2 and",
    "true and",
    "capacityIncludesLocalRetiredTest"
  ],
  [
    "ignore-stream-bound",
    "x.streams.size() < 2 and",
    "true and",
    "streamsRemainUntilPeerDrainTest"
  ],
  [
    "release-on-retirement-start",
    "s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), write: RetireLocal }) }",
    "s' = { ...s, active: 0, jobs: s.jobs.set(k, { ...s.jobs.get(k), write: RetireLocal }) }",
    "retirementCommitPrecedesReleaseTest"
  ],
  [
    "reclaim-on-delete-start",
    "s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), write: Delete }) }",
    "s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), held: false, write: Delete }) }",
    "deletionCommitPrecedesReuseTest"
  ]
];
const scratch = await mkdtemp(join(tmpdir(), 'editor-admission-controls-'));
const controls = [];
try {
  await writeFile(join(scratch, subjects[1]), tests);
  for (const [name, from, to, target] of mutations) {
    assert.equal(source.split(from).length - 1, 1, `ambiguous mutation ${name}`);
    await writeFile(join(scratch, subjects[0]), source.replace(from, to));
    successful(['typecheck', subjects[1]], scratch);
    const result = run(testArgs, scratch);
    assert.notEqual(result.status, 0, `${name} survived`);
    assert.doesNotMatch(result.output, /QNT(?:000|1\d\d|2\d\d|502)/, result.output);
    const failures = [...result.output.matchAll(/\d+\) (\w+Test) failed after 1 test\(s\)/g)]
      .map(match => match[1]).sort();
    assert(failures.includes(target), `${name} missed ${target}: ${result.output}`);
    assert.match(result.output, /Error \[QNT(?:508|511|513)\]/, result.output);
    assert.deepEqual([...passed(result.output), ...failures].sort(), expected, result.output);
    controls.push({ name, target, failures, passed: passed(result.output) });
    process.stderr.write(`Rejected ${name} at ${target}.\n`);
  }
} finally {
  await rm(scratch, { recursive: true, force: true });
}
const witnesses = [...source.matchAll(/val (witnessed\w+)\s*=/g)].map(match => match[1]);
assert(witnesses.length > 0);
const simulations = [];
for (const [step, samples, required] of [
  ['step', 1000, ['witnessedRequest', 'witnessedWaiter', 'witnessedLiveLocal', 'witnessedRecoveredLocal']],
  ['progressStep', 1000, ['witnessedWaiter', 'witnessedPromotion', 'witnessedReceipt', 'witnessedDeletion', 'witnessedArmed']],
]) {
  const output = successful(['run', subjects[0], '--backend', 'typescript', '--step', step,
    '--max-samples', String(samples), '--max-steps', '100', '--seed', '0x73',
    '--invariant', 'safety', '--witnesses', ...witnesses, '--verbosity', '1']);
  assert.match(output, /\[ok\] No violation found/);
  const counts = Object.fromEntries([...output.matchAll(
    /(witnessed\w+) was witnessed in (\d+) trace\(s\) out of (\d+) explored/g,
  )].map(match => {
    assert.equal(Number(match[3]), samples);
    return [match[1], Number(match[2])];
  }));
  assert.deepEqual(Object.keys(counts).sort(), [...witnesses].sort(), output);
  for (const name of required) assert(counts[name] > 0, `unreached ${step}/${name}`);
  simulations.push({ step, samples, maxSteps: 100, seed: '0x73', witnesses: counts });
  process.stderr.write(`Sampled ${samples} ${step} traces.\n`);
}
const after = digest(await Promise.all(subjects.map(name => readFile(join(directory, name)))));
assert.deepEqual(after, before, 'subjects changed during verification');
const report = { quint: version, subjects: before, tests: expected, mutations: controls, simulations,
  limits: 'Sampled one-peer admission/receiver composition, conditional journal and effect-completion events. No full worker/wire composition, physical slot reuse, process witness, damaged storage, cross-boot or platform durability proof.' };
await writeFile(join(directory, 'editor-admission-verification.json'), `${JSON.stringify(report, null, 2)}\n`);
process.stderr.write('Admission verification and input integrity passed.\n');
