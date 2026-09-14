import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function verifySelection(record) {
  assert.equal(record.error, undefined);
  const events = record.after.events.filter(event => event.seq > record.before.lastSequence);
  assert(record.before.ready || events.some(event => event.name === 'automatic-bind'), 'listing automatically acquires its source');
  const ready = record.ready.events.findLast(event => event.name === 'binding-ready');
  const admitted = events.find(event => event.name === 'admitted');
  const connected = events.find(event => event.name === 'connect');
  const retired = events.find(event => event.name === 'peer-retired');
  const returned = events.find(event => event.name === 'result-returned');
  assert(ready && admitted && connected && retired && returned, 'actual carrier returns after the admitted row');
  assert(ready.seq < admitted.seq && admitted.seq < connected.seq && connected.seq < retired.seq && retired.seq < returned.seq);
  assert.equal(admitted.peer, record.peer);
  assert.equal(admitted.token, record.token);
  assert.equal(connected.token, record.token);
  assert.equal(record.after.retained, 0);
  assert.equal(record.after.dropped, 0);
  assert.equal(record.after.error, null);
  assert.equal(record.terminalBefore, record.terminalInitial + record.terminalMarker + '\x1b[B');
  assert.equal(record.ready.boundPeer, record.peer);
  assert.equal(record.selection.peer, record.peer);
  assert(record.selection.editors.some(editor => editor.token === record.token && editor.group === record.savedRow.group && editor.path === record.savedRow.path && editor.active));
  const companion = record.companionAfter.events.filter(event => event.sequence > record.companionBefore.sequence);
  assert(companion.some(event => event.name === 'command-enter'), 'actual VS Code command runs');
  assert(companion.some(event => event.name === 'workbench-return'), 'actual VS Code command returns');
  assert(companion.some(event => event.name === 'activation-return' && event.value === record.token));
  assert(!events.some(event => event.name === 'native-enter'), 'ordinary text path uses no experimental native effect');
  assert(record.selected, 'saved group/slot/name is selected');
  assert(record.editorAfter.includes(record.input), 'trusted keyboard input reaches the selected text');
  assert.equal(record.terminalAfter, record.terminalBefore, 'selection sends no new terminal input');
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2]) {
  verifySelection(JSON.parse(readFileSync(process.argv[2], 'utf8')));
  console.log('Automatic source, actual carrier, selected text and keyboard input verified.');
}
