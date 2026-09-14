// Post-measurement analysis of immutable recordings. Keep the measured verifier
// byte-identical; its loss-only negative mutation also ran on a successful arm.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = new URL('.', import.meta.url);
const hash = value => createHash('sha256').update(value).digest('hex');
const source = readFileSync(new URL('verify.mjs', root), 'utf8');
const before = JSON.parse(readFileSync(new URL('measurement-before.json', root)));
assert.equal(hash(source), before.inputs['verify.mjs']);
const oldCondition = 'if (checkEdge(subject).callbackFirst) mutations.push(';
const newCondition = 'if (checkEdge(subject).callbackFirst && !checkEdge(subject).completeInput) mutations.push(';
assert.equal(source.split(oldCondition).length, 2);
const oldRoot = "const root = new URL('.', import.meta.url);";
assert.equal(source.split(oldRoot).length, 2);
const generated = source.replace(oldCondition, newCondition).replace(oldRoot, `const root = new URL(${JSON.stringify(root.href)});`);
const directory = mkdtempSync(join(tmpdir(), 'modaliser-k166-analysis-'));
try {
  const script = join(directory, 'verify.mjs');
  writeFileSync(script, generated);
  const result = spawnSync(process.execPath, [realpathSync(script)], { encoding: 'utf8' });
  writeFileSync(new URL('analysis.json', root), JSON.stringify({
    analyzedAt: new Date().toISOString(), status: result.status,
    node: process.version, platform: process.platform, arch: process.arch,
    measuredVerifierSHA256: hash(source), analyzerSHA256: hash(readFileSync(new URL('analyze.mjs', root))),
    generatedVerifierSHA256: hash(generated), rewrites: { oldCondition, newCondition, root: root.href },
    scope: 'Only the loss-specific negative mutation group is restricted to a recorded loss. All original evidence, timing, source, inventory and identity assertions remain unchanged.',
    stdout: result.stdout, stderr: result.stderr,
  }, null, 2) + '\n');
  assert.equal(result.status, 0, result.stderr);
  assert(JSON.parse(result.stdout).summaries.length >= 2, 'analysis must actually execute');
  console.log(result.stdout.trim());
} finally {
  rmSync(directory, { recursive: true });
}
