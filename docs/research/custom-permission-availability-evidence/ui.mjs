import assert from 'node:assert/strict';
import { run } from './drive.mjs';
import { snapshot, pause } from './control.mjs';

export async function palette(command) {
  run('input', 'key', 'p', '--modifiers', 'cmd,shift');
  await pause(1000);
  run('input', 'type', command);
  await pause(1000);
  run('input', 'key', 'Return');
  await pause(1000);
}
export async function until(check, label, attempts = 150) {
  let value;
  for (let i = 0; i < attempts; i++) {
    value = check();
    if (value) return value;
    await pause(100);
  }
  assert.fail('observation did not arrive: ' + label);
}
export const eventAfter = (name, sequence) => {
  const value = snapshot();
  assert.equal(value.error, null);
  return value.events.some(event => event.seq > sequence && event.name === name) && value;
};
