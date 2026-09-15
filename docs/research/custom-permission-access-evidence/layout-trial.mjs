// The driver supplies physical input. Runtime observations are passive.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { pause } from './guest.mjs';
import { capture, imageDocument } from './capture.mjs';
import { startLayout, waitLayout } from './layout.mjs';
import { workbench } from './evidence-check.mjs';

export const id = document => new URL(document.url).searchParams.get('id');
export const press = async key => {
  run('input', 'key-down', key); await pause(120);
  run('input', 'key-up', key); await pause(700);
};
export function verify(result, start, before, after) {
  const { targetColumn, targetRef, started } = result;
  const bytes = start.terminal.trim().split('\n').map(JSON.parse);
  assert(bytes.map(row => row.text).join('').endsWith(result.marker + '\x1b[B'));
  assert(Number.isFinite(bytes.at(-1).time) && bytes.at(-1).time <= workbench(start).time, 'terminal marker precedes its guest snapshot');
  assert.equal(before.terminal, start.terminal, 'overlay selection is consumed');
  assert.equal(after.terminal, before.terminal, 'Space does not reach terminal');
  assert(before.tabs.focused, 'originating window stays focused');
  const group = before.tabs.groups.find(group => group.column === targetColumn);
  assert(group?.active && group.ref === targetRef, 'saved live group, at its current column');
  assert.equal(group.tabs.find(tab => tab.active)?.label, 'focus.svg');
  const host = before.host.events.filter(event => event.seq > start.host.lastSequence);
  const mapped = host.filter(event => event.name === 'image-observed' && event.mapping);
  assert.equal(mapped.length, 1, 'one completed native mapping');
  const mapping = mapped[0].mapping;
  assert.equal(mapping.column, targetColumn);
  assert.equal(mapping.groups, before.tabs.groups.length);
  assert.equal(host.filter(event => event.name === 'native-enter').length, 1, 'one native claim');
  assert.equal(host.filter(event => event.name === 'native-return').length, 1);
  assert.equal(before.host.retained, 0, 'transaction returned');
  assert.equal(before.host.feedback, null);
  const oldImages = imageDocument(before), newImages = imageDocument(after);
  assert.deepEqual(oldImages.map(id).sort(), newImages.map(id).sort(), 'same image documents');
  assert(oldImages.some(image => id(image) === mapping.container), 'mapped native container has an observed image');
  for (const oldImage of oldImages) {
    const newImage = newImages.find(image => id(image) === id(oldImage));
    assert.equal(newImage.image.zoom, oldImage.image.zoom, 'zoom unchanged in every image');
    const fresh = (newImage.events ?? []).filter(event => event.time > oldImage.time && ['keydown', 'keyup'].includes(event.type));
    if (id(oldImage) === mapping.container) {
      assert.equal(oldImage.image.zoom, '1', 'discriminating image zoom');
      assert.equal(oldImage.scroll.y, 0, 'discriminating scroll starts at top');
      assert(newImage.scroll.y > 0, 'selected image scrolls');
      assert(oldImage.focused && newImage.focused, 'selected image holds focus');
      assert.deepEqual(fresh.map(event => [event.key, event.type]), [[' ', 'keydown'], [' ', 'keyup']]);
      assert(fresh.every(event => event.trusted && event.focused && event.time <= newImage.time &&
        !event.ctrl && !event.meta && !event.alt && !event.shift), 'trusted unmodified Space inside the observed interval');
    } else {
      assert(!oldImage.focused && !newImage.focused, 'other image stays unfocused');
      assert.equal(newImage.scroll.y, oldImage.scroll.y, 'other image does not scroll');
      assert.equal(fresh.length, 0, 'other image receives no key');
    }
  }
  return { mapping, imageCount: oldImages.length,
    scroll: newImages.find(image => id(image) === mapping.container).scroll.y,
    nativeReads: mapped[0].reads, seconds: mapped[0].seconds };
}
export async function trial(name, key, targetColumn, targetRef, workspace = 'k141-one', movement) {
  const result = { name, key, targetColumn: Number(targetColumn), targetRef: Number(targetRef), workspace,
    started: new Date().toISOString(), marker: name.toUpperCase().replaceAll('-', '_') };
  await press('f8'); run('input', 'type', result.marker); await press('down');
  const start = await capture(name + '-start', 'candidate', workspace);
  const request = movement ? startLayout(movement, undefined, 1800) : null;
  await press('f6');
  run('screen', 'capture', '-o', new URL(name + '-overlay.png', import.meta.url).pathname);
  if (request) {
    result.movement = await waitLayout(request);
    const original = start.tabs.groups.find(group => group.ref === result.targetRef);
    const moved = result.movement.groups.find(group => group.ref === result.targetRef);
    assert(original && moved && original.column !== moved.column, 'saved group actually moved after overlay listing');
  }
  for (const letter of key) await press(letter);
  const before = await capture(name + '-before', 'candidate', workspace);
  await press('space');
  const after = await capture(name + '-after', 'candidate', workspace);
  result.ended = new Date().toISOString();
  result.proof = verify(result, start, before, after);
  writeFileSync(new URL(name + '.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
  return result;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await trial(...process.argv.slice(2));
