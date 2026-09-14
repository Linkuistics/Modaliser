// Consent setup and its UI changes are outside each measured transition.
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { stimulus } from './cohort.mjs';
import { control, pause, snapshot } from './control.mjs';
import { press } from './layout-trial.mjs';
import { consent } from './consent.mjs';

export async function pane(permission) {
  assert(['accessibility', 'listen'].includes(permission));
  const suffix = permission === 'listen' ? 'ListenEvent' : 'Accessibility';
  run('file', 'exec', `open "x-apple.systempreferences:com.apple.preference.security?Privacy_${suffix}"`, '--detach', '--timeout', '2');
  // Settings changes its title before the pane transition has completed.
  // This delay belongs only to consent setup/inspection, never off-to-key.
  await pause(1500);
  for (let n = 0; n < 20; n++) {
    await pause(250);
    try { return stimulus('inspect', permission); }
    catch (error) {
      if (!String(error).includes('expected one identified Modaliser permission checkbox')) throw error;
    }
  }
  assert.fail('permission pane did not expose exactly one identified app switch');
}

export async function prepare(label, listenValue, measured = 'accessibility') {
  assert(/^[a-z-]+$/.test(label));
  assert([0, 1].includes(listenValue));
  const path = new URL(label + '-permissions.json', import.meta.url);
  assert(!existsSync(path), 'never replace a consent observation');
  const value = { label, started: new Date().toISOString(), measured };
  value.accessibility = await pane('accessibility');
  assert.equal(value.accessibility.after, 1, 'Accessibility must be granted before a transition');
  value.tcc = await consent();
  assert.equal(value.tcc.rows.find(row => row.service === 'kTCCServiceListenEvent')?.auth_value ?? null, listenValue === 1 ? 2 : null, 'independent grant or original absent entry; explicit denial is a separate startup control');
  assert.equal(value.tcc.rows.find(row => row.service === 'kTCCServiceAccessibility').auth_value, 2);
  run('screen', 'capture', '-o', new URL(label + '-accessibility-setting.png', import.meta.url).pathname);
  if (measured !== 'accessibility') await pane(measured);
  run('file', 'exec', 'open -a "Visual Studio Code"', '--detach', '--timeout', '2');
  await pause(500);
  await press('f6'); await press('escape');
  for (let n = 0; n < 40 && !snapshot().ready; n++) await pause(100);
  assert(snapshot().ready, 'source acquisition must finish before this input-only cohort');
  value.callingApp = (await control('permission-state')).events.findLast(row => row.name === 'permission-state');
  assert(value.callingApp.trusted && value.callingApp.listening);
  value.ended = new Date().toISOString();
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
  console.log(JSON.stringify(value));
  return value;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await prepare(process.argv[2], Number(process.argv[3]), process.argv[4] ?? 'accessibility');
}
