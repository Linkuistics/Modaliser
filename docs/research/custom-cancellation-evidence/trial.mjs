// Explicit GUI trial pacing, never a candidate readiness delay.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { pause } from './guest.mjs';
import { capture, imageDocument } from './capture.mjs';
const [name, initial = 'hidden', arm = 'candidate'] = process.argv.slice(2);
const started = new Date().toISOString();
assert(/^[a-z0-9-]+$/.test(name ?? ''));
assert(['hidden', 'selected'].includes(initial));
assert(['candidate', 'original', 'native'].includes(arm));
const press = async key => { run('input', 'key-down', key); await pause(150); run('input', 'key-up', key); await pause(1000); };
run('input', 'click', '644', '141'); await pause(1000);
run('input', 'scroll', '985', '400', '--dy', '400'); await pause(1000);
if (initial === 'hidden') { run('input', 'click', '759', '141'); await pause(1000); }
await press('f8');
const marker = name.toUpperCase().replaceAll('-', '_');
run('input', 'type', marker); await pause(1000); await press('down');
const start = await capture(`${name}-start`, arm === 'native' ? 'candidate' : arm);
const bytes = start.terminal.trim().split('\n').map(JSON.parse).map(x => x.text).join('');
assert(bytes.endsWith(marker + '\x1b[B'), 'fresh terminal marker and arrow required');
assert(JSON.parse(start.terminal.trim().split('\n').at(-1)).time >= Date.parse(started));
if (arm === 'native') await press('f9');
else {
  await press('f6');
  run('screen', 'capture', '-o', new URL(`${name}-overlay.png`, import.meta.url).pathname);
  await press('h');
}
const before = await capture(`${name}-before`, arm === 'native' ? 'candidate' : arm);
assert.equal(before.terminal, start.terminal, 'selection keys must not reach terminal');
assert(before.tabs.focused && before.tabs.groups.length === 1 && before.tabs.groups[0].active);
assert.deepEqual(before.tabs.groups[0].tabs.map(x => [x.label, x.active]), [['focus.svg', true], ['alpha.txt', false]]);
assert.equal(imageDocument(before).length, 1);
assert.equal(imageDocument(before)[0].scroll.y, 0, 'discriminating scroll begins at top');
assert.equal(imageDocument(before)[0].image.zoom, '1', '100 percent zoom');
await press('space');
const after = await capture(`${name}-after`, arm === 'native' ? 'candidate' : arm);
const result = { name, initial, arm, started, ended: new Date().toISOString(), start: start.sample, before: before.sample, after: after.sample,
  terminalUnchanged: after.terminal === before.terminal, scrollBefore: imageDocument(before)[0].scroll.y,
  scrollAfter: imageDocument(after)[0].scroll.y, zoomBefore: imageDocument(before)[0].image.zoom,
  zoomAfter: imageDocument(after)[0].image.zoom,
  hostEvents: before.host.events.filter(x => x.seq > start.host.lastSequence),
  peerEvents: before.peer?.events.filter(x => x.sequence > (start.peer?.sequence ?? 0)) };
writeFileSync(new URL(`${name}.json`, import.meta.url), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
