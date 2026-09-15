import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { run } from './drive.mjs';
import { pause } from './control.mjs';
const label = process.argv[2];
assert(/^[a-z-]+-(before|after)$/.test(label));
const guest = `/tmp/k141-identity-${randomUUID()}`;
const command = `find '/Applications/Visual Studio Code.app' /Applications/Modaliser.app /tmp/k141-extensions /Users/admin/.config/modaliser/sys -type f -exec shasum -a 256 {} + > ${guest}.next && shasum -a 256 /tmp/k160-permission-stimulus /Users/admin/.config/modaliser/config.scm /tmp/k141-runtime.mjs /tmp/k141-terminal.mjs /tmp/k148-request.mjs /tmp/k148-dispose-trigger.mjs /tmp/k154-matrix-trigger.mjs /tmp/k145-acquisition-mode.txt /tmp/k141-one/focus.svg /tmp/k141-one/alpha.txt /tmp/k141-two/alpha.txt /tmp/k141-two/beta.txt /tmp/k141-profile/User/settings.json /tmp/k141-profile/User/keybindings.json >> ${guest}.next && mv ${guest}.next ${guest}.txt`;
run('file', 'exec', command, '--detach', '--timeout', '2');
const local = new URL(`${label}-identity.txt`, import.meta.url);
let downloaded = false;
for (let n = 0; n < 240; n++) {
  await pause(500);
  try { run('file', 'download', `${guest}.txt`, local.pathname); downloaded = true; break; }
  catch (error) { if (!String(error).includes('no such file')) throw error; }
}
assert(downloaded, 'complete atomically published identity inventory is required');
const rows = readFileSync(local, 'utf8').trim().split('\n').sort();
assert(rows.every(row => /^[0-9a-f]{64}  \/.+/.test(row)));
writeFileSync(local, rows.join('\n') + '\n');
if (label.endsWith('after')) assert.equal(readFileSync(local, 'utf8'), readFileSync(new URL(label.replace(/after$/, 'before') + '-identity.txt', import.meta.url), 'utf8'));
console.log(`${label}: ${rows.length} guest input identities${label.endsWith('after') ? ', unchanged' : ''}`);
