import { run } from './drive.mjs';
const local = name => new URL('fixture/' + name, import.meta.url).pathname;
run('file', 'exec', 'mkdir -p /tmp/k141-extensions/fixture.k41-observer', '--timeout', '5');
for (const name of ['observer.cjs', 'package.json']) run('file', 'upload', local(name), '/tmp/k141-extensions/fixture.k41-observer/' + name);
run('file', 'upload', local('focus.svg'), '/tmp/k141-one/focus.svg');
for (const name of ['settings.json', 'keybindings.json']) run('file', 'upload', local(name), '/tmp/k141-profile/User/' + name);
for (const name of ['terminal', 'runtime']) run('file', 'upload', local(name + '.mjs'), '/tmp/k141-' + name + '.mjs');
for (const [name, destination] of [['request.mjs', '/tmp/k148-request.mjs'], ['dispose-trigger.mjs', '/tmp/k148-dispose-trigger.mjs'], ['matrix-trigger.mjs', '/tmp/k154-matrix-trigger.mjs']]) run('file', 'upload', local(name), destination);
