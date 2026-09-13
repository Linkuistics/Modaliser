// Node-only measurement harness. Each variant runs from temporary test sources;
// the owner, fixture, checker, package inputs and dependency sources stay frozen.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../..');
assert(process.argv.slice(2).every(arg => arg === '--red'), 'only --red is supported');
const red = process.argv.includes('--red');
const owner = readFileSync(join(here, 'HostAdmission.swift'), 'utf8');
const fixture = readFileSync(join(here, 'HostAdmissionTests.swift'), 'utf8');
const generated = ['HostAdmission.swift', 'HostAdmissionTests.swift']
  .map(name => join(repo, 'Tests/ModaliserTests', 'K125' + name));
for (const path of generated) assert(!existsSync(path), 'refusing to replace an existing file: ' + path);
const hash = value => createHash('sha256').update(value).digest('hex');
const digest = path => hash(readFileSync(path));

function files(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap(entry => {
    if (entry.name === '.git' || entry.name === '.build') return [];
    const name = join(path, entry.name);
    if (generated.includes(name)) return [];
    if (entry.isDirectory()) return files(name);
    if (entry.isFile()) return [[relative(repo, name), digest(name)]];
    if (entry.isSymbolicLink()) return [[relative(repo, name), { link: readlinkSync(name), sha256: digest(name) }]];
    assert.fail('unsupported input file: ' + name);
  });
}

function inventory() {
  const subjects = [
    ...['Sources/Modaliser', 'Tests/ModaliserTests', '.build/checkouts'].flatMap(name => files(join(repo, name))),
    ...['Package.swift', 'Package.resolved', '.build/workspace-state.json']
      .map(name => [name, digest(join(repo, name))]),
    ...['HostAdmission.swift', 'HostAdmissionTests.swift', 'empty-owner.swift', 'check.mjs']
      .map(name => [relative(repo, join(here, name)), digest(join(here, name))]),
  ];
  return Object.fromEntries(subjects.sort(([a], [b]) => a.localeCompare(b)));
}

function replaceOnce(source, from, to) {
  assert.equal(source.split(from).length, 2, 'mutation must match exactly once: ' + from);
  return source.replace(from, to);
}

const testNames = [
  'schemeAdmissionPrecedesQueuedWork',
  'reentrantCancellationKeepsTheNewestSelection',
  'nativeReturnOutlivesRunnerReturn',
  'focusLossCancelsWaitingFromAdmission',
  'focusCallEntersSynchronouslyAndFailsOnce',
  'disposalRetainsEnteredNativeWork',
  'blockingWorkerLeavesSchemeAndAdmissionAvailable',
  'cancellationSignalInheritsTheSchemeFence',
  'cancellationCaptureLivesUntilNativeRetirement',
  'repeatedRowHasANewLifetime',
];
const [admission, reentrant, nativeReturn, focusLoss, singleCall, , , , capture, repeated] = testNames;
const variants = red ? [{
  name: 'red', source: readFileSync(join(here, 'empty-owner.swift'), 'utf8'),
  target: admission, assertion: 'admission schedules the active worker synchronously',
}] : [
  { name: 'baseline', source: owner },
  {
    name: 'unbounded-active-work', target: admission, control: singleCall,
    assertion: 'waiting rows allocate no queued worker',
    source: replaceOnce(owner, `            if let active {
                cancel(active, &effects)
            } else {
                waiting = nil
                launch(request, &effects)
            }`, `            if let active { cancel(active, &effects) }
            waiting = nil
            launch(request, &effects)`),
  },
  {
    name: 'early-native-retirement', target: nativeReturn, control: singleCall,
    assertion: 'pending native call retains the active slot',
    source: replaceOnce(owner, 'request.runnerReturned && !request.nativePending', 'request.runnerReturned'),
  },
  {
    name: 'cancel-closed-drain', target: nativeReturn, control: reentrant,
    assertion: 'cancellation stays live after runner return',
    source: replaceOnce(owner, '(!request.closed || active === request)', '!request.closed'),
  },
  {
    name: 'ignore-waiting-focus-loss', target: focusLoss, control: reentrant,
    assertion: 'focus loss consumes the waiting selection',
    source: replaceOnce(owner, `    func focusLost() {
        change { effects in
            if let active { cancel(active, &effects) }
            if let waiting { cancel(waiting, &effects) }
        }
    }`, `    func focusLost() {
        change { effects in
            if let active { cancel(active, &effects) }
        }
    }`),
  },
  {
    name: 'permit-second-native-call', target: singleCall, control: focusLoss,
    assertion: 'second native call entered',
    source: replaceOnce(owner, 'isCurrent(request) && !request.dispatched', 'isCurrent(request)'),
  },
  {
    name: 'lose-late-cancellation', target: repeated, control: reentrant,
    assertion: 'late registration receives the existing cancellation',
    source: replaceOnce(owner, `                    if request.cancelled {
                        effects.append(callback)`, `                    if request.cancelled {
                        // Mutant: ignore an already-delivered cancellation.`),
  },
  {
    name: 'hold-capture-after-return', target: capture, control: singleCall,
    assertion: 'full retirement releases the cancellation capture',
    source: replaceOnce(owner, `            request.cancellation = nil
            effects.append { withExtendedLifetime(callback) {} }`, `            // Mutant: retain the callback on the retired request.
            effects.append { withExtendedLifetime(callback) {} }`),
  },
];

const before = inventory();
const inventoryHash = value => hash(JSON.stringify(value));
const toolchain = spawnSync('swift', ['--version'], { encoding: 'utf8' });
assert.equal(toolchain.status, 0);
const runs = [];
try {
  for (const variant of variants) {
    const subjectsBefore = inventory();
    assert.deepEqual(subjectsBefore, before, 'inputs changed before measurement');
    const expectedGenerated = [variant.source, fixture].map(hash);
    for (const [index, path] of generated.entries()) {
      writeFileSync(path, [variant.source, fixture][index], { flag: 'wx' });
    }
    try {
      const selected = variant.target ? [variant.target, variant.control].filter(Boolean) : testNames;
      const filter = variant.target ? `NativeHostAdmissionTests.(${selected.join('|')})` : 'NativeHostAdmissionTests';
      const args = ['test', '--disable-automatic-resolution', '--filter', filter];
      const generatedBefore = generated.map(digest);
      assert.deepEqual(generatedBefore, expectedGenerated);
      const result = spawnSync('swift', args, { cwd: repo, encoding: 'utf8', timeout: 600000, maxBuffer: 32 * 1024 * 1024 });
      const output = (result.stdout ?? '') + (result.stderr ?? '');
      writeFileSync(join(here, variant.name + '.log'), output);
      const started = [...output.matchAll(/Test (\w+)\(\) started\./g)].map(match => match[1]);
      const passed = [...output.matchAll(/Test (\w+)\(\) passed after/g)].map(match => match[1]);
      const failed = [...output.matchAll(/Test (\w+)\(\) failed after/g)].map(match => match[1]);
      const generatedAfter = generated.map(digest);
      const subjectsAfter = inventory();
      runs.push({ name: variant.name, target: variant.target ?? null, control: variant.control ?? null,
        assertion: variant.assertion ?? null, args, status: result.status, signal: result.signal,
        error: result.error?.message ?? null, started, passed, failed,
        subjectsBefore: inventoryHash(subjectsBefore), subjectsAfter: inventoryHash(subjectsAfter),
        generatedBefore, generatedAfter });
      assert.deepEqual(generatedAfter, generatedBefore, 'compiled subjects changed during measurement');
      assert.deepEqual(subjectsAfter, subjectsBefore, 'inputs changed during measurement');
      assert.equal(result.signal, null, 'a killed test process is not evidence');
      assert.equal(result.error, undefined, 'a timeout or launch error is not evidence');
      assert.deepEqual(started.sort(), [...selected].sort(), 'exact intended test set must run');
      if (variant.target) {
        assert.notEqual(result.status, 0, 'mutant must fail');
        assert.deepEqual(failed, [variant.target], 'only the intended behavioral test must fail');
        assert(output.includes(variant.assertion), 'intended assertion must identify the failure');
        assert.deepEqual(passed, variant.control ? [variant.control] : [], 'independent control must pass');
      } else {
        assert.equal(result.status, 0, output);
        assert.deepEqual(passed.sort(), [...testNames].sort());
        assert.deepEqual(failed, []);
      }
      console.log(variant.name + ': ' + (variant.target ? 'intended failure observed' : '10 tests passed'));
    } finally {
      for (const [index, path] of generated.entries()) {
        if (existsSync(path)) {
          assert.equal(digest(path), expectedGenerated[index], 'temporary subject changed; preserving it: ' + path);
          rmSync(path);
        }
      }
    }
  }
} finally {
  const after = inventory();
  writeFileSync(join(here, red ? 'red.json' : 'verification.json'), JSON.stringify({
    toolchain: toolchain.stdout.trim(), node: process.version, subjects: before,
    subjectsBefore: inventoryHash(before), subjectsAfter: inventoryHash(after),
    generatedPaths: generated.map(path => relative(repo, path)), runs,
  }, null, 2) + '\n');
  assert.deepEqual(after, before, 'source subjects changed during verification');
}
console.log('Original inputs unchanged; temporary sources removed.');
