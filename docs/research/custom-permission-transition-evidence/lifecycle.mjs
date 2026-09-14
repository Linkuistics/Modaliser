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
async function list(name) {
  await press('f6');
  let ocr;
  for (let n = 0; n < 20; n++) {
    ocr = run('screen', 'find-text', '--all');
    if (painted(ocr)) break;
    await pause(500);
  }
  save(name + '-overlay-ocr', ocr);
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
  const start = await capture(name + '-start');
  await list(name);
  result.off = stimulus('off');
  await pause(600);
  await control('keyboard-sample');
  const dismissed = run('screen', 'find-text', '--all');
  save(name + '-dismissed-ocr', dismissed); screenshot(name + '-dismissed');
  assert(!painted(dismissed), 'permission cleanup hides the old modal');
  await press('q'); await press('down');
  const denied = await capture(name + '-denied');
  result.on = stimulus('on');
  await pause(600);
  await press('h');
  const restored = await capture(name + '-restored');
  assert.equal(authority(fresh(restored, start)).length, 0, 'no old selection acquires authority');
  const extra = state => state.terminal.slice(start.terminal.length).trim().split('\n').filter(Boolean).map(JSON.parse).map(row => row.text).join('');
  assert.equal(extra(denied), 'q\x1b[B');
  assert.equal(extra(restored), 'q\x1b[Bh', 'h after restoration is ordinary input, not the old row');
  result.ended = new Date().toISOString();
  save(name, result);
}
async function retry(label) {
  const name = label + '-retry';
  const result = { name, key: 'h', targetColumn: 1, targetRef: 1, workspace: 'k141-one',
    started: new Date().toISOString(), marker: name.toUpperCase().replaceAll('-', '_') };
  await press('f8'); run('input', 'type', result.marker); await press('down');
  const start = await capture(name + '-start');
  await list(name);
  await press('h');
  const before = await capture(name + '-before');
  await press('space');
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
  const start = await capture(name + '-start');
  result.off = stimulus('off'); await pause(600);
  await control('prepare', { peer: savedPeer }); await pause(400);
  await control('admit', { peer: savedPeer, token }); await pause(200);
  const shown = await capture(name + '-shown');
  assert.equal(shown.host.feedback, 'permission');
  assert.equal(shown.host.feedbackScope, 'application');
  assert.equal(shown.host.ready, false);
  assert.equal(shown.host.axWatching, false);
  assert.equal(shown.host.retained, 0);
  assert.equal(authority(fresh(shown, start)).length, 0);
  const ui = run('agent', 'snapshot', '--mode', 'interact');
  save(name + '-shown-ui', ui); assert(notice(ui));
  await press('q'); await press('down');
  if (departure) {
    run('file', 'exec', 'open -a Finder', '--detach', '--timeout', '2'); await pause(800);
  } else {
    // The status item at (1674,14) is observed in this owned 1920x1080 guest.
    run('input', 'click', '1674', '14'); await pause(400);
    const opened = run('screen', 'find-text', 'Quit Modaliser');
    save(name + '-menu-open', opened); assert(menu(opened));
    await pause(10000);
    const held = run('screen', 'find-text', 'Quit Modaliser');
    save(name + '-menu-held', held); assert(menu(held));
    const expiredUI = run('agent', 'snapshot', '--mode', 'interact');
    save(name + '-expired-ui', expiredUI); screenshot(name + '-expired');
    assert(!notice(expiredUI));
    run('input', 'click', '1674', '14'); await pause(400);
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
  result.on = stimulus('on'); await pause(600);
  const restored = await capture(name + '-restored');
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
export function verifyLifecycle(label = 'final') {
  const stale = read(label + '-stale');
  const start = read(stale.name + '-start-state');
  const denied = read(stale.name + '-denied-state');
  const restored = read(stale.name + '-restored-state');
  assert(painted(read(stale.name + '-overlay-ocr')) && !painted(read(stale.name + '-dismissed-ocr')));
  assert.equal(authority(fresh(restored, start)).length, 0);
  const extra = state => state.terminal.slice(start.terminal.length).trim().split('\n').filter(Boolean).map(JSON.parse).map(row => row.text).join('');
  assert.equal(extra(denied), 'q\x1b[B'); assert.equal(extra(restored), 'q\x1b[Bh');
  for (const mode of ['tracking', 'departure']) {
    const name = label + '-' + mode, initial = read(name + '-start-state'), shown = read(name + '-shown-state'), after = read(name + '-after-state');
    assert.equal(shown.host.feedback, 'permission'); assert.equal(shown.host.feedbackScope, 'application');
    assert(!shown.host.ready && !shown.host.axWatching && shown.host.retained === 0);
    assert(notice(read(name + '-shown-ui'))); cleared(after.host);
    assert.equal(authority(fresh(after, initial)).length, 0);
    assert.equal(authority(fresh(read(name + '-restored-state'), after)).length, 0);
    if (mode === 'tracking') {
      assert(menu(read(name + '-menu-open')) && menu(read(name + '-menu-held')));
      assert(!notice(read(name + '-expired-ui')));
      const observed = fresh(after, initial).findLast(row => row.name === 'permission-observed');
      const expired = fresh(after, initial).findLast(row => row.name === 'application-notice-expired');
      assert(expired.mode.includes('Tracking') && expired.time > observed.time && expired.time - observed.time < 9);
    } else assert(fresh(after, shown).some(row => row.name === 'source-invalidated' && row.reason === 'app-departure'));
  }
  const result = read(label + '-retry');
  assert(painted(read(result.name + '-overlay-ocr')));
  const proof = verifyImage(result, read(result.name + '-start-state'), read(result.name + '-before-state'), read(result.name + '-after-state'));
  const pid = start.host.events.find(row => row.name === 'boot').pid;
  for (const name of [label + '-stale-restored', label + '-tracking-after', label + '-departure-after', label + '-retry-after']) {
    assert.equal(read(name + '-state').host.events.find(row => row.name === 'boot').pid, pid);
  }
  return { pid, proof, staleSelection: 'discarded', feedback: 'application notice via fixture seam, expiry during tracking and actual departure' };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'verify') console.log(JSON.stringify(verifyLifecycle(process.argv[3])));
  else await lifecycle(process.argv[2] ?? 'final');
}
