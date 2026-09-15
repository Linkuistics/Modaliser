// Exercise the exact two generation-write blocks through an inert property seam.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const source = readFileSync(new URL('FocusExperiment.swift', import.meta.url), 'utf8');
const blocks = [...source.matchAll(/        state \{ denialGenerationTransition = true \}\n        generation \+= 1\n        state \{ denialGeneration = generation; denialGenerationTransition = false \}/g)].map(match => match[0]);
assert.equal(blocks.length, 2, 'both actual writer blocks must be exercised');
// Inventory every direct assignment to the generation identifier, separately
// from the marker matcher. The sole declaration is initialization, not a writer.
// This bounded source check does not claim to parse arbitrary future Swift.
function checkWriters(text) {
  const code = text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"/g, '');
  const assignments = [...code.matchAll(/\bgeneration\s*(?:[+*\/%&|^<>!-]*=)(?!=)/g)];
  assert.equal(assignments.length, blocks.length + 1, 'unmarked generation assignment');
  assert.equal((code.match(/\bvar generation = 0\b/g) ?? []).length, 1, 'generation initializer changed');
  for (const block of blocks) assert(text.includes(block), 'marked writer missing');
}
checkWriters(source);
const extraWriters = ['generation += 1', 'self.generation = 7', 'generation &+= 1'];
for (const write of extraWriters) {
  assert.throws(() => checkWriters(source + '\n' + write), /unmarked generation assignment/);
}

const directory = mkdtempSync(join(tmpdir(), 'k201-generation-'));
const results = [];
try {
  for (const [index, block] of blocks.entries()) {
    for (const mutant of [false, true]) {
      const code = `import Foundation
final class Source {
 let lock = NSLock()
 var denialGeneration = 0, denialGenerationTransition = false
 var generation = 0 {
   willSet { precondition(state { denialGenerationTransition }, "clean mirror before actual write") }
   didSet { precondition(state { denialGenerationTransition }, "clean stale mirror after actual write") }
 }
 func state<T>(_ body: () -> T) -> T { lock.lock(); defer { lock.unlock() }; return body() }
 func advance() {
 BLOCK
 precondition(state { denialGeneration == generation && !denialGenerationTransition })
 }
}
Source().advance()
`.replace('BLOCK', mutant ? block.replace('denialGenerationTransition = true', 'denialGenerationTransition = false') : block);
      const path = join(directory, 'Check.swift'), binary = join(directory, 'check');
      writeFileSync(path, code);
      const build = spawnSync('swiftc', [path, '-o', binary], { encoding: 'utf8' });
      assert.equal(build.status, 0, build.stderr);
      const run = spawnSync(binary, [], { encoding: 'utf8', timeout: 10000 });
      assert.equal(run.status === 0, !mutant, run.stderr);
      results.push({ writer: index, mutant, status: run.status, signal: run.signal,
        failure: run.stderr.split('\n')[0] });
    }
  }
  writeFileSync(new URL('generation-check.json', import.meta.url), JSON.stringify({ results, extraWriters }, null, 2) + '\n');
  console.log('Both exact generation blocks reject unmarked transitions and publish a clean matching mirror.');
} finally { rmSync(directory, { recursive: true, force: true }); }
