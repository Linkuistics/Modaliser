// Read-only provenance check. The retained copy map is the trusted input root;
// consistency with it does not authenticate the root or qualify native behavior.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

export const bootstrapPaths = ['LifecycleLibrary.swift', 'PermissionOnboardingWindow.swift',
  'RequiredPermission.swift', 'ModaliserAppDelegate.swift', 'main.swift', 'Scheme/root.scm']
  .map(path => 'Sources/Modaliser/' + path);
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const sorted = entries => Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));

export function enumerate(directory, exclude = []) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (exclude.includes(entry.name)) return [];
    const path = join(directory, entry.name);
    // Match the retained build inventory's regular-file scope. Symlinks were
    // not inventoried by that build and are not newly represented as covered.
    return entry.isDirectory() ? enumerate(path, exclude) : entry.isFile() ? [path] : [];
  }).sort();
}

export function auditSubject(repo, map) {
  assert.equal(map.schema, 1, 'unsupported copy-map schema');
  const inputs = {};
  const read = path => {
    const bytes = readFileSync(resolve(repo, path));
    inputs[path] = sha256(bytes);
    return bytes;
  };
  const digest = path => sha256(read(path));
  const json = path => JSON.parse(read(path));
  const copies = new Map();
  for (const file of map.files) {
    assert(!copies.has(file.copy), 'duplicate copy: ' + file.copy);
    assert.equal(digest(file.source), file.sha256, 'original drift: ' + file.source);
    assert.equal(digest(file.copy), file.sha256, 'copy drift: ' + file.copy);
    copies.set(file.copy, file);
  }
  const actualCopies = map.scopes.flatMap(scope => enumerate(resolve(repo, scope)))
    .map(path => relative(repo, path)).sort();
  assert.deepEqual(actualCopies, [...copies.keys()].sort(), 'missing, extra or duplicate copied path');
  for (const scope of map.sourceScopes) {
    const actual = enumerate(resolve(repo,scope)).map(path=>relative(repo,path)).sort();
    const expectedSources = map.files.filter(file=>file.source.startsWith(scope+'/')).map(file=>file.source).sort();
    assert.deepEqual(actual,expectedSources,'original directory copy is incomplete: '+scope);
  }
  const build = json(map.repairedBuild);
  const rejected = json(map.rejectedBuild);
  const subject = json(map.subject);
  for (const value of [build, rejected]) {
    assert.equal(value.variant, 'candidate');
    assert.equal(value.status, 0, 'retained build did not pass');
  }
  const originalSubject = copies.get(map.subject);
  assert(originalSubject, 'subject is not a mapped copy');
  const expected = { ...build.before };
  const replacements = {};
  for (const [destination, source] of Object.entries(subject.replacements)) {
    assert(!bootstrapPaths.includes(destination), 'bootstrap replacement: ' + destination);
    const original = relative(repo, resolve(repo, dirname(originalSubject.source), source));
    const matches = map.files.filter(file => file.source === original);
    assert.equal(matches.length, 1, 'replacement must map to exactly one copied source: ' + original);
    replacements[destination] = { source: original, copy: matches[0].copy, sha256: digest(matches[0].copy) };
    expected[destination] = replacements[destination].sha256;
  }
  const enginePath = 'Sources/Modaliser/SchemeEngine.swift';
  const engine = read(enginePath).toString();
  const marker = '        // Register primitive libraries';
  assert.equal(engine.split(marker).length, 2, 'engine injection marker changed');
  expected[enginePath] = sha256(engine.replace(marker,
    '        try context.libraries.register(libraryType: FocusEventExperimentLibrary.self)\n'
    + '        try context.environment.import(FocusEventExperimentLibrary.name)\n' + marker));
  assert.deepEqual(build.during, expected, 'retained compiled replacement inventory mismatch');

  const inventoryPaths = [
    ...enumerate(resolve(repo, 'Sources'), ['.git', '.build']),
    ...enumerate(resolve(repo, '.build/checkouts'), ['.git', '.build']),
    ...['Package.swift', 'Package.resolved', '.build/workspace-state.json'].map(path => resolve(repo,path)),
  ].map(path => relative(repo,path));
  const current = sorted(inventoryPaths.map(path => [path, digest(path)]));
  assert.deepEqual(current, build.before, 'current source/dependency inventory differs from retained repaired build');
  const bootstrap = bootstrapPaths.map(path => {
    assert.match(current[path] ?? '', /^[a-f0-9]{64}$/, 'required bootstrap missing: ' + path);
    assert.equal(rejected.before[path], build.before[path], 'retained bootstrap mismatch: ' + path);
    assert.equal(build.during[path], build.before[path], 'compiled bootstrap changed: ' + path);
    assert.equal(current[path], build.before[path], 'current bootstrap drift: ' + path);
    return { path, sha256: current[path] };
  });
  const binaries = [['repaired', build], ['rejected', rejected]].map(([role, receipt]) => {
    const available = existsSync(receipt.binary);
    if (available) assert.equal(digest(receipt.binary), receipt.binarySHA256, 'retained executable drift: ' + receipt.binary);
    return { role, path: receipt.binary, sha256: receipt.binarySHA256, available };
  });
  return { schema: 1, copyVerified: true, replacements, bootstrap, binaries,
    inputs: sorted(Object.entries(inputs)), nativeAdmission: false, nativeQualification: false,
    limits: ['Only retained regular-file build inventory is covered; symlinks and excluded .git/.build trees are not.',
      'No new instrumented build or causal stream is supplied by this baseline audit.',
      ...binaries.filter(b => !b.available).map(b => 'Temporary executable unavailable; rebuild a separate copy: ' + b.path)] };
}
