// Metadata verification; screenshot comparisons remain visual evidence.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('.', import.meta.url));
const read = name => readFileSync(resolve(root, name), 'utf8');
const json = name => JSON.parse(read(name));
const lines = name => read(name).trim().split('\n').map(JSON.parse);
const nativeWindowTitle = '[Extension Development Host] focus.svg — k41-project';
const trials = [
  ['base-group', 'group', false, true],
  ['base-hidden', 'overlay', false, true],
  ['ax-hidden', 'overlay', true, false],
  ['ax-control-self', 'ax-self', true, true, true],
  ['hidden-self', 'ax-self', true, true, false],
  ['hidden-self-repeat', 'ax-self', true, true, true],
  ['hidden-application', 'ax-application', true, true, true],
  ['recreated-self', 'ax-self', true, true, true],
  ['recreated-self-repeat', 'ax-self', true, true, false],
];

function values(reading) {
  assert(reading.results.length > 0, 'No runtime targets');
  return reading.results.flatMap(target => target.entries.map(entry => {
    assert(!entry.result.exceptionDetails, 'Runtime evaluation threw');
    const value = entry.result.result.value;
    assert(value?.document, 'Expected a document context');
    return { target: target.target, context: entry.context, value };
  }));
}
function image(reading) {
  const matches = values(reading).filter(entry => entry.value.image?.width === 400 && entry.value.image.height === 2400);
  assert.equal(matches.length, 1, 'Expected exactly one fixture image');
  return matches[0];
}
function page(reading) {
  const matches = values(reading).filter(entry => entry.target.type === 'page');
  assert.equal(matches.length, 1, 'Expected exactly one workbench');
  return matches[0];
}
function spaces(entry, start) {
  return entry.value.events.filter(event => event.time > start &&
    event.type === 'keydown' && event.code === 'Space' && event.trusted);
}
function assertBodySpace(event, label) {
  assert.equal(event.target?.tag, 'BODY', `${label}: trusted Space target must be BODY`);
  assert.equal(event.key, ' ', `${label}: trusted Space must produce a space character`);
  for (const modifier of ['ctrl', 'meta', 'alt', 'shift']) {
    assert.equal(event[modifier], false, `${label}: trusted Space must have no ${modifier} modifier`);
  }
}

for (const kind of ['local', 'guest']) {
  const rows = stage => { const value = json(`${stage}-${kind}.json`); return value.files ?? value; };
  const before = rows('before');
  assert.equal(new Set(before.map(file => file.path)).size, before.length, 'Duplicate subject');
  assert.deepEqual(rows('after'), before, `${kind} subjects changed during recreation`);
}
const previousLocal = JSON.parse(readFileSync(new URL('../custom-focus-evidence/local-before.json', import.meta.url)));
const local = new Map(json('before-local.json').map(file => [file.path, file.sha256]));
for (const file of previousLocal) assert.equal(local.get(file.path), file.sha256, `Original local input changed: ${file.path}`);
const guest = new Map(json('before-guest.json').files.map(file => [file.path, file.sha256]));
const companionPrefix = '/tmp/k41-extensions/antony.modaliser-companion-dev/';
let companionFiles = 0;
for (const [path, hash] of guest) {
  if (!path.startsWith(companionPrefix)) continue;
  assert.equal(local.get(`vscode-extension/${path.slice(companionPrefix.length)}`), hash, `Companion differs: ${path}`);
  companionFiles++;
}
assert(companionFiles > 0);
assert.equal(guest.get(`${companionPrefix}out/src/editorActivation.js`),
  '3b2e5b62505a1146740e0045f33a03523e5bcc04fad76e92c4e96f0462867b1f');
assert.equal(guest.get('/Applications/Visual Studio Code.app/Contents/Resources/app/extensions/media-preview/media/imagePreview.js'),
  'a4148ee6aff9afb56f9face6a5171d9ac8b19632a15fcb34e7cbef7c4aa2d886');
assert.equal(json('code-product.json').commit, '645f29cc3176500b4b5762ba887cf2a7f0ffdf2c');

for (const prefix of ['action', 'observed']) {
  assert.deepEqual(json(prefix+'-after-local.json'), json(prefix+'-before-local.json'), prefix+': native inputs changed');
}
assert.deepEqual(json('native-before-guest.json').files, json('native-after-guest.json').files);
assert.equal(json('native-after-guest.json').files[0].sha256,
  json('action-before-local.json').find(row=>row.path==='/tmp/modaliser-k45-ax-focus').sha256);
const summary = [];
for (const [label, action, observed, expectedScroll, selectedFocus] of trials) {
  const trial = json(`${label}-trial.json`);
  assert.equal(trial.label, label);
  assert.equal(trial.action, action);
  assert.equal(trial.instrument, observed ? 'yes' : 'no');
  const beforeTerminal = read(`${label}-before-terminal.jsonl`);
  const terminal = lines(`${label}-before-terminal.jsonl`);
  const decoded = terminal.map(event => Buffer.from(event.hex, 'hex').toString('utf8')).join('');
  assert(decoded.endsWith(`${trial.terminalLabel}\u001b[B`), `${label}: no fresh terminal/Down control`);
  const parts = {};
  for (const phase of action.startsWith('ax-') ? ['before', 'selected', 'focused', 'after'] : ['before', 'focused', 'after']) {
    assert(existsSync(resolve(root, `${label}-${phase}.png`)), `${label}: missing screenshot`);
    const sample = json(`${label}-${phase}-parts.json`);
    assert.equal(sample.sample, `${label}-${phase}`, 'Stale parts sample');
    parts[phase] = sample.reply.result;
    assert.equal(parts[phase].focused, true);
    assert.deepEqual(parts[phase].editors.map(({ group, label, path }) => ({ group, label, path })), [
      { group: 1, label: 'focus.svg', path: '/tmp/k41-project/focus.svg' },
      { group: 1, label: 'alpha.txt', path: '/tmp/k41-project/alpha.txt' },
    ], label+': wrong fixture selectors');
    const tabs = json(`${label}-${phase}-tabs.json`);
    assert.equal(tabs.version, '1.137.0');
    assert.equal(tabs.groups.length, 1);
    assert.equal(tabs.groups[0].column, 1);
    assert.deepEqual(tabs.groups[0].tabs.map(({ index, label }) => ({ index, label })), [
      { index: 0, label: 'focus.svg' }, { index: 1, label: 'alpha.txt' },
    ], label+': wrong observer fixture slots');
    assert.equal(tabs.groups[0].tabs[0].label, 'focus.svg');
    assert.deepEqual(tabs.groups[0].tabs[0].kinds, ['TabInputCustom']);
    assert.equal(tabs.groups[0].tabs[0].viewType, 'imagePreview.previewEditor');
    if (phase === 'before') {
      const initiallySelected = ['base-group', 'ax-control-self'].includes(label) ? 0 : 1;
      assert.equal(tabs.groups[0].tabs.findIndex(tab => tab.active), initiallySelected,
        label+': wrong initial selected tab');
    }
    if (phase !== 'before') {
      assert.equal(read(`${label}-${phase}-terminal.jsonl`), beforeTerminal, `${label}: later terminal input`);
      assert.equal(parts[phase].peer, parts.before.peer, `${label}: peer changed`);
      assert.deepEqual(parts[phase].editors.map(({ active, ...selector }) => selector),
        parts.before.editors.map(({ active, ...selector }) => selector), `${label}: selectors changed`);
      assert.equal(parts[phase].editors[0].active, true);
      assert.equal(tabs.groups[0].tabs[0].active, true);
    }
  }
  if (action === 'overlay' || action.startsWith('ax-')) assert(existsSync(resolve(root, `${label}-overlay.png`)));
  if (action === 'group') {
    const native = lines(`${label}-native.jsonl`).filter(event =>
      event.time >= json(`${label}-before-parts.json`).time && event.id === 'workbench.action.focusActiveEditorGroup');
    assert.deepEqual(native.map(event => event.phase), ['before', 'settled'], `${label}: group command boundary missing`);
  }
  const row = { label, action, runtimeObserved: observed, visualScrollExpected: expectedScroll };
  if (observed) {
    const readings = Object.fromEntries(['before', 'focused', 'after'].map(phase => {
      const reading = json(`${label}-${phase}-runtime.json`);
      assert.equal(reading.sample, `${label}-${phase}`, 'Stale runtime sample');
      return [phase, reading];
    }));
    assert.equal(page(readings.before).value.active.classes, 'xterm-helper-textarea');
    const focused = image(readings.focused);
    const after = image(readings.after);
    assert.equal(focused.context.uniqueId, after.context.uniqueId, `${label}: image document changed around key`);
    assert.equal(focused.value.ready, 'complete');
    assert(focused.value.body.classes.split(' ').includes('ready'));
    assert.equal(focused.value.image.complete, true);
    assert.equal(focused.value.image.zoom, '1');
    assert.equal(after.value.image.zoom, '1');
    assert(focused.value.scroll.y + focused.value.scroll.height < focused.value.scroll.fullHeight);
    const imageSpaces = spaces(after, focused.value.time);
    const workbenchSpaces = spaces(page(readings.after), page(readings.focused).value.time);
    assert.equal(imageSpaces.length, expectedScroll ? 1 : 0, `${label}: unexpected trusted Space count in image`);
    assert.equal(workbenchSpaces.length, expectedScroll ? 0 : 1, `${label}: unexpected trusted Space count in workbench`);
    const deliveredSpace = expectedScroll ? imageSpaces[0] : workbenchSpaces[0];
    assertBodySpace(deliveredSpace, label);
    assert.equal(focused.value.focused, expectedScroll);
    assert.equal(after.value.focused, expectedScroll);
    const difference = after.value.scroll.y - focused.value.scroll.y;
    assert.equal(difference, expectedScroll ? 441 : 0, `${label}: unexpected scroll delta`);
    if (action.startsWith('ax-')) {
      const selectedReading = json(label+'-selected-runtime.json');
      assert.equal(selectedReading.sample, label+'-selected', 'Stale selected sample');
      const selected = image(selectedReading);
      assert.equal(selected.value.focused, selectedFocus, label+': misclassified restoration control');
      assert.equal(selected.context.uniqueId, focused.context.uniqueId, label+': target recreated around AX action');
      assert.equal(selected.value.scroll.y, focused.value.scroll.y, label+': AX action moved content');
      assert.equal(selected.value.image.zoom, '1', label+': selected zoom changed');
      const ax = json(label+'-ax-action.json');
      const command = json(label+'-ax-command.json');
      const launcherTimeout = ['hidden-application', 'recreated-self-repeat'].includes(label);
      assert.equal(command.exit_code, launcherTimeout ? -1 : 0, label+': unexpected native launcher outcome');
      assert.equal(command.timed_out, launcherTimeout, label+': unexpected native launcher timeout');
      row.nativeProcessReportedComplete = !launcherTimeout;
      assert.equal(ax.mode, action.slice(3));
      assert.equal(ax.pid, 753);
      assert.equal(ax.window.AXRole, 'AXWindow');
      assert.equal(ax.window.AXTitle, nativeWindowTitle, label+': wrong native action window');
      assert.equal(ax.actionResult, 0);
      assert.equal(ax.before.AXFocused, selectedFocus);
      assert.equal(ax.before.AXRole, 'AXWebArea');
      assert.equal(ax.before.AXTitle, 'Image Preview');
      assert.equal(ax.images.length, 1);
      assert(ax.images[0].AXDescription.startsWith('/focus.svg?version'));
      assert(ax.time*1000 >= selected.value.time && ax.time*1000 <= focused.value.time,
        label+': stale native action record');
      if (['hidden-application', 'recreated-self', 'recreated-self-repeat'].includes(label)) {
        assert(existsSync(resolve(root,label+'-ax-read.json')), label+': required native focus reading missing');
      }
      if (existsSync(resolve(root,label+'-ax-read.json'))) {
        const native = json(label+'-ax-read.json');
        assert.equal(json(label+'-native-read-command.json').exit_code, 0);
        assert.equal(json(label+'-native-read-command.json').timed_out, false);
        assert.equal(native.mode,'read');
        assert.equal(native.pid,ax.pid);
        assert.equal(native.window.AXRole, 'AXWindow');
        assert.equal(native.window.AXTitle, nativeWindowTitle, label+': wrong native read window');
        assert.equal(native.before.AXRole, ax.before.AXRole);
        assert.equal(native.before.AXTitle, ax.before.AXTitle);
        assert.equal(native.before.AXFocused,true,label+': later native focus not observed');
        assert.equal(native.images.length, 1);
        assert.equal(native.images[0].AXDescription,ax.images[0].AXDescription);
        assert(native.time>ax.time && native.time*1000<=focused.value.time);
        row.nativeFocusObservedBeforeKey = true;
      }
      row.restoredFromUnfocused = !selectedFocus;
    }
    row.yBefore = focused.value.scroll.y;
    row.yAfter = after.value.scroll.y;
    row.trustedKeyDestination = `${expectedScroll ? 'image' : 'workbench'} ${deliveredSpace.target.tag}`;
  }
  summary.push(row);
}
assert.equal(json('recreate-image-closed-tabs.json').groups[0].tabs.length, 1);
assert.equal(json('recreate-image-closed-tabs.json').groups[0].tabs[0].label, 'alpha.txt');
assert.equal(json('recreate-both-closed-tabs.json').groups[0].tabs.length, 0);
assert.notEqual(image(json('hidden-self-focused-runtime.json')).context.uniqueId,
  image(json('recreated-self-focused-runtime.json')).context.uniqueId);
assert(json('clone-stop.json').ok, 'Owned clone not stopped');
console.log(JSON.stringify({ verified: true, trials: summary, localFiles: local.size,
  guestFiles: guest.size, originalCompanionFiles: companionFiles }, null, 2));
