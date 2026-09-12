// Corrupt scratch evidence only; each control must fail for its named reason.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('.', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'k46-evidence-'));
const invoke = () => spawnSync(process.execPath, [join(source, 'verify-evidence.mjs'), scratch], { encoding: 'utf8' });
function imageValue(reading) {
  return reading.results.flatMap(target => target.entries)
    .map(entry => entry.result.result.value).find(value => value.image?.width === 400);
}
const mutations = [
  ['hidden-self-after-runtime.json', value => {
    imageValue(value).events.find(event => event.code === 'Space' && event.type === 'keydown').trusted = false;
  }, 'unexpected trusted Space count in image'],
  ['hidden-self-after-runtime.json', value => {
    imageValue(value).events.find(event => event.code === 'Space' && event.type === 'keydown').target.tag = 'TEXTAREA';
  }, 'trusted Space target must be BODY'],
  ['recreated-self-repeat-ax-read.json', value => { value.before.AXFocused = false; }, 'later native focus not observed'],
  ['hidden-self-ax-action.json', value => { value.time = 0; }, 'stale native action record'],
  ['hidden-self-before-tabs.json', value => {
    value.groups[0].tabs[0].active = true;
    value.groups[0].tabs[1].active = false;
  }, 'wrong initial selected tab'],
  ['hidden-self-selected-runtime.json', value => { imageValue(value).focused = true; }, 'misclassified restoration control'],
  ['hidden-self-ax-command.json', value => { value.exit_code = -1; value.timed_out = true; }, 'unexpected native launcher outcome'],
  ['hidden-self-after-runtime.json', value => { imageValue(value).image.zoom = '2'; }, "'2' !== '1'"],
  ['hidden-self-ax-action.json', value => { value.window.AXTitle = 'Another window'; }, 'wrong native action window'],
  ['recreated-self-repeat-ax-read.json', value => { value.window.AXTitle = 'Another window'; }, 'wrong native read window'],
];
const results = [];
try {
  cpSync(source, scratch, { recursive: true });
  assert.equal(invoke().status, 0, 'Unmodified scratch evidence failed');
  for (const [name, mutate, reason] of mutations) {
    const path = join(scratch, name);
    const original = readFileSync(path, 'utf8');
    const value = JSON.parse(original);
    mutate(value);
    writeFileSync(path, JSON.stringify(value));
    const result = invoke();
    assert.notEqual(result.status, 0, `${name}: corruption escaped verification`);
    assert(result.stderr.includes(reason), `${name}: failed for another reason: ${result.stderr}`);
    writeFileSync(path, original);
    assert.equal(invoke().status, 0, `${name}: restoration did not recover`);
    results.push({ name, rejectedFor: reason });
  }
  const missingRead = join(scratch, 'recreated-self-repeat-ax-read.json');
  const originalRead = readFileSync(missingRead, 'utf8');
  rmSync(missingRead);
  const missingResult = invoke();
  assert.notEqual(missingResult.status, 0, 'Missing native reading escaped verification');
  assert(missingResult.stderr.includes('required native focus reading missing'), missingResult.stderr);
  writeFileSync(missingRead, originalRead);
  assert.equal(invoke().status, 0, 'Restoring native reading did not recover');
  results.push({ name: 'recreated-self-repeat-ax-read.json', rejectedFor: 'required native focus reading missing' });

  const originals = new Map();
  for (const phase of ['before', 'selected', 'focused', 'after']) {
    const path = join(scratch, `hidden-self-${phase}-parts.json`);
    const original = readFileSync(path, 'utf8');
    originals.set(path, original);
    const value = JSON.parse(original);
    Object.assign(value.reply.result.editors[0], { group: 2, label: 'other.svg', path: '/tmp/k41-project/other.svg' });
    writeFileSync(path, JSON.stringify(value));
  }
  const selectorResult = invoke();
  assert.notEqual(selectorResult.status, 0, 'Consistently wrong selectors escaped verification');
  assert(selectorResult.stderr.includes('wrong fixture selectors'), selectorResult.stderr);
  for (const [path, original] of originals) writeFileSync(path, original);
  assert.equal(invoke().status, 0, 'Restoring selectors did not recover');
  results.push({ name: 'hidden-self-*-parts.json', rejectedFor: 'wrong fixture selectors' });
  console.log(JSON.stringify({ verified: true, controls: results }, null, 2));
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
