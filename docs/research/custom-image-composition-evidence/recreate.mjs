// Explicit fixture setup, outside the candidate operation.
import assert from 'node:assert/strict';
import { run } from './drive.mjs';
import { pause } from './guest.mjs';
import { capture, imageDocument } from './capture.mjs';
const label = process.argv[2];
assert(/^[a-z0-9-]+$/.test(label ?? ''));
run('input', 'click', '644', '141'); await pause(1000);
run('input', 'key', 'w', '--modifiers', 'cmd'); await pause(1000);
const closed = await capture(`${label}-closed`);
assert.deepEqual(closed.tabs.groups[0].tabs.map(x => x.label), ['alpha.txt']);
assert.equal(imageDocument(closed).length, 0, 'old image document was removed');
run('input', 'key', 'p', '--modifiers', 'cmd'); await pause(1000);
run('input', 'type', '/tmp/k141-one/focus.svg'); await pause(1000);
run('input', 'key', 'Return'); await pause(1000);
// The observed View: Move Editor Left shortcut; a short pointer drag was unreliable.
run('input', 'key', 'k', '--modifiers', 'cmd'); await pause(1000);
run('input', 'key', 'Left', '--modifiers', 'cmd,shift'); await pause(1000);
run('input', 'click', '1306', '973'); await pause(1000);
run('input', 'click', '693', '214'); await pause(1000);
const opened = await capture(`${label}-opened`);
assert.deepEqual(opened.tabs.groups[0].tabs.map(x => x.label), ['focus.svg', 'alpha.txt']);
assert.equal(imageDocument(opened)[0].image.zoom, '1');
