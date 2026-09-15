// Offline extraction of the frozen native guards; never imports a native GUI API.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fixtures } from './native-guard-fixtures.mjs';

const root = 'docs/research/custom-permission-row-evidence/tools';
const subject = `${root}/SettingsAX.swift`;
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const inputs = [subject, `${root}/check-native-guards.mjs`, `${root}/native-guard-fixtures.mjs`, `${root}/native-replay-controls.mjs`, `${root}/NATIVE-GUARDS.md`, `${root}/helper-result.json`];
const instrumentPath = 'docs/research/custom-permission-row-evidence/instrument-result.json';
const inventory = () => {
  const helper = json(`${root}/helper-result.json`);
  const instrument = json(instrumentPath);
  const paths = new Set([...inputs, instrumentPath, ...Object.keys(helper.files),
    ...Object.keys(json(`${root}/receipts-k207/inputs-before.json`)),
    ...Object.keys(instrument.files), instrument.binary]);
  return Object.fromEntries([...paths].sort().map(path => [path, hash(path)]));
};

function requireInventory(expected, actual, context) {
  const paths = {
    missing: Object.keys(expected).filter(path => !Object.hasOwn(actual, path)).sort(),
    added: Object.keys(actual).filter(path => !Object.hasOwn(expected, path)).sort(),
    changed: Object.keys(expected).filter(path => Object.hasOwn(actual, path) && expected[path] !== actual[path]).sort(),
  };
  if (Object.values(paths).some(items => items.length)) {
    throw Object.assign(new Error(`input inventory mismatch: ${context}`), { paths });
  }
}

function between(source, start, end) {
  assert.equal(source.split(start).length, 2, `extraction start must be unique: ${start}`);
  const from = source.indexOf(start);
  const to = source.indexOf(end, from);
  assert(to > from, `missing extraction end: ${end}`);
  return source.slice(from, to);
}

function scaffold(source) {
  const guards = between(source, '  guard let target = request["target"]', '  try require(ProcessInfo.processInfo.systemUptime < deadline, "semantic mutation deadline")');
  const press = between(source, '  case "press":\n', '    try emit(').replace('  case "press":\n', '');
  const select = between(source, '  case "select":\n', '    // https://developer.apple.com/').replace('  case "select":\n', '');
  return `// Generated from SettingsAX.swift. Observations replace native discovery.
import Foundation
enum Failure: Error { case refused(String) }
func require(_ condition: Bool, _ reason: String) throws {
    if !condition { throw Failure.refused(reason) }
}
func validate(_ request: [String: Any]) throws {
    let records = request["records"] as! [String: [String: Any]]
    let handles = records.mapValues { _ in 0 }
    let operation = request["operation"] as? String
    func bundleIdentity() throws -> [String: Any] {
        return request["observedIdentity"] as! [String: Any]
    }
${guards}
    _ = element
    if operation == "press" {
${press}
    } else if operation == "select" {
${select}
    } else { throw Failure.refused("unsupported fixture operation") }
}
let input = FileHandle.standardInput.readDataToEndOfFile()
let cases = try JSONSerialization.jsonObject(with: input) as! [[String: Any]]
var results: [[String: Any]] = []
for item in cases {
    var row: [String: Any] = ["name": item["name"]!, "error": NSNull()]
    do { try validate(item["request"] as! [String: Any]) }
    catch Failure.refused(let reason) { row["error"] = reason }
    catch { row["error"] = "unexpected: \\(error)" }
    results.append(row)
}
let output = try JSONSerialization.data(withJSONObject: results, options: [.sortedKeys])
try FileHandle.standardOutput.write(contentsOf: output)
`;
}

// Mutate actual guard predicates, retaining the same fixtures and compiler path.
const mutations = [
  ['stale-target', 'before == after', 'true', 'stale label'],
  ['ancestor', 'records[ancestor]?["role"] as? String == parent["role"]', 'true', 'changed distant ancestor'],
  ['identity', 'observed[field] as? String == expected[field]', 'true', 'identity sha256'],
  ['remove-selection', 'selected.count == 1', 'true', 'Remove multiple selected rows'],
  ['remove-url', 'row.value["url"] as? String == "file:///Applications/Modaliser.app"', 'true', 'Remove wrong selected URL'],
  ['remove-association', '$0.key.hasPrefix(row.key + ".") &&', 'true &&', 'Remove checkbox outside selected row'],
  ['add-reappearance', 'if operation == "press", label == "Add"', 'if false', 'Add URL reappeared'],
  ['picker', 'if operation == "press", label == "Open"', 'if false', 'Open wrong URL'],
  ['press-exposure', '(actual["actions"] as? [String])?.contains("AXPress") == true', 'true', 'missing AXPress'],
  ['selection-exposure', 'actual["selectable"] as? Bool == true && actual["selected"] is NSNumber', 'true', 'selection not settable'],
];

function expectedRows(cases) { return cases.map(({ name, expected }) => ({ name, error: expected })); }
function mutate(code, name, needle, replacement) {
  assert.equal(code.split(needle).length, 2, `mutation must be unique: ${name}`);
  code = code.replace(needle, replacement);
  if (name === 'remove-selection') {
    // Dictionary order is unspecified: https://developer.apple.com/documentation/swift/dictionary
    // Only this mutant removes uniqueness. Pin its newly ambiguous choice;
    // the baseline keeps the exact native source and requires one selected row.
    const choice = 'guard let row = selected.first';
    assert.equal(code.split(choice).length, 2, 'mutant row choice must be unique');
    code = code.replace(choice, 'guard let row = selected.sorted(by: { $0.key < $1.key }).first');
  }
  return code;
}
function command(output, name, executable, args, input) {
  const result = spawnSync(executable, args, { input, encoding: 'utf8' });
  write(join(output, name + '.json'), { executable, args, status: result.status, signal: result.signal,
    error: result.error?.message, stdout: result.stdout, stderr: result.stderr });
  assert.equal(result.status, 0, `${name} failed; inspect its retained receipt`);
  return result.stdout;
}

function main() {
  if (process.argv.includes('--help')) {
    console.log(`Compile and execute frozen SettingsAX guards with inert observations. No UI or guest.
Usage: node ${root}/check-native-guards.mjs <new-receipt-directory>
       node ${root}/check-native-guards.mjs --verify <receipt-directory>
Example: node ${root}/check-native-guards.mjs /tmp/native-guards-new
Exit 0: all exact outcomes verified (never native admission); 1: failure.
Outputs are exclusive; preserve failed receipts and choose a new output directory.
Verification checks all hashes and replays the retained fixture and mutant executables.
Requires the original host's exact .build/checkouts, workspace-state.json and
three retained /tmp candidate binaries; see NATIVE-GUARDS.md for paths.
Inventory mismatches report missing/added/changed paths; missing files name the read path.`);
    return;
  }
  const verify = process.argv[2] === '--verify';
  assert.equal(process.argv.length, verify ? 4 : 3, 'see --help for required output directory');
  const output = resolve(process.argv[verify ? 3 : 2]);
  const before = inventory();
  const helper = json(`${root}/helper-result.json`);
  assert.equal(helper.passed, true);
  assert.equal(helper.task, 'custom-native-permission-settings-helper-k207');
  for (const [path, digest] of Object.entries(helper.files)) assert.equal(hash(path), digest, path);
  const cases = fixtures();
  const source = readFileSync(subject, 'utf8');
  const extracted = scaffold(source);
  if (verify) {
    const result = json(join(output, 'result.json'));
    requireInventory(result.inputs, before, 'retained result versus current inputs');
    requireInventory(result.inputs, json(join(output, 'inputs-after.json')), 'retained after-freeze');
    requireInventory(result.inputs, json(join(output, 'inputs-before.json')), 'retained before-freeze');
    assert.equal(result.passed, true);
    assert.equal(result.nativeAdmission, false);
    assert.equal(result.nativeQualification, false);
    assert.equal(result.guestSlotsReserved, 0);
    assert.deepEqual(readdirSync(output).sort(), [...Object.keys(result.receipts), 'result.json'].sort());
    for (const [path, digest] of Object.entries(result.receipts)) assert.equal(hash(join(output, path)), digest, path);
    assert.deepEqual(json(join(output, 'fixtures.json')), cases);
    assert.equal(readFileSync(join(output, 'guards.swift'), 'utf8'), extracted);
    for (const name of ['guards', ...mutations.map(row => row[0])]) {
      const replay = spawnSync(join(output, name), [], { input: JSON.stringify(cases), encoding: 'utf8' });
      assert.equal(replay.status, 0, `${name} replay failed`);
      const rows = JSON.parse(replay.stdout);
      assert.deepEqual(rows, JSON.parse(json(join(output, name + '-run.json')).stdout), `${name} replay differs`);
      if (name === 'guards') assert.deepEqual(rows, expectedRows(cases));
      else {
        const mutation = mutations.find(row => row[0] === name);
        assert.equal(rows.find(row => row.name === mutation[3]).error, null, name);
        assert.equal(readFileSync(join(output, name + '.swift'), 'utf8'), mutate(extracted, name, mutation[1], mutation[2]));
      }
    }
    const repeated = spawnSync(process.execPath, [`${root}/native-replay-controls.mjs`, output], { encoding: 'utf8' });
    assert.equal(repeated.status, 0, repeated.stderr);
    requireInventory(before, inventory(), 'inputs changed during verification');
    console.log(JSON.stringify({ revalidated: true, cases: cases.length, mutations: mutations.length, nativeAdmission: false }));
    return;
  }
  mkdirSync(output);
  write(join(output, 'inputs-before.json'), before);
  write(join(output, 'fixtures.json'), cases);
  command(output, 'swift-version', 'swiftc', ['--version']);
  command(output, 'helper-revalidate', process.execPath, [`${root}/check-helper.mjs`, '--verify', `${root}/receipts-k207`]);
  command(output, 'instrument-revalidate', process.execPath, ['docs/research/custom-permission-row-evidence/repaired/verify-instrument.mjs']);
  for (const [name, needle, replacement, control] of [['guards'], ...mutations]) {
    let code = extracted;
    if (needle) {
      code = mutate(code, name, needle, replacement);
    }
    writeFileSync(join(output, name + '.swift'), code, { flag: 'wx' });
    command(output, name + '-build', 'swiftc', [join(output, name + '.swift'), '-o', join(output, name)]);
    const rows = JSON.parse(command(output, name + '-run', join(output, name), [], JSON.stringify(cases)));
    if (!needle) assert.deepEqual(rows, expectedRows(cases));
    else {
      assert.equal(rows.find(row => row.name === control)?.error, null, `${name} did not break ${control}`);
      assert.notDeepEqual(rows, expectedRows(cases), `${name} was not detected`);
      for (const positive of cases.filter(row => row.expected === null)) {
        assert.equal(rows.find(row => row.name === positive.name)?.error, null, `${name} broke a positive`);
      }
    }
  }
  command(output, 'repeated-replay', process.execPath, [`${root}/native-replay-controls.mjs`, output]);
  const after = inventory();
  write(join(output, 'inputs-after.json'), after);
  requireInventory(before, after, 'inputs changed during measurement');
  const receipts = Object.fromEntries(readdirSync(output).sort().map(path => [path, hash(join(output, path))]));
  write(join(output, 'result.json'), { schema: 1, task: 'custom-native-permission-guard-replay-k212', passed: true,
    inputs: before, receipts, cases: cases.length, mutations: mutations.length,
    nativeAdmission: false, nativeQualification: false, guestSlotsReserved: 0 });
  console.log(JSON.stringify({ passed: true, cases: cases.length, mutations: mutations.length, nativeAdmission: false, output }));
}
try { main(); }
catch (error) {
  console.error(JSON.stringify({ code: 'NATIVE_GUARD_CHECK_FAILED', error: error.message,
    paths: error.paths,
    action: 'Inspect retained receipts; do not admit a guest. See --help.', nativeAdmission: false }));
  process.exitCode = 1;
}
