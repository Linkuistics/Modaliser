// Owned guest diagnostic only. Read this app's two TCC rows; never mutate TCC.
// Explicit grants still occur through System Settings. No shipping API depends
// on this private diagnostic schema or the VM's passwordless test administrator.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { run } from './drive.mjs';
import { read, pause } from './guest.mjs';
export async function consent() {
  const publication = '/tmp/k167-consent-' + randomUUID();
  const started = new Date().toISOString();
  const query = "SELECT service,client,auth_value,last_modified FROM access WHERE client='dev.antony.Modaliser' AND service IN ('kTCCServiceAccessibility','kTCCServiceListenEvent') ORDER BY service;";
  const command = `sudo -n sqlite3 -readonly -json '/Library/Application Support/com.apple.TCC/TCC.db' "${query}" > ${publication}.next 2> ${publication}.err && mv ${publication}.next ${publication}.json`;
  run('file', 'exec', command, '--detach', '--timeout', '2');
  for (let n = 0; n < 30; n++) {
    await pause(200);
    try {
      const rows = JSON.parse(read(publication + '.json'));
      assert.equal(read(publication + '.err').toString(), '');
      assert([1, 2].includes(rows.length));
      assert(rows.some(row => row.service === 'kTCCServiceAccessibility'));
      assert(rows.every(row => row.client === 'dev.antony.Modaliser' && [0, 2].includes(row.auth_value)));
      return { publication, command, started, ended: new Date().toISOString(), rows };
    } catch (error) { if (!String(error).includes('no such file')) throw error; }
  }
  assert.fail('complete read-only consent publication required');
}
