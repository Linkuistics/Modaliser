// Sequential public/native/public observations, never a production handshake.
import assert from 'node:assert/strict';
import { writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { run } from './drive.mjs';

const label = process.argv[2];
assert.match(label ?? '', /^[a-z0-9-]+$/);
const root = 'docs/research/custom-group-evidence';
function settled(command) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = run('file', 'exec', command(), '--timeout', '5');
    if (response.timed_out === false && response.exit_code === 0) return response;
  }
  throw Error('Four diagnostic launch attempts failed; see actions.jsonl');
}
for (const side of ['before', 'after']) {
  let requestId;
  const response = settled(() => {
    requestId = `${label}-${side}-${Date.now()}`;
    return `exec env ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k51-sample.mjs ${requestId}`;
  });
  assert.equal(response.timed_out, false);
  assert.equal(response.exit_code, 0);
  assert.equal(JSON.parse(response.stdout).requestId, requestId);
  writeFileSync(`${root}/${label}-${side}-command.json`, JSON.stringify(response, null, 2));
  writeFileSync(`${root}/${label}-${side}.json`, response.stdout);
  if (side === 'before') {
    const native = settled(() => `exec /tmp/k51-ax-relations --owned-guest > /tmp/k51-${label}-native.json`);
    writeFileSync(`${root}/${label}-native-command.json`, JSON.stringify(native, null, 2));
    assert.equal(native.timed_out, false);
    assert.equal(native.exit_code, 0);
    const path = `${root}/${label}-native.json`;
    run('file', 'download', `/tmp/k51-${label}-native.json`, path);
    writeFileSync(`${path}.gz`, gzipSync(readFileSync(path)));
    unlinkSync(path);
  }
}
run('screen', 'capture', '-o', `${root}/${label}.png`);
console.log(`Captured ${label}`);
