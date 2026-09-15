import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { SettingsHelper as Original } from '../settings-helper.mjs';
import { SettingsHelper as Composed } from '../composition/settings-helper.mjs';

const source = dirname(fileURLToPath(import.meta.url));
const tools = dirname(source);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const subjects = [fileURLToPath(import.meta.url), join(tools, 'helper.mjs'),
  join(source, 'PREREQUISITE.md'),
  join(tools, 'settings-helper.mjs'), join(tools, 'composition/settings-helper.mjs'),
  join(tools, 'composition/COMPOSITION.md'), process.execPath];
const inventory = () => Object.fromEntries(subjects.map(path => [path, sha256(readFileSync(path))]));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });

function extract(text) {
  const begin = '  capture:async()=>{', end = '\n  }};';
  assert.equal(text.split(begin).length, 2, 'capture start must be unique');
  assert.equal(text.split(end).length, 2, 'capture end must be unique');
  const start = text.indexOf(begin) + '  capture:'.length;
  const stop = text.indexOf(end, start) + '\n  }'.length;
  assert(stop > start);
  return text.slice(start, stop);
}

// Only the exact callback runs in this context. No Node process/fs capability
// enters it. spawnSync and join below are inert recorders, never native calls.
async function observe(callback, status, Controller) {
  const journal = [], commands = [];
  const state = runInNewContext(`(() => {
    let serial=0;const nativeCalls=[];let evidenceComplete=true;
    const output='/synthetic-output';const now=()=>1;
    const capture=${callback};
    return {capture,result:()=>({evidenceComplete,nativeCalls})};
  })()`, {
    journal: row => journal.push(JSON.parse(JSON.stringify(row))),
    join: (...parts) => parts.join('/'),
    spawnSync: (executable, args, options) => {
      commands.push({ executable, args: Array.from(args), options: JSON.parse(JSON.stringify(options)) });
      return { status, signal: status === null ? 'SIGTERM' : null,
        stderr: status === 0 ? '' : 'synthetic capture failure' };
    },
  }, { timeout: 1000 });
  let returned = null, error = null;
  try {
    returned = Controller
      ? await new Controller({ capture: state.capture, journal: row => journal.push(row), now: () => 1 }, {}).capture() ?? null
      : await state.capture();
  } catch (failure) { error = { name: failure.name, message: failure.message }; }
  assert.equal(commands.length, 1, 'each callback invokes capture exactly once');
  assert.equal(commands[0].executable, '/usr/sbin/screencapture');
  assert.deepEqual(commands[0].args, ['-x', '/synthetic-output/screen-1.png']);
  assert.equal(journal.filter(row => row.phase === 'capture-enter').length, 1);
  assert.equal(journal.filter(row => row.phase === 'capture-return').length, 1);
  return { returned, error, state: JSON.parse(JSON.stringify(state.result())), journal, commands };
}

async function diagnose() {
  const text = readFileSync(join(tools, 'helper.mjs'), 'utf8'), callback = extract(text);
  assert(text.includes("import { SettingsHelper } from './settings-helper.mjs';"), 'original controller binding changed');
  const cases = [];
  for (const status of [0, 1, null]) {
    const direct = await observe(callback, status);
    assert.deepEqual(direct.error, { name: 'ReferenceError', message: 'operation is not defined' });
    cases.push({ name: `original direct capture status ${status}`, observed: direct });
    for (const [name, Controller] of [['original', Original], ['composed', Composed]]) {
      const caught = await observe(callback, status, Controller);
      assert.equal(caught.error, null);
      assert.equal(caught.state.evidenceComplete, true, 'outer completion flag was expected to remain true');
      assert.deepEqual(caught.state.nativeCalls, [], 'capture is not a native mutation receipt');
      const failure = caught.journal.find(row => row.phase === 'capture-failed');
      assert.equal(failure.error, 'operation is not defined');
      assert.equal(failure.evidenceComplete, false);
      cases.push({ name: `${name} controller suppresses scope error at status ${status}`, observed: caught });
    }
  }

  // Diagnostic sensitivity controls only: these altered fragments are never
  // written over the frozen helper and do not implement k218's whole launcher.
  const stray = callback.split('\n').find(line => line.includes("if(['press','select'].includes(operation))"));
  assert(stray && callback.split(stray).length === 2, 'stray native classifier anchor changed');
  const withoutStray = callback.replace(stray, '');
  const success = await observe(withoutStray, 0, Composed);
  assert.equal(success.journal.some(row => row.phase === 'capture-failed'), false);
  assert.equal((await observe(withoutStray, 0)).returned, 'screen-1.png');
  cases.push({ name: 'removing stray classifier distinguishes successful capture', observed: success });

  const failure = await observe(withoutStray, 1, Composed);
  assert.equal(failure.journal.find(row => row.phase === 'capture-failed').error, 'screen capture failed');
  assert.equal(failure.state.evidenceComplete, true);
  cases.push({ name: 'scope correction alone leaves failed capture completion true', observed: failure });

  const failureBranch = "if(result.status!==0||result.error)throw Error('screen capture failed');";
  assert.equal(withoutStray.split(failureBranch).length, 2, 'capture failure branch changed');
  const flagControl = withoutStray.replace(failureBranch,
    "if(result.status!==0||result.error){evidenceComplete=false;throw Error('screen capture failed');}");
  const marked = await observe(flagControl, 1, Composed);
  assert.equal(marked.error, null);
  assert.equal(marked.state.evidenceComplete, false);
  cases.push({ name: 'marking capture failure distinguishes outer completion state', observed: marked });
  return { cases, callbackSha256: sha256(callback), originalControllerBinding: './settings-helper.mjs',
    completeEnvironment: false, wholeLauncherExercised: false, nativeAdmission: false,
    nativeQualification: false, guestSlotsReserved: 0 };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(`Diagnose the frozen helper capture callback with inert capture results.
Usage: node diagnose.mjs NEW_EVIDENCE_DIRECTORY
       node diagnose.mjs --verify RETAINED_EVIDENCE_DIRECTORY
Runs source-exact callback fragments and real controller capture methods only.
No helper launcher, native process, screenshot, application or guest runs.
Output creation is exclusive; partial failures remain. Preserve result.json as
the external digest anchor. Evidence is synthetic, not complete environment.
Exit 0: reproduced named diagnostics; 1: refusal; 2: usage.
Examples: node diagnose.mjs /tmp/helper-diagnostic
          node diagnose.mjs --verify /tmp/helper-diagnostic`);
} else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try {
    const before = inventory(), result = await diagnose(), after = inventory();
    assert.deepEqual(after, before, 'diagnostic subjects changed during execution');
    if (args[0] === '--verify') {
      const retained = JSON.parse(readFileSync(join(resolve(args[1]), 'result.json')));
      assert.deepEqual(before, retained.before, 'diagnostic inputs changed');
      assert.deepEqual(after, retained.after, 'diagnostic inputs changed');
      assert.deepEqual(result, retained.result, 'named diagnostics changed');
    } else {
      const root = resolve(args[0]); mkdirSync(root);
      write(join(root, 'result.json'), { before, after, result });
    }
    console.log(JSON.stringify({ verified: true, ...result }));
  } catch (error) { console.error(JSON.stringify({ code: 'DIAGNOSTIC_REFUSED', reason: error.message })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
