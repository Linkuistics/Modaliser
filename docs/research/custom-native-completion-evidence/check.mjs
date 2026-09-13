import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { prepare, here, repo } from "./prepare.mjs";

const scratch = mkdtempSync(join(tmpdir(), "modaliser-k123-"));
const compiler = join(repo, "vscode-extension/node_modules/typescript/bin/tsc");
function run(args) {
  const result = spawnSync(process.execPath, args, {
    encoding: "utf8", timeout: 15000, maxBuffer: 8 * 1024 * 1024,
  });
  assert.equal(result.error, undefined, "harness process must return");
  assert.equal(result.signal, null);
  return result;
}
function inventory(paths) {
  return Object.fromEntries(paths.sort().map(path => [relative(repo, path),
    createHash("sha256").update(readFileSync(path)).digest("hex")]));
}
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)]);
}
function testRun(path, names) {
  const args = ["--test", "--test-reporter=tap", "--test-timeout=2000"];
  if (names) args.push("--test-name-pattern=^(?:" + names.map(name =>
    name.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&")).join("|") + ")$");
  const result = run([...args, path]);
  const cases = [...result.stdout.matchAll(/^(not ok|ok) \d+ - (.+)$/gm)]
    .map(match => ({ name: match[2], passed: match[1] === "ok" }));
  return { ...result, cases };
}
function tests(path) {
  const result = testRun(path);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.ok(result.cases.length > 0 && result.cases.every(item => item.passed));
  return result.cases;
}
const controls = [
  {
    name: "early-drain-return", file: "carrier.ts",
    from: "if (!invocation.task) invocation.returned = true;", to: "invocation.returned = true;",
    test: "drain waits for actual navigation return after disconnect",
  },
  {
    name: "forget-lost-return", file: "carrier.ts",
    from: "invocation.returned = true;\n          publish(invocation);",
    to: "invocation.returned = true;\n          publish(invocation);\n          current = undefined;",
    test: "a returned result lost on the socket remains available to a replacement reader",
  },
  {
    name: "ignore-key", file: "carrier.ts",
    from: "!invocation || frame.key !== invocation.key", to: "!invocation",
    test: "stale invocation frames cannot start or release its successor",
  },
  {
    name: "skip-peer-retirement", file: "carrier.ts",
    from: "if (key !== undefined) await drain(target.peer, key);", to: "void key;",
    test: "latest non-image selection waits for the earlier native call and peer retirement",
  },
  {
    name: "drop-external-cancellation", file: "src/editorActivation.ts",
    from: "signal?.addEventListener('abort', abort, { once: true });", to: "void abort;",
    test: "drain waits for actual navigation return after disconnect",
  },
  {
    name: "omit-supersession", file: "coordinator.ts",
    from: "if (active !== undefined) cancel(active);\n      // Admission",
    to: "// Admission",
    test: "latest non-image selection waits for the earlier native call and peer retirement",
  },
];
try {
  const paths = [...files(join(repo, "vscode-extension/src")),
    ...files(join(repo, "vscode-extension/test")),
    ...files(here).filter(path => /\.(ts|mjs)$/.test(path)),
    join(here, "../custom-native-issuance-evidence/coordinator.ts"), compiler,
    join(here, "../custom-native-issuance-evidence/coordinator.test.ts"),
    join(repo, "vscode-extension/node_modules/typescript/lib/_tsc.js"),
    join(repo, "vscode-extension/package.json"), join(repo, "vscode-extension/package-lock.json"),
    process.execPath];
  const before = inventory(paths);
  prepare(scratch);
  const listed = run([compiler, "-p", scratch, "--listFilesOnly"]);
  assert.equal(listed.status, 0, listed.stdout + listed.stderr);
  const compiledPaths = [...listed.stdout.trim().split("\n").filter(Boolean), join(scratch, "tsconfig.json")];
  const compiledBefore = inventory(compiledPaths);
  const compiled = run([compiler, "-p", scratch]);
  assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
  const carrier = tests(join(scratch, "out/carrier.test.js"));
  const companion = tests(join(scratch, "out/test/editorActivation.test.js"));
  const host = tests(join(scratch, "out/coordinator.test.js"));
  const declared = [...readFileSync(join(here, "carrier.test.ts"), "utf8")
    .matchAll(/test\("([^"]+)"/g)].map(match => ({ name: match[1], passed: true }));
  assert.deepEqual(carrier, declared, "every declared carrier case must run");
  assert.deepEqual(inventory(compiledPaths), compiledBefore, "compiled inputs must remain unchanged");
  const mutations = [];
  for (const control of controls) {
    const variant = join(scratch, "variants", control.name);
    prepare(variant);
    const subject = join(variant, control.file);
    const source = readFileSync(subject, "utf8");
    assert.equal(source.split(control.from).length, 2, control.name + " needs one patch site");
    writeFileSync(subject, source.replace(control.from, control.to));
    const mutantBefore = inventory(files(variant));
    const built = run([compiler, "-p", variant]);
    assert.equal(built.status, 0, built.stdout + built.stderr);
    const independent = "opening and releasing without start issues no command";
    const result = testRun(join(variant, "out/carrier.test.js"), [control.test, independent]);
    assert.equal(result.status, 1, control.name + " must fail an assertion");
    assert.match(result.stdout, /ERR_ASSERTION/);
    assert.doesNotMatch(result.stdout, /test timed out|cancelledByParent|hookFailed|unhandledRejection/);
    const order = items => [...items].sort((a, b) => a.name.localeCompare(b.name));
    assert.deepEqual(order(result.cases), order([
      { name: control.test, passed: false }, { name: independent, passed: true },
    ]), control.name + " must fail only the intended case");
    const mutantPaths = Object.keys(mutantBefore).map(path => join(repo, path));
    assert.deepEqual(inventory(mutantPaths), mutantBefore, control.name + " subjects moved during measurement");
    mutations.push({ name: control.name, cases: result.cases,
      subject: control.file, digest: createHash("sha256").update(readFileSync(subject)).digest("hex") });
  }
  assert.deepEqual(inventory(paths), before, "named inputs must remain unchanged");
  const generatedSubjects = Object.fromEntries(Object.entries(compiledBefore).map(([path, digest]) =>
    [path.startsWith(relative(repo, scratch) + "/") ? "$scratch/" + path.slice(relative(repo, scratch).length + 1) : path, digest]));
  writeFileSync(join(here, "verification.json"), JSON.stringify({
    node: process.version, carrier, companion, host, mutations, subjects: before,
    compiledSubjects: generatedSubjects, subjectsUnchanged: true,
    scope: "Real local Unix sockets; scratch extensions of the host coordinator and companion activation adapter; inert native commands and focus. No host or GUI acceptance.",
  }, null, 2) + "\n");
  console.log(JSON.stringify({ carrierCases: carrier.length, companionCases: companion.length,
    hostCases: host.length, mutationControls: mutations.length, subjectsUnchanged: true }));
} finally { rmSync(scratch, { recursive: true, force: true }); }
