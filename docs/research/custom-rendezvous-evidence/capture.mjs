// Sequential observations, deliberately not presented as an atomic rendezvous.
import { writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { run } from './drive.mjs';

const [name] = process.argv.slice(2);
if (!/^[a-z-]+$/.test(name ?? '')) throw new Error('Expected lowercase sample name');
const base = `docs/research/custom-rendezvous-evidence/${name}`;
const code = 'exec env ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code"';
function completed(...args) {
  const result = run(...args);
  if (result.timed_out || result.exit_code !== 0) throw new Error(JSON.stringify(result));
  return result;
}
for (const phase of ['before', 'after']) {
  completed('file', 'exec', `${code} /tmp/k49-peer-sample.mjs ${name}-${phase} /tmp/k49-sample.json`, '--timeout', '10');
  run('file', 'download', '/tmp/k49-sample.json', `${base}-${phase}.json`);
  if (phase === 'before') {
    const result = completed('file', 'exec', 'exec /tmp/k49-ax-relations --owned-guest > /tmp/k49-relations.json', '--timeout', '20');
    writeFileSync(`${base}-command.json`, JSON.stringify(result, null, 2));
    run('file', 'download', '/tmp/k49-relations.json', `${base}-relations.json`);
    writeFileSync(`${base}-relations.json.gz`, gzipSync(readFileSync(`${base}-relations.json`)));
    unlinkSync(`${base}-relations.json`);
    run('screen', 'capture', '-o', `${base}.png`);
  }
}
