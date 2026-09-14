// Independently connect every retained companion subject to its deployed cohort.
// This offline checker was added after the runtime cohort; it changes no inputs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('.', import.meta.url);
const bytes = name => readFileSync(new URL(name, root));
const hash = value => createHash('sha256').update(value).digest('hex');
const results = [];
for (const [variant, source, labels] of [
  ['detached-layout', 'peer-detached.ts', ['detached-layout']],
  ['joined-layout', 'peer-joined-open.ts', ['joined-layout', 'late-layout-open']],
  ['sealed', 'peer-sealed.ts', ['sealed']],
  ['final-causal', 'peer.ts', ['candidate-final']],
]) {
  const build = JSON.parse(bytes(variant + '-companion-build.json'));
  assert.equal(hash(bytes(source)), build.inputs['automaticCarrier.ts']);
  const binding = variant === 'final-causal' ? bytes('source-binding.ts') : readFileSync('docs/research/custom-source-binding-evidence/peer.ts');
  assert.equal(hash(binding), build.inputs['sourceBinding.ts']);
  for (const label of labels) {
    const before = bytes(label + '-before-identity.txt').toString();
    assert.equal(before, bytes(label + '-after-identity.txt').toString());
    const inventory = new Map(before.trim().split('\n').map(row => [row.slice(66), row.slice(0, 64)]));
    for (const [name, digest] of Object.entries(build.output)) {
      for (const prefix of ['/tmp/k141-extensions/antony.modaliser-companion-dev', '/Applications/Modaliser.app/Contents/Resources/ModaliserCompanion']) {
        assert.equal(inventory.get(prefix + '/out/src/' + name), digest);
      }
    }
    results.push({ variant, source, label, compiledOutputsInEachCopy: Object.keys(build.output).length });
  }
}
writeFileSync(new URL('provenance.json', root), JSON.stringify({ status: 'passed', results }, null, 2) + '\n');
console.log(JSON.stringify(results));
