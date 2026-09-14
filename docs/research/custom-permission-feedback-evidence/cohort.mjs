// A single fixed candidate and Code process; Settings changes permission only.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { control, pause, snapshot } from './control.mjs';
import { capture } from './capture.mjs';
import { denial } from './denial.mjs';
import { press, trial } from './layout-trial.mjs';

const save = (name, value) => writeFileSync(new URL(name + '.json', import.meta.url), JSON.stringify(value, null, 2) + '\n');
const screenshot = name => run('screen', 'capture', '-o', new URL(name + '.png', import.meta.url).pathname);
const eventsAfter = (state, sequence) => state.events.filter(event => event.seq > sequence);
const forbidden = events => events.filter(event => ['admitted', 'binding-ready', 'native-enter'].includes(event.name));
const notice = ui => ui.windows.some(window => window.appName === 'Modaliser' && window.title === 'Accessibility permission is required');
const menu = observation => observation.detections.some(text => text.text === 'Quit Modaliser' && text.x > 1600 && text.y < 200);
function cleared(host) {
  assert.equal(host.feedback, null);
  assert.equal(host.renderedFeedback, null);
  assert.equal(host.originWanted, false);
  assert.equal(host.watching, false);
  assert.equal(host.axWatching, false);
  assert.equal(host.ready, false);
  assert.equal(host.retained, 0);
  assert.equal(host.bindingRunning, false);
}

export async function restore(name) {
  const before = snapshot();
  run('file', 'exec', 'open "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility"', '--detach', '--timeout', '2');
  await pause(1000); screenshot(name + '-toggle-before');
  run('input', 'click', '1271', '244');
  await pause(1000); screenshot(name + '-toggle-on');
  run('input', 'click', '1514', '106');
  await pause(1500);
  const after = await capture(name);
  assert.equal(forbidden(eventsAfter(after.host, before.lastSequence)).length, 0, 'restoration alone never replays a row or starts acquisition');
  assert.equal(after.host.events.find(event => event.name === 'boot').pid,
    before.events.find(event => event.name === 'boot').pid, 'no Modaliser relaunch');
  return after;
}

async function tracking() {
  const result = await denial('final-denial');
  await press('q');
  const positive = await capture('final-denied-input');
  const bytes = positive.terminal.trim().split('\n').map(JSON.parse);
  assert(bytes.map(row => row.text).join('').endsWith('q'), 'a real printable key reaches the terminal while denied');
  assert(bytes.at(-1).time >= positive.host.events.findLast(event => event.name === 'refused-unavailable').time * 1000, 'the input follows this refusal');
  assert.equal(forbidden(eventsAfter(positive.host, result.startSequence)).length, 0);
  const beforeUI = run('agent', 'snapshot', '--mode', 'interact');
  save('final-tracking-before-ui', beforeUI);
  assert(notice(beforeUI), 'notice is visible before opening the menu');
  run('input', 'click', '1674', '14');
  await pause(700);
  const openUI = run('agent', 'snapshot', '--mode', 'interact');
  save('final-tracking-open-ui', openUI); screenshot('final-tracking-open');
  const openMenu = run('screen', 'find-text', 'Quit Modaliser');
  save('final-tracking-open-menu', openMenu);
  assert(menu(openMenu), 'real Modaliser status menu is open');
  await pause(10000);
  const heldUI = run('agent', 'snapshot', '--mode', 'interact');
  save('final-tracking-expiry-ui', heldUI); screenshot('final-tracking-expiry');
  const heldMenu = run('screen', 'find-text', 'Quit Modaliser');
  save('final-tracking-expiry-menu', heldMenu);
  assert(menu(heldMenu), 'menu remains open throughout expiry observation');
  assert(!notice(heldUI), 'notice expires during menu tracking');
  run('input', 'click', '1674', '14');
  await pause(700);
  const after = await capture('final-tracking-closed');
  const observed = after.host.events.findLast(event => event.name === 'permission-observed');
  const expired = after.host.events.findLast(event => event.name === 'application-notice-expired');
  assert(expired && expired.mode.includes('Tracking'), 'cleanup ran in the native tracking mode');
  // The lease starts just before the fresh trust observation. Its journal
  // interval can therefore be fractionally below eight seconds. The contract
  // here is bounded cleanup; it does not choose a minimum display duration.
  assert(expired.time > observed.time && expired.time - observed.time < 9, 'bounded expiry after permission observation');
  cleared(after.host);
  save('final-tracking-check', { passed: true, mode: expired.mode, seconds: expired.time - observed.time });
}

async function retry() {
  await restore('final-restored-idle');
  await trial('final-explicit-retry', 'h', 1, 1);
}

async function departure() {
  const result = await denial('final-departure-denial');
  // Finder activation is an actual OS departure, not the fixture revoke hook.
  run('file', 'exec', 'open -a Finder', '--detach', '--timeout', '2');
  await pause(900);
  const after = await capture('final-departed');
  assert(eventsAfter(after.host, result.endSequence).some(event => event.name === 'source-invalidated' && event.reason === 'app-departure'));
  cleared(after.host);
  assert.equal(forbidden(eventsAfter(after.host, result.startSequence)).length, 0);
  save('final-departure-check', { passed: true, startSequence: result.startSequence, endSequence: after.host.lastSequence });
  await restore('final-departure-restored');
}

async function disposal() {
  const result = await denial('final-disposal-denial');
  await control('dispose');
  await pause(400);
  const after = await capture('final-disposed');
  assert(after.host.disposed);
  cleared(after.host);
  assert.equal(forbidden(eventsAfter(after.host, result.startSequence)).length, 0);
  await control('release-owner');
  await pause(800);
  const released = snapshot();
  save('final-owner-released', released);
  assert(released.events.some(event => event.name === 'controller-retired'));
  save('final-disposal-check', { passed: true, startSequence: result.startSequence, endSequence: released.lastSequence });
  await restore('final-disposal-restored');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const operations = { tracking, retry, departure, disposal };
  assert(Object.hasOwn(operations, process.argv[2]));
  await operations[process.argv[2]]();
  console.log(process.argv[2] + ': passed');
}
