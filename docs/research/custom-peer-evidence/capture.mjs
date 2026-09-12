// Read-only sample; no focus action and no replacement for an atomic snapshot.
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';

const [name] = process.argv.slice(2);
if (!/^[a-z-]+$/.test(name ?? '')) throw new Error('A lowercase sample name is required');
const local = `docs/research/custom-peer-evidence/${name}`;
const remote = `/tmp/k47-${name}`;
const code = 'exec env ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code"';
for (const phase of ['before', 'after']) {
  const parts = run('file', 'exec', `${code} /tmp/k41-read-parts.mjs '${name}-${phase}'`, '--timeout', '4');
  if (parts.exit_code !== 0 || parts.timed_out) throw new Error('Parts launcher did not complete');
  run('file', 'download', '/tmp/k41-parts.json', `${local}-${phase}-parts.json`);
  if (phase === 'before') {
    const result = run('file', 'exec', `exec /tmp/k47-ax-relations --owned-guest > ${remote}.json`, '--timeout', '20');
    writeFileSync(`${local}-command.json`, JSON.stringify(result, null, 2));
    if (result.exit_code !== 0 || result.timed_out) throw new Error('Native launcher did not complete');
    run('file', 'download', `${remote}.json`, `${local}-relations.json`);
    run('screen', 'capture', '-o', `${local}.png`);
  }
}
