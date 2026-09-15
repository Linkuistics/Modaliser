import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fixtureRecipe, destination } from './recipe.mjs';

const history = fileURLToPath(new URL('../../../custom-permission-entry-history-evidence/procedure', import.meta.url));
const records = () => readFileSync(history + '/actions.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
test('retained profile and scripts map to their original guest paths', () => {
  const recipe = fixtureRecipe(records(), history);
  assert.equal(recipe.uploads.length, 11);
  assert.deepEqual(recipe.uploads.find(x => x.guest.endsWith('/settings.json')),
    { source: history + '/fixture/settings.json', guest: '/tmp/k141-profile/User/settings.json', record: 12 });
  assert.equal(recipe.generated.find(x => x.guest === '/tmp/k145-acquisition-mode.txt').text, 'paced');
});
test('missing, duplicate, failed and redirected uploads refuse', () => {
  for (const change of [
    rows => rows.splice(11, 1),
    rows => { rows[11] = rows[12]; },
    rows => { rows[11].status = 1; },
    rows => { rows[11].args[3] = '/tmp/substitute/settings.json'; },
    rows => { rows[11].args[2] = '/tmp/substitute-settings.json'; },
  ]) {
    const rows = records(); change(rows);
    assert.throws(() => fixtureRecipe(rows, history), /recipe/);
  }
});
test('changed acquisition generation refuses', () => {
  const rows = records(); rows[4].args[2] = rows[4].args[2].replace('printf paced', 'printf fast');
  assert.throws(() => fixtureRecipe(rows, history), /recipe/);
});
test('missing, failed and redirected companion archive uploads refuse', () => {
  for (const change of [
    rows => { rows[3] = null; },
    rows => { rows[3].status = 1; },
    rows => { rows[3].args[3] = '/tmp/substitute-companion.tgz'; },
    rows => { const response = JSON.parse(rows[3].stdout); response.ok = false; rows[3].stdout = JSON.stringify(response); },
  ]) {
    const rows = records(); change(rows);
    assert.throws(() => fixtureRecipe(rows, history), /recipe/);
  }
});
test('guest paths map inside a scratch tree and traversal refuses', () => {
  assert.equal(destination('/private/tmp/prepared/work', '/tmp/k141-one/alpha.txt'),
    '/private/tmp/prepared/work/tmp/k141-one/alpha.txt');
  for (const path of ['/tmp/../Applications/a', 'tmp/a', '/tmp//a', '/tmp/a/../../a', '/'])
    assert.throws(() => destination('/private/tmp/prepared/work', path), /guest destination/);
});
