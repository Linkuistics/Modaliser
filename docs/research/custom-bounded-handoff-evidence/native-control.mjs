// GUI measurement pacing only; there is no readiness sleep in the native path.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { run } from './drive.mjs';

const [name, initial = 'hidden'] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(name ?? '') || !['hidden', 'selected'].includes(initial)) {
  throw new Error('trial-name [hidden|selected]');
}
const settle = () => new Promise(resolve => setTimeout(resolve, 700));
const press = async key => {
  run('input', 'key-down', key);
  await new Promise(resolve => setTimeout(resolve, 150));
  run('input', 'key-up', key);
  await settle();
};
const capture = stage => {
  const sample = `${name}-${stage}`;
  const result = spawnSync(process.execPath,
    [new URL('./capture.mjs', import.meta.url).pathname, sample, 'listen'], { stdio: 'inherit' });
  assert.equal(result.status, 0, `${sample} capture completed`);
  return JSON.parse(readFileSync(new URL(`${sample}-state.json`, import.meta.url), 'utf8'));
};
run('input', 'click', '641', '141'); await settle();
run('input', 'scroll', '985', '400', '--dy', '80'); await settle();
if (initial === 'hidden') { run('input', 'click', '759', '141'); await settle(); }
// Terminal focus is established by its subsequent bytes, not the click alone.
run('input', 'click', '795', '915'); await settle();
run('input', 'type', name.toUpperCase().replaceAll('-', '_')); await settle();
await press('down');
const start = capture('start');
const terminal = (start.terminal ?? '').trim().split('\n').filter(Boolean).map(JSON.parse);
assert(terminal.map(event => event.text).join('').endsWith(name.toUpperCase().replaceAll('-', '_') + '\x1b[B'),
  'fresh terminal marker and arrow before selection');
// Separate explicitly invoked native command, never overlay delivery.
await press(initial === 'selected' ? 'f9' : 'f10');
const before = capture('before');
assert.equal(before.terminal, start.terminal, 'overlay keys did not reach terminal');
const selected = JSON.parse(before.tabs);
assert(selected.focused && selected.groups.length === 1 && selected.groups[0].active,
  'originating single-group window stays focused');
assert.deepEqual(selected.groups[0].tabs.map(tab => [tab.label, tab.active]),
  [['focus.svg', true], ['alpha.txt', false]], 'actual image selection completed');
await press('space');
capture('after');
run('file','download','/tmp/k41-native.jsonl',new URL(`${name}-commands.jsonl`,import.meta.url).pathname);
