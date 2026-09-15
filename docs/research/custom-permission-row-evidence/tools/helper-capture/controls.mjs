import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = dirname(fileURLToPath(import.meta.url));
const identity = { path: '/Applications/Modaliser.app', bundleID: 'test.modaliser', requirement: 'test requirement', sha256: 'a'.repeat(64) };
const lines = path => existsSync(path) ? readFileSync(path, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });

export function launch(root, scenario, launcher = join(source, 'helper.mjs')) {
  mkdirSync(root);
  write(join(root, 'scenario.json'), { identity, ...scenario });
  const config = { identity, nativeExecutable: '/inert/SettingsAX', codePID: 7, settingsPID: 8,
    binding: { rowRole: 'AXRow', parentRoles: ['AXGroup', 'AXScrollArea'], confirmation: scenario.confirmation ?? false,
      later: scenario.later ?? false, pickerTitle: 'Choose', confirmationTitle: 'Remove', laterTitle: 'Later' } };
  write(join(root, 'config.json'), config);
  const command = [process.execPath, '--import', join(source, 'preload.mjs'), launcher, scenario.mode, join(root, 'config.json'), join(root, 'output')];
  const run = spawnSync(command[0], command.slice(1), { encoding: 'utf8', env: { HELPER_CONTROL_ROOT: root }, timeout: 20000 });
  write(join(root, 'launch.json'), { command, status: run.status, signal: run.signal, stdout: run.stdout, stderr: run.stderr, error: run.error?.message });
  assert.equal(run.signal, null, 'launcher must finish');
  const result = JSON.parse(readFileSync(join(root, 'output/result.json')));
  const cli = JSON.parse(result.completed ? run.stdout : run.stderr);
  assert.equal(cli.evidenceComplete, result.evidenceComplete, 'CLI and receipt agree');
  assert.equal(cli.completed, result.completed);
  assert.deepEqual(cli.nativeCalls, result.nativeCalls);
  assert.equal(result.nativeAdmission, false); assert.equal(result.nativeQualification, false);
  return { status: run.status, result, journal: lines(join(root, 'output/journal.jsonl')),
    boundary: lines(join(root, 'boundary.jsonl')), requests: lines(join(root, 'requests.jsonl')) };
}

export function verifyCase(observed, { capture = 'success', mode, expectedActions, prefix = 'success', confirmation = false, later = false }) {
  const failures = observed.journal.filter(x => x.phase === 'capture-failed');
  const captures = observed.boundary.filter(x => x.kind === 'capture');
  const expectedCaptures = mode === 'remove' ? (confirmation && prefix === 'success' ? 2 : 1)
    : later && ['add', 'off', 'on'].includes(mode) && prefix === 'success' ? 1 : 0;
  assert.equal(captures.length, expectedCaptures, 'declared semantic captures must execute');
  assert.equal(observed.result.completed, prefix === 'success');
  assert.equal(observed.status, prefix === 'success' ? 0 : 1);
  const failedCapture = captures.length > 0 && capture !== 'success';
  assert.equal(observed.result.evidenceComplete, prefix === 'success' && !failedCapture);
  assert.equal(failures.length, failedCapture ? captures.length : 0, 'successful capture must not throw');
  assert.deepEqual(failures.map(x => x.error), Array.from({ length: failedCapture ? captures.length : 0 },
    () => capture === 'throw' ? 'inert spawn throw' : 'screen capture failed'));
  const captureReturns = observed.journal.filter(x => x.phase === 'capture-return');
  assert.equal(captureReturns.length, capture === 'throw' ? 0 : captures.length);
  for (const returned of captureReturns) {
    assert.equal(returned.status, capture === 'success' ? 0 : capture === 'failure' ? 1 : null);
    if (capture === 'missing') assert.match(returned.error, /ENOENT/);
  }
  if (capture === 'success') for (const call of captures) {
    assert.equal(readFileSync(call.request[1], 'utf8'), 'INERT CAPTURE: not a PNG\n');
  }
  assert.deepEqual(observed.boundary.filter(x => x.controller).map(x => x.mode), [mode], 'k213 controller runs the CLI mode');
  assert(observed.boundary.filter(x => x.kind && x.request?.operation !== 'clock').every(x => x.controllerMode === mode));
  const actions = observed.requests.filter(x => ['press', 'select'].includes(x.operation));
  assert.deepEqual(actions.map(x => x.target.label ?? x.target.identifier ?? x.target.url), expectedActions);
  const schedule = observed.journal.filter(x => x.phase === 'capture-enter' || x.phase === 'action-enter')
    .map(x => x.phase === 'capture-enter' ? 'capture' : x.id);
  const expectedSchedule = mode === 'remove'
    ? prefix !== 'success' ? ['capture', 'row']
      : confirmation ? ['capture', 'row', 'remove', 'capture', 'confirmation'] : ['capture', 'row', 'remove']
    : mode === 'add' ? ['add', 'applications', 'file', 'open', 'toggle', ...(later ? ['capture', 'later'] : [])]
      : ['off', 'on'].includes(mode) ? ['toggle', ...(later && prefix === 'success' ? ['capture', 'later'] : [])] : [];
  assert.deepEqual(schedule, expectedSchedule, 'declared capture/action order');
  assert.equal(observed.result.nativeCalls.length, actions.length, 'only native mutations produce prefix classifications');
  const classification = { success: 'returned-success', refused: 'refused-before-entry', entered: 'entered-without-return',
    error: 'returned-error', 'process-failed': 'returned-success-process-failed', malformed: 'indeterminate-prefix' }[prefix];
  assert(observed.result.nativeCalls.every(x => x.classification === classification));
  assert.deepEqual(observed.result.nativeCalls.map(x => [x.sequence, x.operation]),
    observed.journal.filter(x => x.phase === 'native-launch' && ['press', 'select'].includes(x.request.operation))
      .map(x => [x.sequence, x.request.operation]));
  return { mode, completed: observed.result.completed, evidenceComplete: observed.result.evidenceComplete,
    status: observed.status, captures: captures.length, captureFailures: failures.map(x => x.error),
    actions: expectedActions, nativeClassifications: observed.result.nativeCalls.map(x => x.classification), controller: 'k213' };
}
