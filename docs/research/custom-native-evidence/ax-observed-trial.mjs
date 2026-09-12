// All interaction goes through the pinned TestAnyware driver. No host GUI.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';

const [label, action, instrument = 'no'] = process.argv.slice(2);
if (!/^[a-z][a-z-]+$/.test(label ?? '') ||
    !['ax-self', 'ax-application'].includes(action) || !['yes', 'no'].includes(instrument)) {
  throw new Error('trial label overlay|group|next [yes|no]');
}
const root = fileURLToPath(new URL('.', import.meta.url));
const quote = value => `'${value.replaceAll("'", "'\\''")}'`;
const node = 'exec env ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code"';
const settle = () => new Promise(resolve => setTimeout(resolve, 700));
const save = (name, value) => writeFileSync(`${root}${name}.json`, JSON.stringify(value, null, 2));

async function sample(phase) {
  const name = `${label}-${phase}`;
  run('screen', 'capture', '-o', `${root}${name}.png`);
  run('file', 'download', '/tmp/k41-tabs.json', `${root}${name}-tabs.json`);
  run('file', 'download', '/tmp/k38-terminal-events.jsonl', `${root}${name}-terminal.jsonl`);
  // A unique response label proves this read completed even if the launcher
  // times out after writing the response. Preserve every launcher outcome.
  try { save(`${name}-parts-command`, run('file', 'exec', `${node} /tmp/k41-read-parts.mjs ${quote(name)}`, '--timeout', '4')); }
  catch (error) { save(`${name}-parts-command`, { error: String(error) }); }
  run('file', 'download', '/tmp/k41-parts.json', `${root}${name}-parts.json`);
  if (JSON.parse(readFileSync(`${root}${name}-parts.json`, 'utf8')).sample !== name) {
    throw new Error('Stale parts sample');
  }
  if (instrument === 'yes') {
    try { save(`${name}-runtime-command`, run('file', 'exec', `${node} /tmp/k43-runtime.mjs ${quote(name)} listen`, '--timeout', '10')); }
    catch (error) { save(`${name}-runtime-command`, { error: String(error) }); }
    run('file', 'download', `/tmp/k43-runtime-${name}.json`, `${root}${name}-runtime.json`);
    const reading = JSON.parse(readFileSync(`${root}${name}-runtime.json`, 'utf8'));
    if (reading.sample !== name || !reading.results.length) throw new Error('Missing runtime reading');
  }
}

run('input', 'key', 'f7');
await settle();
run('input', 'type', label.toUpperCase().replaceAll('-', ''));
run('input', 'key', 'down');
await settle();
await sample('before');
if (action.startsWith('ax-')) {
  run('input', 'key', 'f6');
  await settle();
  run('screen', 'capture', '-o', `${root}${label}-overlay.png`);
  run('input', 'key', 'h');
} else run('input', 'key', action === 'group' ? 'f9' : 'f8');
await settle();
await sample('selected');
const mode = action.slice(3);
const command = '/tmp/k45-ax-focus --owned-guest 753 ' + quote('[Extension Development Host] focus.svg — k41-project') + ' ' + mode + ' > /tmp/k45-ax-action.json';
save(label+'-ax-command',run('file','exec',command,'--timeout','8'));
run('file','download','/tmp/k45-ax-action.json',root+label+'-ax-action.json');
await settle();
save(label+'-native-read-command',run('file','exec','/tmp/k45-ax-focus --owned-guest 753 '+quote('[Extension Development Host] focus.svg — k41-project')+' read > /tmp/k45-ax-read.json','--timeout','8'));
run('file','download','/tmp/k45-ax-read.json',root+label+'-ax-read.json');
await sample('focused');
run('input', 'key', 'space');
await settle();
await sample('after');
run('file', 'download', '/tmp/k41-native.jsonl', `${root}${label}-native.jsonl`);
save(`${label}-trial`, { label, action, instrument, terminalLabel: label.toUpperCase().replaceAll('-', '') });
console.log(JSON.stringify({ label, completed: true }));
