import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { snapshot, pause } from './control.mjs';
import { carrierControl, parts, read } from './guest.mjs';
import { palette, until, eventAfter } from './ui.mjs';
import { verifySelection } from './verify.mjs';
const [label, target] = process.argv.slice(2);
assert(/^[a-z-]+$/.test(label) && ['alpha.txt', 'beta.txt'].includes(target));
const value = { label, target };
try {
  await palette('Terminal: Focus Terminal');
  value.terminalInitial = read('/tmp/k135-terminal-input').toString();
  value.terminalMarker = 'TERMINAL-' + randomUUID();
  run('input', 'type', value.terminalMarker);
  run('input', 'key', 'Down');
  value.terminalBefore = await until(() => {
    const bytes = read('/tmp/k135-terminal-input').toString();
    return bytes.endsWith(value.terminalMarker + '\x1b[B') && bytes;
  }, 'keyboard initially reaches terminal');
  value.listing = parts().result;
  value.peer = value.listing.peer;
  const index = value.listing.editors.findIndex(editor => editor.label === target);
  assert(index >= 0 && index < 4);
  value.savedRow = value.listing.editors[index];
  value.token = value.savedRow.token;
  value.key = ['h', 'j', 'k', 'l'][index];
  value.before = snapshot();
  value.companionBefore = carrierControl('state', value.peer);
  value.coldRefusals = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const sequence = snapshot().lastSequence;
    run('input', 'key', 'f6');
    const acquired = await until(() => {
      const state = snapshot();
      return (state.ready || state.events.some(event => event.seq > sequence && event.name === 'bind-refused')) && state;
    }, 'source acquisition either ready or refused');
    if (acquired.ready) break;
    run('input', 'key', value.key);
    const refused = await until(() => eventAfter('refused-unavailable', sequence), 'cold row refused');
    value.coldRefusals.push({ acquired, refused, selected: parts(value.peer).result });
    assert.equal(attempt, 0, 'only one explicit new-listing retry is permitted by this trial');
  }
  value.ready = snapshot();
  assert(value.ready.ready);
  run('screenshot', '-o', new URL(`${label}-overlay.png`, import.meta.url).pathname);
  value.selectionSequence = value.ready.lastSequence;
  run('input', 'key', value.key);
  await until(() => eventAfter('result-returned', value.selectionSequence), 'real carrier returned');
  value.selection = parts(value.peer).result;
  value.selected = value.selection.editors.some(editor => editor.token === value.token && editor.path === value.savedRow.path && editor.group === value.savedRow.group && editor.active);
  value.input = 'EDITOR-' + randomUUID();
  run('input', 'type', value.input);
  run('input', 'key', 's', '--modifiers', 'cmd');
  value.editorAfter = await until(() => {
    const bytes = read(value.savedRow.path).toString();
    return bytes.includes(value.input) && bytes;
  }, 'trusted keyboard input saved in selected editor');
  value.terminalAfter = read('/tmp/k135-terminal-input').toString();
  value.after = snapshot();
  value.companionAfter = carrierControl('state', value.peer);
  run('screenshot', '-o', new URL(`${label}-after.png`, import.meta.url).pathname);
  verifySelection(value);
  console.log(`${label}: actual row ${value.key}, saved group ${value.savedRow.group}, ${target}, carrier return and text keyboard verified.`);
} catch (error) { value.error = String(error); throw error; }
finally { writeFileSync(new URL(`${label}.json`, import.meta.url), JSON.stringify(value, null, 2) + '\n'); }
