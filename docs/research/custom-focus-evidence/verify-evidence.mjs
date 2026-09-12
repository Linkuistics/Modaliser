// Verifies selectors, actual command traces, terminal controls and frozen bytes.
// Screenshot outcomes are a separate human/visual observation, not inferred here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const json = name => JSON.parse(read(name));
const rows = text => text.trim().split('\n').filter(Boolean).map(JSON.parse);
const trials = [
  ['base-group', 'NGROUP', true], ['base-next', 'NNEXT', false],
  ['base-selected', 'OSELECT', true], ['base-hidden', 'OHIDDEN', false],
  ['trace-hidden', 'TRACEHIDDEN', false], ['focus-hidden', 'FOCUSHIDDEN', false],
  ['focus-repeat', 'FOCUSREPEAT', false], ['focus-selected', 'FOCUSSELECTED', true],
  ['prefocus-hidden', 'PREHIDDEN', false], ['prefocus-repeat', 'PREREPEAT', false],
  ['prefocus-group', 'PREGROUP', true],
];
const launcherTimeouts = [];
const parts = name => {
  const data = json(name + '-parts.json');
  if (data.sample) {
    assert.equal(data.sample, name, 'stale response file');
    const command = json(name + '-read-command.json');
    if (command.timed_out) launcherTimeouts.push(name);
    assert.ok(data.time >= rows(read(name + '-terminal.jsonl')).at(-1).time);
    return data.reply.result;
  }
  // Legacy samples have a complete response on stdout, even where the launcher
  // failed to observe process exit. Do not call these successful process runs.
  if (data.timed_out) launcherTimeouts.push(name);
  const reply = JSON.parse(data.stdout);
  assert.equal(reply.id, 1);
  return reply.result;
};
let previous = '';
const result = [];
for (const [name, label, selected] of trials) {
  const before = read(name + '-before-terminal.jsonl');
  assert.ok(before.startsWith(previous), name + ': terminal history changed');
  assert.ok(rows(before).map(x => x.text).join('').endsWith(label + '\x1b[B'), name + ': fresh input missing');
  const fresh = rows(before).slice(-(label.length + 1));
  assert.equal(fresh.map(x => x.hex).join(''), Buffer.from(label + '\x1b[B').toString('hex'));
  const bp = parts(name + '-before');
  assert.equal(bp.editors[0].active, selected, name);
  for (const phase of ['before', 'focused', 'after']) {
    assert.equal(read(`${name}-${phase}-terminal.jsonl`), before, name + ': post-action terminal bytes');
    const p = parts(`${name}-${phase}`);
    assert.equal(p.peer, bp.peer);
    assert.equal(p.focused, true);
    assert.equal(p.editors.length, 2);
    assert.deepEqual(p.editors.map(({ active, ...r }) => r), bp.editors.map(({ active, ...r }) => r));
    assert.equal(p.editors[0].label, 'focus.svg');
    assert.equal(p.editors[0].group, 1);
    if (phase !== 'before') assert.equal(p.editors[0].active, true);
    const api = json(`${name}-${phase}-tabs.json`);
    assert.equal(api.version, '1.137.0');
    assert.equal(api.groups.length, 1);
    assert.equal(api.groups[0].column, 1);
    assert.equal(api.groups[0].tabs[0].index, 0);
    assert.equal(api.groups[0].tabs[0].label, 'focus.svg');
    assert.equal(api.groups[0].tabs[0].viewType, 'imagePreview.previewEditor');
    assert.deepEqual(api.groups[0].tabs[0].kinds, ['TabInputCustom']);
    assert.deepEqual(api.groups[0].tabs[1].kinds, ['TabInputText']);
  }
  previous = before;
  result.push({ name, freshInput: true, unchangedTerminal: true, selector: true, peer: bp.peer, token: bp.editors[0].token });
}
const native = rows(read('final-native.jsonl'));
for (const id of ['workbench.action.nextEditorInGroup', 'workbench.action.focusActiveEditorGroup']) {
  assert.ok(native.some(x => x.id === id && x.phase === 'before'));
  assert.ok(native.some(x => x.id === id && x.phase === 'settled'));
}
const calls = rows(read('prefocus-adapter.jsonl'));
assert.equal(calls.length, 20);
for (let i = 0; i < calls.length; i += 2) {
  assert.equal(calls[i].phase, 'before');
  assert.equal(calls[i + 1].phase, 'settled');
  assert.equal(calls[i].id, calls[i + 1].id);
  assert.ok(calls[i + 1].time >= calls[i].time);
  assert.equal(calls[i].valid, true);
  assert.equal(calls[i + 1].valid, true);
  assert.equal(calls[i].groupActive, true);
  assert.equal(calls[i + 1].groupActive, true);
  if (i > 0) assert.ok(calls[i].time >= calls[i - 1].time);
}
const next = 'workbench.action.nextEditorInGroup', focus = 'workbench.action.focusActiveEditorGroup';
assert.deepEqual(calls.filter(x => x.phase === 'before').map(x => x.id),
  [next, next, focus, next, focus, focus, focus, next, focus, next]);
const inventories = {};
for (const stage of ['trace', 'focus', 'prefocus']) {
  const before = json(stage + '-before.json'), after = json(stage + '-after.json');
  assert.equal(before.destination, `/tmp/k41-${stage}-before.json`);
  assert.equal(after.destination, `/tmp/k41-${stage}-after.json`);
  assert.ok(after.time > before.time);
  assert.ok(before.files.length > 0);
  assert.equal(new Set(before.files.map(x => x.path)).size, before.files.length);
  assert.deepEqual(after.files, before.files, stage + ': subjects changed');
  inventories[stage] = before.files.length;
  const installed = before.files.find(x => x.path.endsWith('/out/src/editorActivation.js'));
  assert.equal(installed.sha256, json('variant-hashes.json')[stage]);
}
const sourceBefore = json('local-before.json'), sourceAfter = json('local-after.json');
assert.deepEqual(sourceAfter, sourceBefore, 'original local inputs changed');
const base = JSON.parse(json('base-subjects-before.json').stdout);
assert.deepEqual(JSON.parse(json('base-subjects-after.json').stdout), base);
const companion = sourceBefore.filter(x => x.path === 'vscode-extension/package.json' || x.path.startsWith('vscode-extension/out/src/'));
for (const input of companion) {
  const target = input.path.replace('vscode-extension', '/tmp/k41-extensions/antony.modaliser-companion-dev');
  assert.equal(base.find(x => x.path === target)?.sha256, input.sha256);
}
assert.equal(json('clone-stop.json').stopped, true);
console.log(JSON.stringify({ pass: true, trials: result, inventories, localInputs: sourceBefore.length,
  matchingOriginalCompanionFiles: companion.length, adapterCalls: calls.length / 2,
  launcherTimeouts: [...new Set(launcherTimeouts)],
  scope: 'Complete replies, recorded native calls and immutable files only. Visual scrolling requires screenshot inspection; command settlement is not inner keyboard-focus evidence.' }, null, 2));
