import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, mkdtempSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { launch, verifyCase } from './controls.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function files(root) {
  return readdirSync(root).sort().flatMap(name => {
    const path = join(root, name), info = lstatSync(path);
    assert(!info.isSymbolicLink(), `unexpected symlink: ${path}`);
    return info.isDirectory() ? files(path) : [path];
  });
}
function inputs() {
  const paths = [...files(source), process.execPath,
    ...['helper.mjs', 'settings-helper.mjs', 'native-receipt.mjs', 'helper-result.json'].map(p => join(tools, p)),
    ...files(join(tools, 'composition')), ...files(join(tools, 'composition-k213')),
    ...files(join(tools, 'native-guards-k212'))];
  return Object.fromEntries(paths.sort().map(path => [path, sha(path)]));
}
const outputs = root => Object.fromEntries(files(root).filter(p => p !== join(root, 'result.json')).map(p => [relative(root, p), sha(p)]));

function exercise(root) {
  const cases = [];
  const run = (name, scenario) => {
    const observed = launch(join(root, name), scenario);
    cases.push({ name, ...verifyCase(observed, scenario) });
    return observed;
  };
  for (const capture of ['success', 'failure', 'signal', 'missing', 'throw']) {
    run(`remove-${capture}`, { mode: 'remove', capture, expectedActions: ['file:///Applications/Modaliser.app', 'Remove'] });
    run(`confirmation-${capture}`, { mode: 'remove', capture, confirmation: true,
      expectedActions: ['file:///Applications/Modaliser.app', 'Remove', 'Remove'] });
    run(`add-later-${capture}`, { mode: 'add', capture, later: true,
      expectedActions: ['Add', 'file:///Applications', 'file:///Applications/Modaliser.app', 'Open', 'Modaliser_Toggle', 'Later'] });
  }
  for (const mode of ['inspect', 'absent', 'off', 'on']) {
    run(mode, { mode, expectedActions: ['off', 'on'].includes(mode) ? ['Modaliser_Toggle'] : [] });
  }
  for (const prefix of ['refused', 'entered', 'error', 'process-failed', 'malformed']) {
    run(`prefix-${prefix}`, { mode: 'remove', prefix, expectedActions: ['file:///Applications/Modaliser.app'] });
    run(`press-prefix-${prefix}`, { mode: 'off', prefix, expectedActions: ['Modaliser_Toggle'] });
  }
  // Original entire launcher, unchanged: each expected failure is observable.
  for (const capture of ['success', 'failure']) {
    const observed = launch(join(root, `original-${capture}`), { mode: 'remove', capture }, join(tools, 'helper.mjs'));
    assert.equal(observed.result.completed, true);
    assert.equal(observed.result.evidenceComplete, true);
    assert.deepEqual(observed.journal.filter(x => x.phase === 'capture-failed').map(x => x.error), ['operation is not defined']);
    assert.equal(observed.boundary.filter(x => x.controller).length, 0);
    cases.push({ name: `original-${capture}`, scopeError: 'operation is not defined', evidenceComplete: true });
  }
  // Sensitivity: removing only the result flag must be caught after real capture failure.
  const repaired = readFileSync(join(source, 'helper.mjs'), 'utf8');
  const absoluteImports = repaired
    .replace("'../native-receipt.mjs'", JSON.stringify(pathToFileURL(join(tools, 'native-receipt.mjs')).href))
    .replace("'../composition/settings-helper.mjs'", JSON.stringify(pathToFileURL(join(tools, 'composition/settings-helper.mjs')).href));
  const marker = "if(entry.phase==='capture-failed')evidenceComplete=false;";
  assert.equal(absoluteImports.split(marker).length, 2);
  const mutant = join(root, 'missing-flag.mjs');
  writeFileSync(mutant, absoluteImports.replace(marker, ''), { flag: 'wx' });
  const scenario = { mode: 'remove', capture: 'failure', expectedActions: ['file:///Applications/Modaliser.app', 'Remove'] };
  const missingFlag = launch(join(root, 'missing-flag'), scenario, mutant);
  assert.equal(missingFlag.result.completed, true); assert.equal(missingFlag.result.evidenceComplete, true);
  assert.throws(() => verifyCase(missingFlag, scenario), { code: 'ERR_ASSERTION' });
  cases.push({ name: 'missing-flag-rejected', completed: true, evidenceComplete: true });

  const captureEntry = '  capture:async()=>{';
  assert.equal(absoluteImports.split(captureEntry).length, 2);
  const missingCapture = join(root, 'missing-capture.mjs');
  writeFileSync(missingCapture, absoluteImports.replace(captureEntry, captureEntry + '\n   return;'), { flag: 'wx' });
  for (const mode of ['remove', 'add']) {
    const scenario = { mode, confirmation: mode === 'remove', later: mode === 'add', capture: 'failure',
      expectedActions: mode === 'remove' ? ['file:///Applications/Modaliser.app', 'Remove', 'Remove']
        : ['Add', 'file:///Applications', 'file:///Applications/Modaliser.app', 'Open', 'Modaliser_Toggle', 'Later'] };
    const observed = launch(join(root, `missing-capture-${mode}`), scenario, missingCapture);
    assert.equal(observed.result.completed, true);
    assert.throws(() => verifyCase(observed, scenario), /declared semantic captures must execute/);
    cases.push({ name: `missing-capture-${mode}-rejected`, completed: true, captures: 0 });
  }

  const oldController = join(root, 'old-controller.mjs');
  writeFileSync(oldController, absoluteImports.replace(pathToFileURL(join(tools, 'composition/settings-helper.mjs')).href,
    pathToFileURL(join(tools, 'settings-helper.mjs')).href), { flag: 'wx' });
  const old = launch(join(root, 'old-controller'), { mode: 'add', later: true }, oldController);
  assert.equal(old.result.completed, false);
  assert.equal(old.boundary.filter(x => x.controller).length, 0);
  const selected = old.requests.find(x => x.operation === 'select');
  assert(selected && !selected.target.parents.some(x => x.role === 'AXWindow'));
  const stderr = old.journal.filter(x => x.phase === 'native-launch' && x.request.operation === 'select')[0];
  assert.match(readFileSync(join(root, 'old-controller/output', `${stderr.sequence}.stderr`), 'utf8'), /complete ancestry reaches AXWindow/);
  cases.push({ name: 'old-controller-rejected', completed: false, missingWindowAncestor: true });
  return cases;
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(`Exercise the actual copied guest launcher using inert executable boundaries.
Usage: node check.mjs NEW_DIRECTORY
       node check.mjs --verify RETAINED_DIRECTORY
Exclusive output directories retain raw launches, requests, stdout/stderr and journals.
Verification checks original hashes, replays every named outcome into fresh temporary
output, and never overwrites the retained root. Preserve result.json separately as
the external digest anchor (integrity assumes that anchor is trusted).
No desktop, screenshot API, guest, reservation, admission or permission test runs.
Exit 0: controls verified; 1: failed control/integrity check; 2: usage.
Examples: node check.mjs /tmp/helper-capture-controls
          node check.mjs --verify /tmp/helper-capture-controls`);
} else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try {
    const before = inputs();
    const retainedRoot = args[0] === '--verify' ? resolve(args[1]) : null;
    const retained = retainedRoot ? JSON.parse(readFileSync(join(retainedRoot, 'result.json'))) : null;
    if (retained) {
      assert.deepEqual(before, retained.before, 'input identities changed');
      assert.deepEqual(before, retained.after, 'retained measurement was not stable');
      assert.deepEqual(outputs(retainedRoot), retained.outputs, 'retained outputs changed');
    }
    const root = retained ? join(mkdtempSync(join(tmpdir(), 'k218-replay-')), 'evidence') : resolve(args[0]);
    // Output cannot become part of the frozen runnable source tree.
    assert(!root.startsWith(source + '/') && root !== source, 'output must be outside source directory');
    mkdirSync(root);
    const cases = exercise(root);
    const after = inputs();
    assert.deepEqual(after, before, 'inputs changed during controls');
    if (retained) assert.deepEqual(cases, retained.cases, 'named outcomes differ');
    write(join(root, 'result.json'), { before, after, cases, outputs: outputs(root), wholeLauncherExercised: true,
      completeEnvironment: false, nativeAdmission: false, nativeQualification: false, guestSlotsReserved: 0 });
    console.log(JSON.stringify({ verified: true, root, cases, nativeAdmission: false, guestSlotsReserved: 0 }));
  } catch (error) { console.error(JSON.stringify({ code: 'CONTROL_REFUSED', reason: error.message })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
