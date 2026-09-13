// Derive expected subjects from k115's retained original inventory and the
// specifically built/uploaded replacements, never from a trial's own inventory.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const base = new URL('./', import.meta.url);
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const priorPath = new URL('../custom-overlay-evidence/trials.json', base);
const prior = JSON.parse(readFileSync(priorPath));
const build = JSON.parse(readFileSync(new URL('build-verification.json', base)));
assert.equal(build.tested, build.rebuilt);
const original = { ...prior.subjects.original };
delete original['/tmp/k57-ax-control'];
original['/tmp/k57-native'] = build.tested;
original['/tmp/k57-probe-state.mjs'] = sha(new URL('probe-state.mjs', base));
original['/tmp/k41-profile/User/keybindings.json'] = sha(new URL('fixture/keybindings.json', base));
const subjects = { original };
const root = '/tmp/k41-extensions/antony.modaliser-companion-dev/out/src/';
for (const mode of ['expose', 'observe', 'focus']) {
  const files = { ...original };
  for (const name of ['editorActivation.js','extension.js','server.js','bridge.cjs']) {
    files[root + name] = sha(new URL(`fixture/${name}`, base));
  }
  files['/Users/admin/.config/modaliser/config.scm'] = sha(new URL(`fixture/config-${mode}.scm`, base));
  subjects[mode] = files;
}
writeFileSync(new URL('subjects.json', base), JSON.stringify({
  provenance: { prior: '../custom-overlay-evidence/trials.json', sha256: sha(priorPath),
    nativeBuild: 'build-verification.json', replacements: 'prepare-subjects.mjs' }, subjects,
}, null, 2) + '\n');
console.log(JSON.stringify({arms:Object.keys(subjects), originalFiles:Object.keys(original).length}));
