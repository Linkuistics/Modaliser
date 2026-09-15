// Replacement is setup, outside both unchanged-process measurement intervals.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const arm = process.argv[2];
assert(['procedure', 'history'].includes(arm));
const root = new URL(arm + '/', import.meta.url);
const { run } = await import(new URL('drive.mjs', root));
const { control, pause, snapshot } = await import(new URL('control.mjs', root));
const build = JSON.parse(readFileSync(new URL('candidate-build.json', root)));
assert.equal(createHash('sha256').update(readFileSync(build.binary)).digest('hex'), build.binarySHA256);
const path = new URL('replacement.json', root);
assert(!existsSync(path));
const result = { arm, started: new Date().toISOString(), compiledSHA256: build.binarySHA256, actions: [] };
const save = () => writeFileSync(path, JSON.stringify(result, null, 2) + '\n');
const action = (...args) => { const response = run(...args); result.actions.push({ args, response }); save(); return response; };
save();
try {
  for (const stage of ['source-publication', 'source-read', 'source-return']) await control('release', { stage });
  await control('depart-app');
  const start = Date.now();
  let state;
  do { state = snapshot(); if (!state.bindingRunning && !state.watching && !state.axWatching) break; await pause(200); }
  while (Date.now() - start < 15000);
  assert(!state.bindingRunning && !state.watching && !state.axWatching, 'actual source drain before setup stop');
  result.drained = state; save();
  action('file', 'exec', 'killall Modaliser', '--timeout', '3');
  const stopped = action('file', 'exec', 'if pgrep -x Modaliser >/dev/null; then exit 1; fi', '--timeout', '3');
  result.stopped = stopped; save();
  action('file', 'upload', build.binary, '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
  action('file', 'exec', 'set -eu\nchmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser\ncodesign --force --deep --sign - /Applications/Modaliser.app\nxattr -cr /Applications/Modaliser.app\nrm -f /tmp/k141-events.json /tmp/k141-command.json\nopen -a Modaliser', '--timeout', '5');
  result.ended = new Date().toISOString();
} catch (error) { result.failure = String(error); throw error; }
finally { save(); }
