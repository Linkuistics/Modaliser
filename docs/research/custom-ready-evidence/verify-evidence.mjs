// Metadata verification; screenshot comparisons remain visual evidence.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('.', import.meta.url));
const read = name => readFileSync(resolve(root, name), 'utf8');
const json = name => JSON.parse(read(name));
const lines = name => read(name).trim().split('\n').map(JSON.parse);
const trials = [
  ['base-group', 'group', false, true],
  ['base-hidden', 'overlay', false, true],
  ['base-repeat', 'overlay', false, false],
  ['observed-selected', 'overlay', true, true],
  ['observed-hidden', 'overlay', true, false],
  ['observed-recreated', 'overlay', true, false],
  ['observed-recreated-repeat', 'overlay', true, false],
  ['observed-group', 'group', true, true],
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
  assert.deepEqual(rows('diagnosis-after'), before, `${kind} subjects changed during diagnosis`);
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

const summary = [];
for (const [label, action, observed, expectedScroll] of trials) {
  const trial = json(`${label}-trial.json`);
  assert.equal(trial.label, label);
  assert.equal(trial.action, action);
  assert.equal(trial.instrument, observed ? 'yes' : 'no');
  const beforeTerminal = read(`${label}-before-terminal.jsonl`);
  const terminal = lines(`${label}-before-terminal.jsonl`);
  const decoded = terminal.map(event => Buffer.from(event.hex, 'hex').toString('utf8')).join('');
  assert(decoded.endsWith(`${trial.terminalLabel}\u001b[B`), `${label}: no fresh terminal/Down control`);
  const parts = {};
  for (const phase of ['before', 'focused', 'after']) {
    assert(existsSync(resolve(root, `${label}-${phase}.png`)), `${label}: missing screenshot`);
    const sample = json(`${label}-${phase}-parts.json`);
    assert.equal(sample.sample, `${label}-${phase}`, 'Stale parts sample');
    parts[phase] = sample.reply.result;
    assert.equal(parts[phase].focused, true);
    const tabs = json(`${label}-${phase}-tabs.json`);
    assert.equal(tabs.version, '1.137.0');
    assert.equal(tabs.groups.length, 1);
    assert.equal(tabs.groups[0].tabs[0].label, 'focus.svg');
    assert.deepEqual(tabs.groups[0].tabs[0].kinds, ['TabInputCustom']);
    assert.equal(tabs.groups[0].tabs[0].viewType, 'imagePreview.previewEditor');
    if (phase !== 'before') {
      assert.equal(read(`${label}-${phase}-terminal.jsonl`), beforeTerminal, `${label}: later terminal input`);
      assert.equal(parts[phase].peer, parts.before.peer, `${label}: peer changed`);
      assert.deepEqual(parts[phase].editors.map(({ active, ...selector }) => selector),
        parts.before.editors.map(({ active, ...selector }) => selector), `${label}: selectors changed`);
      assert.equal(parts[phase].editors[0].active, true);
      assert.equal(tabs.groups[0].tabs[0].active, true);
    }
  }
  if (action === 'overlay') assert(existsSync(resolve(root, `${label}-overlay.png`)));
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
    row.yBefore = focused.value.scroll.y;
    row.yAfter = after.value.scroll.y;
    row.trustedKeyDestination = `${expectedScroll ? 'image' : 'workbench'} ${deliveredSpace.target.tag}`;
  }
  summary.push(row);
}
const attachmentBefore = json('attached-failed-before-runtime.json');
const attachmentAfter = json('attached-failed-after-runtime.json');
assert.equal(image(attachmentBefore).value.scroll.y, image(attachmentAfter).value.scroll.y);
const attachmentSpaces = spaces(page(attachmentAfter), page(attachmentBefore).value.time);
assert.equal(attachmentSpaces.length, 1);
assertBodySpace(attachmentSpaces[0], 'attachment-control');
assert.equal(spaces(image(attachmentAfter), image(attachmentBefore).value.time).length, 0);
assert.equal(json('recreate-image-closed-tabs.json').groups[0].tabs.length, 1);
assert.equal(json('recreate-image-closed-tabs.json').groups[0].tabs[0].label, 'alpha.txt');
assert.equal(json('recreate-both-closed-tabs.json').groups[0].tabs.length, 0);
assert.notEqual(image(json('observed-hidden-focused-runtime.json')).context.uniqueId,
  image(json('observed-recreated-focused-runtime.json')).context.uniqueId);
assert(json('clone-stop.json').ok, 'Owned clone not stopped');
console.log(JSON.stringify({ verified: true, trials: summary, localFiles: local.size,
  guestFiles: guest.size, originalCompanionFiles: companionFiles }, null, 2));
