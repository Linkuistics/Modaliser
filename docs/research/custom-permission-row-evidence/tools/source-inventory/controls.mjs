import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, realpathSync } from 'node:fs';
import { resolve, join, dirname, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSourceFreeze, verifySourceFreeze } from './check.mjs';
import { hash } from '../freeze/freeze.mjs';
const here = dirname(fileURLToPath(import.meta.url)), tools = dirname(here), evidence = dirname(tools);
const repo = resolve(evidence, '../../..');
const parse = p => JSON.parse(readFileSync(p));
const write = (p, v) => writeFileSync(p, JSON.stringify(v, null, 2) + '\n', { flag: 'wx' });
const engine = { path: 'Sources/Modaliser/SchemeEngine.swift', marker: '        // Register primitive libraries',
  insertion: '        try context.libraries.register(libraryType: FocusEventExperimentLibrary.self)\n        try context.environment.import(FocusEventExperimentLibrary.name)\n' };
function actualSpec() {
  const builds = [];
  for (const [name, directory] of [['rejected', 'custom-permission-authority-evidence'], ['repaired', 'custom-permission-verdict-evidence']]) {
    const source = join(repo, 'docs/research', directory), receipt = join(source, 'candidate-build.json'), r = parse(receipt);
    const replacements = {};
    for (const p of Object.keys(r.during).filter(p => r.before[p] !== r.during[p] && p !== engine.path)) {
      const name = basename(p).replace(/^K[0-9]+/, '');
      replacements[p] = name === 'HostAdmission.swift' ? join(repo, 'docs/research/custom-native-host-evidence', name) :
        name === 'FocusCallbackRoute.swift' ? join(repo, 'docs/research/custom-focus-lifetime-evidence', name) : join(source, name);
    }
    builds.push({ name, receipt, replacements, engine });
  }
  const build = join(evidence, 'repaired/instrument-build-k203'), replacementMap = parse(join(build, 'replacement-map.json'));
  const before = parse(join(build, 'before.json')), during = parse(join(build, 'during.json'));
  const replacements = {};
  for (const p of Object.keys(during).filter(p => before[p] !== during[p] && p !== engine.path)) {
    assert(replacementMap.sourceMap[p], 'instrument replacement missing: ' + p);
    replacements[p] = replacementMap.sourceMap[p].source;
  }
  builds.push({ name: 'instrumented', receipt: join(build, 'result.json'), before: join(build, 'before.json'),
    during: join(build, 'during.json'), replacements, engine });
  return { version: 1, repo, builds, provenance: [join(build, 'replacement-map.json'),
    join(repo, 'docs/research/custom-permission-authority-evidence/build.mjs'),
    join(repo, 'docs/research/custom-permission-verdict-evidence/build.mjs')] };
}
function run(args) {
  const startMs = Date.now();
  const p = spawnSync(process.execPath, args, { cwd: repo, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 600000 });
  const result = { executable: process.execPath, args, cwd: repo, startMs, endMs: Date.now(),
    status: p.status, signal: p.signal, stdout: p.stdout, stderr: p.stderr, error: p.error?.message ?? null };
  return result;
}
function passed(r) { assert.equal(r.error, null, r.error); assert.equal(r.status, 0, r.stderr || r.stdout); assert.equal(r.signal, null); }
function cases(r) {
  passed(r);
  const names = [...r.stdout.matchAll(/^ok \d+ - (.+)$/gm)].map(m => m[1]);
  assert(names.length > 0 && new Set(names).size === names.length, 'distinct test outcomes required');
  assert(!/^not ok /m.test(r.stdout), 'failed test'); return names;
}
function outputs(root) {
  const files = {};
  function visit(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name); if (p === join(root, 'result.json')) continue;
      if (entry.isDirectory()) visit(p);
      else { assert(entry.isFile(), 'unexpected output type'); files[relative(root, p)] = hash(readFileSync(p)); }
    }
  }
  visit(root); return Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)));
}
const predecessorCommands = [
  [join(tools, 'large-metadata/controls.mjs'), '--verify', join(tools, 'large-metadata-k234')],
  [join(tools, 'golden-inventory/capture.mjs'), '--verify', join(tools, 'golden-k228/verification-request.json')],
];
function predecessors(output) {
  return predecessorCommands.map((command, i) => {
    const r = run(command); if (output) write(join(output, `predecessor-${i}.json`), r); passed(r);
    return JSON.parse(r.stdout);
  });
}
function verify(root) {
  root = realpathSync.native(root);
  const result = parse(join(root, 'result.json'));
  assert.deepEqual(outputs(root), result.outputs, 'retained output inventory changed');
  assert.deepEqual(parse(join(root, 'spec.json')), actualSpec(), 'actual source specification changed');
  const request = parse(join(root, 'request.json'));
  assert.equal(request.anchor.path, join(root, 'sources/completed.json'), 'source root mismatch');
  assert.deepEqual(verifySourceFreeze(request.anchor, request.originalStartupMs), result.before);
  assert.deepEqual(predecessors(), result.predecessors, 'predecessor per-result mismatch');
  const test = run(['--test', '--test-reporter=tap', join(here, 'check.test.mjs')]);
  assert.deepEqual(cases(test), result.cases, 'test outcome mismatch');
  assert.deepEqual(verifySourceFreeze(request.anchor, request.originalStartupMs), result.after);
  assert.deepEqual(outputs(root), result.outputs, 'outputs changed during replay');
  return { revalidated: true, cases: result.cases.length, ...result.after };
}
function create(root) {
  mkdirSync(root); // Exclusive; never erase a failed or completed experiment.
  root = realpathSync.native(root);
  const predecessorResults = predecessors(root);
  write(join(root, 'spec.json'), actualSpec());
  const anchor = createSourceFreeze(join(root, 'spec.json'), join(root, 'sources'));
  // Publication may round a sub-ms filesystem timestamp upward. Wait for an
  // actual consuming instant, never relabel a retry with a fabricated start.
  while (Date.now() <= anchor.publishedAtMs) { /* at most clock rounding */ }
  const request = { anchor, originalStartupMs: Date.now() }; write(join(root, 'request.json'), request);
  const before = verifySourceFreeze(anchor, request.originalStartupMs);
  const test = run(['--test', '--test-reporter=tap', join(here, 'check.test.mjs')]);
  write(join(root, 'tests.json'), test); const names = cases(test);
  const after = verifySourceFreeze(anchor, request.originalStartupMs); assert.deepEqual(after, before);
  write(join(root, 'result.json'), { version: 1, predecessors: predecessorResults, cases: names, before, after, outputs: outputs(root) });
  return { path: join(root, 'result.json'), sha256: hash(readFileSync(join(root, 'result.json'))),
    cases: names.length, ...after };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Create or replay actual recorded-source evidence, without a build or guest.
Usage: node controls.mjs NEW_DIRECTORY
       node controls.mjs --verify RETAINED_DIRECTORY
Create only in an unused directory. Replays k234 and k228 and all named source tests.
All results/errors are JSON. Retain result.json and its digest as an external trust anchor.
Exit 0: bounded source consistency; 1: refusal; 2: usage.
Examples: node controls.mjs /tmp/new-source-controls
          node controls.mjs --verify docs/research/custom-permission-row-evidence/tools/source-k236`);
else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args.length === 1 ? create(resolve(args[0])) : verify(resolve(args[1])))); }
  catch (e) { console.error(JSON.stringify({ code: 'SOURCE_CONTROLS_REFUSED', reason: e.message, nativeAdmission: false })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
