// Actual guest Settings stimulus; never invokes the fixture's revoke control.
// Coordinates are inspected for this pinned 1920x1080 guest before this runs.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { pause } from './control.mjs';
import { capture } from './capture.mjs';
import { press } from './layout-trial.mjs';

export function verifyDenial(start, refused, started, marker) {
  const bytes = start.terminal.trim().split('\n').map(JSON.parse);
  assert(bytes.map(row => row.text).join('').endsWith(marker + '\x1b[B'), 'fresh terminal marker and arrow');
  assert(bytes.at(-1).time >= Date.parse(started), 'terminal control belongs to this trial');
  assert.equal(refused.terminal, start.terminal, 'the refused row does not type into the terminal');
  assert.equal(refused.parts.result.peer, start.parts.result.peer, 'same saved peer');
  assert.deepEqual(refused.tabs.groups, start.tabs.groups, 'refusal preserves the live group and strip');
  const events = refused.host.events.filter(row => row.seq > start.host.lastSequence);
  assert(events.some(row => row.name === 'watch-refused' && row.error === -25211 ||
    row.name === 'permission-observed' && row.trusted === false), 'actual AX denial or fresh calling-process trust');
  assert(events.some(row => row.name === 'refused-unavailable'), 'the actual row refuses');
  assert.equal(events.find(row => row.name === 'refused-unavailable').token,
    start.parts.result.editors[0].token, 'the displayed h row targets the saved first editor');
  assert(!events.some(row => ['admitted','binding-ready','native-enter'].includes(row.name)), 'denial grants no authority');
  assert.equal(refused.host.ready, false);
  assert.equal(refused.host.retained, 0);
  assert.equal(refused.host.bindingRunning, false);
  assert.equal(refused.host.events.find(row => row.name === 'boot').pid,
    start.host.events.find(row => row.name === 'boot').pid, 'same Modaliser process');
  assert.equal(refused.host.feedback, 'permission', 'actual denial must explain how to restore permission');
  assert.equal(refused.host.feedbackScope, 'application', 'notice is explicitly weaker than a native window');
  assert.equal(refused.host.axWatching, false, 'no AX observer was acquired');
  assert(events.some(row => row.name === 'feedback-shown' && row.state === 'permission' && row.renderer === 'native-text'),
    'deferred native notice was presented');
}

export async function denial(name) {
  assert(/^[a-z-]+$/.test(name));
  const started = new Date().toISOString();
  const marker = name.toUpperCase().replaceAll('-', '_');
  await press('f8'); run('input','type',marker); await press('down');
  const start = await capture(name + '-start');
  const bytes = start.terminal.trim().split('\n').map(JSON.parse);
  assert(bytes.map(row=>row.text).join('').endsWith(marker + '\x1b[B'), 'setup input must pass before changing permission');
  run('file','exec','open "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility"','--detach','--timeout','2');
  await pause(1200);
  run('screen','capture','-o',new URL(name + '-toggle-before.png',import.meta.url).pathname);
  run('input','click','1271','244'); await pause(1000);
  run('screen','capture','-o',new URL(name + '-toggle-off.png',import.meta.url).pathname);
  run('input','click','1514','106'); await pause(800);
  await press('f6');
  run('screen','capture','-o',new URL(name + '-overlay.png',import.meta.url).pathname);
  await press('h');
  const refused = await capture(name + '-refused');
  const result = {name, started, marker, startSequence:start.host.lastSequence, endSequence:refused.host.lastSequence};
  try { verifyDenial(start, refused, started, marker); result.passed = true; }
  catch (error) { result.passed = false; result.failure = error.message; throw error; }
  finally { writeFileSync(new URL(name + '-check.json',import.meta.url),JSON.stringify(result,null,2)+'\n'); }
  return result;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await denial(process.argv[2])));
