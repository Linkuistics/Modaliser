import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url));
const subjects = ['editorOpeningRetirement.qnt', 'editorOpeningRetirement_test.qnt',
  'verify-editor-opening.mjs'];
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
const testArgs = ['test', subjects[1], '--backend', 'typescript', '--max-samples', '1', '--seed', '0x70'];
const testOutput = successful(testArgs);
const passed = output => [...output.matchAll(/ok (\w+Test) passed 1 test\(s\)/g)]
  .map(match => match[1]).sort();
assert.deepEqual(passed(testOutput), expected, testOutput);
process.stderr.write(`Checked ${expected.length} opening traces.\n`);

const mutations = [
  ['live-no-send-receipt',
    'if (j.owner == x.executor) j.attachIssued else x.excluded.contains(j.owner)',
    'if (j.owner == x.executor) true else x.excluded.contains(j.owner)',
    'liveFullNoSendCannotChooseReceiptTest'],
  ['begin-before-reservation', 'canSend(s, id), s.jobs.get(id).disk == Partial,',
    'canSend(s, id),', 'reserveBeforeBeginTest'],
  ['late-send-after-cancel', 'not(x.jobs.get(id).cancelled) and not(x.jobs.get(id).closed)',
    'not(x.jobs.get(id).closed)', 'cancellationFencesAttachmentTest'],
  ['attach-before-tuple-commit', 'canSend(s, id), s.jobs.get(id).disk == Full,',
    'canSend(s, id),', 'attachmentNeedsDurableTupleTest'],
  ['retire-over-pending-storage', 'x.active == id and j.held and journalIdle(x) and',
    'x.active == id and j.held and', 'pendingTupleWriteCannotRetireTest'],
  ['retire-issued-attachment', 'if (j.owner == x.executor) not(j.attachIssued)',
    'if (j.owner == x.executor) true', 'issuedAttachmentCannotRetireLocallyTest'],
  ['recover-volatile-no-send-witness', 'else x.excluded.contains(j.owner) and j.disk == Partial',
    'else x.excluded.contains(j.owner) and not(j.attachIssued)', 'fullTupleCrashCannotRecoverLiveWitnessTest'],
  ['release-before-retirement-commit', 's\' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), pending: RetireLocal }) }',
    's\' = { ...s, active: 0, jobs: s.jobs.set(id, { ...s.jobs.get(id), pending: RetireLocal }) }',
    'retirementMustCommitBeforeReleaseTest'],
  ['reclaim-before-commit', 's\' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), pending: Reclaim }) }',
    's\' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), held: false, pending: Reclaim }) }',
    'reclaimMustCommitBeforeCapacityReuseTest'],
  ['foreign-receipt-owner', 's.jobs.get(id).owner == originalOwner,',
    'true,', 'successorIdentityIsForeignReceiptTest'],
  ['ignore-capacity', 'journalIdle(x) and capacity(x) < 2 and x.next < 3',
    'journalIdle(x) and x.next < 3', 'boundedCapacityIncludesLocalRetirementsTest'],
  ['restart-over-pending-write', 's.excluded.contains(s.executor), journalIdle(s), s.executor < 3,',
    's.excluded.contains(s.executor), s.executor < 3,', 'pendingReserveBlocksRestartTest'],
  ['navigate-before-attachment', 's.jobs.get(id).attached, not(s.jobs.get(id).peerCancelled),',
    's.jobs.get(id).accepted, not(s.jobs.get(id).peerCancelled),', 'noNavigationBeforeAttachmentTest'],
];
const scratch = await mkdtemp(join(tmpdir(), 'editor-opening-controls-'));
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
    assert.match(result.output, /Error \[QNT(?:508|511)\]/, result.output);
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
  ['step', 5000, ['witnessedLateReserve', 'witnessedLocalRetirement', 'witnessedReclamation', 'witnessedRestartWithRetirement']],
  ['steadyStep', 1000, ['witnessedAttachment', 'witnessedReceipt']],
]) {
  const output = successful(['run', subjects[0], '--backend', 'typescript', '--step', step,
    '--max-samples', String(samples), '--max-steps', '80', '--seed', '0x70',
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
  simulations.push({ step, samples, maxSteps: 80, seed: '0x70', witnesses: counts });
  process.stderr.write(`Sampled ${samples} ${step} traces.\n`);
}
const after = digest(await Promise.all(subjects.map(name => readFile(join(directory, name)))));
assert.deepEqual(after, before, 'subjects changed during verification');
const report = { quint: version, subjects: before, tests: expected, mutations: controls, simulations,
  limits: 'Sampled finite abstraction; no queue composition, native effects, process witness, damaged storage or platform durability proof.' };
await writeFile(join(directory, 'editor-opening-verification.json'), `${JSON.stringify(report, null, 2)}\n`);
process.stderr.write('Opening verification and input integrity passed.\n');
