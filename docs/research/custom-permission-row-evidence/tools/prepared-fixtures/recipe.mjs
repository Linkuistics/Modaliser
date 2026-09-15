import assert from 'node:assert/strict';
import { join, posix, resolve } from 'node:path';
import { createHash } from 'node:crypto';

export function destination(work, guest) {
  assert(typeof guest === 'string' && guest.startsWith('/') && guest !== '/' &&
    !guest.includes('\0') && posix.normalize(guest) === guest && !guest.endsWith('/'), 'invalid guest destination');
  const path = resolve(work, '.' + guest);
  assert(path.startsWith(resolve(work) + '/'), 'guest destination escaped scratch');
  return path;
}

export function fixtureRecipe(records, history) {
  const companionUpload = records[3];
  assert(companionUpload?.status === 0 && companionUpload.stderr === '', 'failed companion recipe upload');
  assert.deepEqual(companionUpload.args, ['file', 'upload', '/tmp/modaliser-k159-companion.tgz',
    '/tmp/k148-companion.tgz', '--vm', 'custom-permission-k185-procedure', '--json'], 'companion recipe upload changed');
  const companionResponse = JSON.parse(companionUpload.stdout);
  assert(companionResponse.ok === true && companionResponse.local === '/tmp/modaliser-k159-companion.tgz' &&
    companionResponse.remote === '/tmp/k148-companion.tgz', 'companion recipe response changed');
  const mappings = [
    [7, 'config.scm', '/Users/admin/.config/modaliser/config.scm'],
    [9, 'fixture/observer.cjs', '/tmp/k141-extensions/fixture.k41-observer/observer.cjs'],
    [10, 'fixture/package.json', '/tmp/k141-extensions/fixture.k41-observer/package.json'],
    [11, 'fixture/focus.svg', '/tmp/k141-one/focus.svg'],
    [12, 'fixture/settings.json', '/tmp/k141-profile/User/settings.json'],
    [13, 'fixture/keybindings.json', '/tmp/k141-profile/User/keybindings.json'],
    [14, 'fixture/terminal.mjs', '/tmp/k141-terminal.mjs'],
    [15, 'fixture/runtime.mjs', '/tmp/k141-runtime.mjs'],
    [16, 'fixture/request.mjs', '/tmp/k148-request.mjs'],
    [17, 'fixture/dispose-trigger.mjs', '/tmp/k148-dispose-trigger.mjs'],
    [18, 'fixture/matrix-trigger.mjs', '/tmp/k154-matrix-trigger.mjs'],
  ];
  const uploads = mappings.map(([record, relative, guest]) => {
    const row = records[record - 1], source = join(history, relative);
    assert(row?.status === 0 && row.stderr === '', 'failed recipe upload');
    assert.deepEqual(row.args, ['file', 'upload', source, guest, '--vm', 'custom-permission-k185-procedure', '--json'], 'recipe upload changed');
    const response = JSON.parse(row.stdout);
    assert(response.ok === true && response.local === source && response.remote === guest, 'recipe upload response changed');
    return { source, guest, record };
  });
  const setup = records[4];
  assert(setup?.status === 0 && setup.args[0] === 'file' && setup.args[1] === 'exec', 'missing recipe generation');
  assert.equal(createHash('sha256').update(setup.args[2]).digest('hex'),
    '54b121bd73129d35b092eb9cc379e13d1c7187b4f2d5b3b0e4bd98fc6b9b5761', 'recipe generation changed');
  const generated = ['/tmp/k141-one/alpha.txt', '/tmp/k141-two/alpha.txt', '/tmp/k141-two/beta.txt']
    .map(guest => ({ guest, text: '', record: 5 }));
  generated.push({ guest: '/tmp/k145-acquisition-mode.txt', text: 'paced', record: 5 });
  return { uploads, generated, companion: {
    source: '/tmp/modaliser-k159-companion.tgz',
    guest: '/tmp/k141-extensions/antony.modaliser-companion-dev',
    sha256: 'f7d970458dd955bb1483641211f7a0ad8398078375a156630cdb2c5881a16a45',
  } };
}
