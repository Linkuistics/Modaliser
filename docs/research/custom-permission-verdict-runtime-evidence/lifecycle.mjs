// Physical list selection plus preservation controls at the existing controller
// seam. Permission denial disables the keyboard route: a fixture prepare/admit
// below tests the inherited no-origin notice, not an available denied hotkey.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { control, pause, snapshot } from './control.mjs';
import { capture } from './capture.mjs';
import { peer, parts } from './guest.mjs';
import { stimulus } from './cohort.mjs';
import { press, verify as verifyImage } from './layout-trial.mjs';
import { samples, input, receipt, hostTime, workbench, switched } from './evidence-check.mjs';
import { verifyReturns } from './returns-check.mjs';
const root = new URL('.', import.meta.url);
const save = (name, value) => writeFileSync(new URL(name + '.json', root), JSON.stringify(value, null, 2) + '\n');
const read = name => JSON.parse(readFileSync(new URL(name + '.json', root)));
const screenshot = name => run('screen', 'capture', '-o', new URL(name + '.png', root).pathname);
export function painted(ocr) {
  const rows = ocr.detections.filter(text => text.x > 790 && text.x < 1110 && text.y > 300 && text.y < 390);
  // The bold g is read as e by this guest's OCR; the retained screenshot,
  // exact saved row token, and native image mapping independently identify it.
  return rows.some(text => /focus\.sv[ge]/.test(text.text)) && rows.some(text => text.text.includes('alpha.txt'));
}
async function key(result, value) {
  const action = { key: value, started: new Date().toISOString() };
  result.input ??= []; result.input.push(action); save(result.name, result);
  action.down = run('input', 'key-down', value); save(result.name, result); await pause(120);
  action.up = run('input', 'key-up', value); save(result.name, result); await pause(700);
  action.ended = new Date().toISOString(); save(result.name, result);
  return action;
}
async function observed(name) {
  await control('permission-state'); await control('keyboard-sample');
  return capture(name);
}
async function list(result) {
  const name = result.name;
  const started = new Date().toISOString();
  const action = await key(result, 'f6');
  let ocr;
  for (let n = 0; n < 20; n++) {
    ocr = run('screen', 'find-text', '--all');
    if (painted(ocr)) break;
    await pause(500);
  }
  save(name + '-overlay-ocr', { ...ocr, sample: name, started, ended: new Date().toISOString(), action });
  screenshot(name + '-overlay');
  assert(painted(ocr), 'both actual editor rows must be painted before the next action');
}
const fresh = (state, start) => state.host.events.filter(row => row.seq > start.host.lastSequence);
const authority = events => events.filter(row => ['admitted', 'native-enter', 'binding-ready'].includes(row.name));
const notice = ui => ui.windows.some(window => window.appName === 'Modaliser' && window.title === 'Accessibility permission is required');
const menu = ocr => ocr.detections.some(text => text.text === 'Quit Modaliser' && text.y < 200);
function cleared(host) {
  for (const key of ['feedback', 'renderedFeedback']) assert.equal(host[key], null, key);
  for (const key of ['originWanted', 'watching', 'axWatching', 'ready', 'bindingRunning']) assert.equal(host[key], false, key);
  assert.equal(host.retained, 0);
}
async function stale(label) {
  const name = label + '-stale';
  const result = { name, started: new Date().toISOString() };
  await press('f8');
  const start = await observed(name + '-start');
  await list(result);
  await observed(name + '-armed');
  result.off = stimulus('off'); save(name, result);
  await pause(600);
  const deniedBefore = await observed(name + '-denied-before');
  const dismissed = run('screen', 'find-text', '--all');
  save(name + '-dismissed-ocr', { ...dismissed, sample: name, time: new Date().toISOString() }); screenshot(name + '-dismissed');
  assert(!painted(dismissed), 'permission cleanup hides the old modal');
  await key(result, 'q'); await key(result, 'down');
  const denied = await capture(name + '-denied');
  result.on = stimulus('on'); save(name, result);
  await pause(600);
  await observed(name + '-restored-before');
  await key(result, 'h');
  const restored = await capture(name + '-restored');
  assert.equal(authority(fresh(restored, start)).length, 0, 'no old selection acquires authority');
  const extra = state => state.terminal.slice(start.terminal.length).trim().split('\n').filter(Boolean).map(JSON.parse).map(row => row.text).join('');
  assert.equal(extra(denied), 'q\x1b[B');
  assert.equal(extra(restored), 'q\x1b[Bh', 'h after restoration is ordinary input, not the old row');
  result.ended = new Date().toISOString();
  save(name, result);
}
export async function retry(label) {
  const name = label + '-retry';
  const result = { name, key: 'h', targetColumn: 1, targetRef: 1, workspace: 'k141-one',
    started: new Date().toISOString(), marker: name.toUpperCase().replaceAll('-', '_') };
  await press('f8'); run('input', 'type', result.marker); await press('down');
  const start = await capture(name + '-start');
  await list(result);
  await key(result, 'h');
  const before = await capture(name + '-before');
  await key(result, 'space');
  const after = await capture(name + '-after');
  result.proof = verifyImage(result, start, before, after);
  result.ended = new Date().toISOString();
  save(name, result);
}
async function noticeControl(name, departure) {
  const result = { name, started: new Date().toISOString(), fixtureSeam: 'prepare/admit while keyboard capture is suspended' };
  const savedPeer = peer();
  const token = parts(savedPeer).result.editors[0].token;
  // Actual departure retires the prior window lease before a fresh denied
  // acquisition. This does not claim permission-first source revocation.
  run('file', 'exec', 'open -a Finder', '--detach', '--timeout', '2'); await pause(700);
  run('file', 'exec', 'open -a "Visual Studio Code"', '--detach', '--timeout', '2'); await pause(700);
  await press('f8');
  const start = await observed(name + '-start');
  result.off = stimulus('off'); save(name, result); await pause(600);
  await control('prepare', { peer: savedPeer }); await pause(400);
  await control('admit', { peer: savedPeer, token }); await pause(200);
  const shown = await observed(name + '-shown');
  assert.equal(shown.host.feedback, 'permission');
  assert.equal(shown.host.feedbackScope, 'application');
  assert.equal(shown.host.ready, false);
  assert.equal(shown.host.axWatching, false);
  assert.equal(shown.host.retained, 0);
  assert.equal(authority(fresh(shown, start)).length, 0);
  const ui = run('agent', 'snapshot', '--mode', 'interact');
  save(name + '-shown-ui', ui); assert(notice(ui));
  await key(result, 'q'); await key(result, 'down');
  await capture(name + '-typed');
  if (departure) {
    run('file', 'exec', 'open -a Finder', '--detach', '--timeout', '2'); await pause(800);
  } else {
    // The status item at (1674,14) is observed in this owned 1920x1080 guest.
    run('input', 'mouse-down', '1674', '14'); await pause(150); run('input', 'mouse-up', '1674', '14'); await pause(400);
    const opened = run('screen', 'find-text', 'Quit Modaliser');
    save(name + '-menu-open', opened); assert(menu(opened));
    await pause(10000);
    const held = run('screen', 'find-text', 'Quit Modaliser');
    save(name + '-menu-held', held); assert(menu(held));
    const expiredUI = run('agent', 'snapshot', '--mode', 'interact');
    save(name + '-expired-ui', expiredUI); screenshot(name + '-expired');
    assert(!notice(expiredUI));
    run('input', 'mouse-down', '1674', '14'); await pause(150); run('input', 'mouse-up', '1674', '14'); await pause(400);
  }
  const after = await capture(name + '-after');
  cleared(after.host);
  assert.equal(authority(fresh(after, start)).length, 0);
  const keys = after.terminal.slice(shown.terminal.length).trim().split('\n').filter(Boolean).map(JSON.parse).map(row => row.text).join('');
  assert.equal(keys, 'q\x1b[B');
  if (departure) assert(fresh(after, shown).some(row => row.name === 'source-invalidated' && row.reason === 'app-departure'));
  else {
    const observed = fresh(after, start).findLast(row => row.name === 'permission-observed');
    const expired = fresh(after, start).findLast(row => row.name === 'application-notice-expired');
    assert(expired.mode.includes('Tracking'));
    assert(expired.time > observed.time && expired.time - observed.time < 9);
    result.expiry = { mode: expired.mode, seconds: expired.time - observed.time };
  }
  run('file', 'exec', 'open -a "Visual Studio Code"', '--detach', '--timeout', '2'); await pause(600);
  result.on = stimulus('on'); save(name, result); await pause(600);
  const restored = await observed(name + '-restored');
  assert.equal(authority(fresh(restored, after)).length, 0, 'grant alone starts no native acquisition');
  result.ended = new Date().toISOString(); save(name, result);
}
export async function lifecycle(label) {
  assert(/^[a-z-]+$/.test(label));
  assert(!existsSync(new URL(label + '-stale-start-state.json', root)), 'never replace an observed attempt');
  await stale(label);
  await noticeControl(label + '-tracking', false);
  await noticeControl(label + '-departure', true);
  await retry(label);
  console.log(label + ': stale list, notice lifetime, and painted image retry passed');
}
export function verifyLifecycle(label = 'final', load = read, bounds) {
  const entries = [];
  const state = name => { const value = load(name + '-state'); entries.push([name, value]); return value; };
  const cases = [];
  const record = name => { const value = load(name); assert.equal(value.name, name); cases.push(value); return value; };
  const consent = (value, trusted, action) => {
    const observation = value.host.events.findLast(row => row.name === 'permission-state');
    assert(observation && observation.trusted === trusted && observation.time >= action.ended);
    assert(observation.time * 1000 <= workbench(value).time);
    const keyboard = value.host.events.findLast(row => row.name === 'keyboard-sample');
    assert(keyboard.seq > observation.seq);
    const event = keyboard.probe.events.findLast(row => row.stage === (trusted ? 'permission-resumed' : 'permission-cleaned'));
    assert(event && event.time >= action.actionReturned && event.time <= observation.time);
    if (!trusted) {
      const loss = keyboard.probe.events.findLast(row => row.stage === 'permission-suspended');
      assert(loss && loss.time >= action.actionReturned && loss.seq < event.seq && !loss.trusted && !loss.enabled);
    }
  };
  const overlay = (result, start, end) => {
    const value = load(result.name + '-overlay-ocr');
    assert.equal(value.sample, result.name); assert(painted(value));
    receipt(value.action, 'f6'); assert.deepEqual(value.action, result.input[0]);
    assert(hostTime(value.started) > hostTime(start.capturedAt));
    assert(hostTime(value.action.started) >= hostTime(value.started));
    assert(hostTime(value.ended) >= hostTime(value.action.ended));
    assert(hostTime(value.ended) < hostTime(end.captureStarted));
  };
  const stale = record(label + '-stale');
  const start = state(stale.name + '-start'), armed = state(stale.name + '-armed');
  const deniedBefore = state(stale.name + '-denied-before'), denied = state(stale.name + '-denied');
  const restoredBefore = state(stale.name + '-restored-before'), restored = state(stale.name + '-restored');
  overlay(stale, start, armed);
  assert.equal(load(stale.name + '-dismissed-ocr').sample, stale.name);
  assert(!painted(load(stale.name + '-dismissed-ocr')));
  switched(stale.off, 'off', stale.off.pidBefore); switched(stale.on, 'on', stale.off.pidBefore);
  assert(stale.off.started * 1000 > workbench(armed).time);
  assert(stale.on.started * 1000 > workbench(denied).time);
  consent(deniedBefore, false, stale.off); consent(restoredBefore, true, stale.on);
  input(deniedBefore, denied, stale.input.slice(1, 3), ['q', 'down'], 'q\x1b[B');
  input(restoredBefore, restored, stale.input.slice(3), ['h'], 'h');
  assert.equal(deniedBefore.terminal, start.terminal);
  assert.equal(restoredBefore.terminal, denied.terminal, 'no stale replay on restoration');
  assert.equal(authority(fresh(restored, start)).length, 0);
  for (const mode of ['tracking', 'departure']) {
    const name = label + '-' + mode, result = record(name);
    const initial = state(name + '-start'), shown = state(name + '-shown'), typed = state(name + '-typed');
    const after = state(name + '-after'), restored = state(name + '-restored');
    switched(result.off, 'off', stale.off.pidBefore); switched(result.on, 'on', stale.off.pidBefore);
    assert(result.off.started * 1000 > workbench(initial).time);
    assert(result.on.started * 1000 > workbench(after).time);
    consent(shown, false, result.off); consent(restored, true, result.on);
    assert.equal(shown.host.feedback, 'permission'); assert.equal(shown.host.feedbackScope, 'application');
    assert(!shown.host.ready && !shown.host.axWatching && shown.host.retained === 0);
    assert(notice(load(name + '-shown-ui'))); cleared(after.host);
    input(shown, typed, result.input, ['q', 'down'], 'q\x1b[B');
    assert.equal(after.terminal, typed.terminal); assert.equal(restored.terminal, after.terminal);
    assert.equal(authority(fresh(restored, initial)).length, 0);
    if (mode === 'tracking') {
      assert(menu(load(name + '-menu-open')) && menu(load(name + '-menu-held')));
      assert(!notice(load(name + '-expired-ui')));
      const observed = fresh(after, initial).findLast(row => row.name === 'permission-observed');
      const expired = fresh(after, initial).findLast(row => row.name === 'application-notice-expired');
      assert(expired.mode.includes('Tracking') && expired.time > observed.time && expired.time - observed.time < 9);
    } else assert(fresh(after, shown).some(row => row.name === 'source-invalidated' && row.reason === 'app-departure'));
  }
  const result = record(label + '-retry');
  const retryStart = state(result.name + '-start'), before = state(result.name + '-before'), after = state(result.name + '-after');
  overlay(result, retryStart, before);
  receipt(result.input[1], 'h'); receipt(result.input[2], 'space'); assert.equal(result.input.length, 3);
  assert(hostTime(result.input[1].started) >= hostTime(load(result.name + '-overlay-ocr').ended));
  assert(hostTime(before.captureStarted) >= hostTime(result.input[1].ended));
  assert(hostTime(result.input[2].started) >= hostTime(before.capturedAt));
  assert(hostTime(after.captureStarted) >= hostTime(result.input[2].ended));
  const proof = verifyImage(result, retryStart, before, after);
  const returns = verifyReturns(retryStart, before);
  const pid = samples(entries);
  for (const value of cases) {
    const own = entries.filter(([name]) => name.startsWith(value.name + '-'));
    assert(hostTime(value.started) <= hostTime(own[0][1].captureStarted));
    assert(hostTime(value.ended) >= hostTime(own.at(-1)[1].capturedAt));
    if (bounds) {
      assert(hostTime(value.started) > hostTime(bounds.before));
      assert(hostTime(value.ended) < hostTime(bounds.after));
    }
  }
  return { pid, proof, returns, staleSelection: 'discarded', samples: entries.map(([name]) => name),
    feedback: 'application notice via fixture seam, expiry during tracking and actual departure' };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'verify') console.log(JSON.stringify(verifyLifecycle(process.argv[3])));
  else await lifecycle(process.argv[2] ?? 'final');
}
