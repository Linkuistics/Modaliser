// A real focus-only counterexample to tab/unchanged-stdin evidence alone.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { read, pause } from './guest.mjs';
import { snapshot } from './control.mjs';
const started = new Date().toISOString();
assert(snapshot().disposed, 'this control follows the completed selection cohort');
const text = value => value.trim().split('\n').map(JSON.parse).map(e => e.text).join('');
run('input', 'key', 'f8');
run('input', 'type', 'FOCUS_CONTRAST_BEFORE');
run('input', 'key', 'down');
await pause(200);
const before = read('/tmp/k141-terminal-events.jsonl').toString();
assert(text(before).endsWith('FOCUS_CONTRAST_BEFORE\x1b[B'));
assert(JSON.parse(before.trim().split('\n').at(-1)).time >= Date.parse(started));
const tabsBefore = JSON.parse(read('/tmp/k41-tabs.json'));
run('input', 'key', 'f9');
await pause(250);
run('input', 'key', 'down');
await pause(200);
const away = read('/tmp/k141-terminal-events.jsonl').toString();
const tabsAway = JSON.parse(read('/tmp/k41-tabs.json'));
assert.equal(away, before, 'Down misses stdin after native group focus');
assert.deepEqual(tabsAway.groups, tabsBefore.groups, 'focus-only change leaves tabs untouched');
run('input', 'key', 'f8');
run('input', 'type', 'FOCUS_CONTRAST_AFTER');
run('input', 'key', 'down');
await pause(200);
const restored = read('/tmp/k141-terminal-events.jsonl').toString();
assert.equal(text(restored), text(away) + 'FOCUS_CONTRAST_AFTER\x1b[B');
writeFileSync(new URL('focus-contrast.json', import.meta.url), JSON.stringify({started,
  ended: new Date().toISOString(), before, away, restored, tabsBefore, tabsAway,
  nativeCommands: read('/tmp/k41-native.jsonl').toString()}, null, 2) + '\n');
console.log('native group focus preserves tabs but misses stdin; terminal refocus restores fresh input');
