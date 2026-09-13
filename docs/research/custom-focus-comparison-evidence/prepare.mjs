// Reproducible guest-only variants. The companion hook is the retained k115
// experiment; the three native arms share one binary and differ by argv only.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const previous = new URL('../custom-overlay-evidence/', import.meta.url);
const output = new URL('./fixture/', import.meta.url);
mkdirSync(output, { recursive: true });
for (const name of ['editorActivation.js', 'extension.js', 'server.js']) {
  writeFileSync(new URL(name, output), readFileSync(new URL(`fixture/${name}`, previous)));
}
writeFileSync(new URL('bridge.cjs', output), readFileSync(new URL('bridge.cjs', previous)));
const original = readFileSync(new URL('fixture/config.scm', previous), 'utf8');
const needle = '" >> /tmp/k57-native.jsonl';
assert.equal(original.split(needle).length, 2, 'one native launch argument site');
for (const mode of ['expose', 'observe', 'focus']) {
  writeFileSync(new URL(`config-${mode}.scm`, output), original.replace(needle, `" ${mode} >> /tmp/k57-native.jsonl`));
}
