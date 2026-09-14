import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
const [label, script, ...args] = process.argv.slice(2);
assert(/^[a-z0-9-]+$/.test(label ?? ''));
assert(['trial.mjs', 'layout-trial.mjs'].includes(script));
const here = resolve('docs/research/custom-layout-refusal-evidence');
const record = resolve(here, label + '-run.json');
assert(!existsSync(record), 'unique run label required');
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const inventory = () => {
  const paths = readdirSync(here).filter(name => name.endsWith('.mjs') || name === 'config.scm').map(name => resolve(here, name));
  for (const entry of readdirSync(here + '/fixture')) paths.push(resolve(here, 'fixture', entry));
  return Object.fromEntries(paths.sort().map(path => [relative(process.cwd(), path), hash(path)]));
};
const before = inventory();
const started = new Date().toISOString();
const result = spawnSync(process.execPath, [resolve(here, script), ...args], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
const after = inventory();
writeFileSync(resolve(here, label + '-run.log'), result.stdout + result.stderr);
writeFileSync(record, JSON.stringify({ label, script, args, started, ended: new Date().toISOString(), status: result.status,
  error: result.error?.message, before, after }, null, 2) + '\n');
assert.deepEqual(after, before, 'experiment inputs changed during run');
assert.equal(result.status, 0, result.stdout + result.stderr);
console.log(result.stdout);
