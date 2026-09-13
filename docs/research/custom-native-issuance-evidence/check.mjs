// Offline design checks. Timeouts bound this harness, never live operation calls.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync, readFileSync, realpathSync, rmSync, mkdirSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../../..");
const compiler = join(repo, "vscode-extension/node_modules/typescript/bin/tsc");
const scratch = mkdtempSync(join(tmpdir(), "modaliser-k121-"));
const source = readFileSync(join(here, "coordinator.ts"), "utf8");
const tests = readFileSync(join(here, "coordinator.test.ts"), "utf8");
const config = JSON.parse(readFileSync(join(here, "tsconfig.json"), "utf8"));
const literalTests = [...tests.matchAll(/test\("([^"]+)"/g)].map(match => match[1]);

function execute(args) {
  const result = spawnSync(process.execPath, args, {
    cwd: repo, encoding: "utf8", timeout: 15000, maxBuffer: 8 * 1024 * 1024,
  });
  assert.equal(result.error, undefined, "harness child must actually return");
  assert.equal(result.signal, null, "no child signal counts as completion");
  assert.ok(result.status === 0 || result.status === 1, "unexpected child status");
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function compile(project, outDir) {
  const result = execute([compiler, "-p", project, "--outDir", outDir]);
  assert.equal(result.status, 0, result.stdout + result.stderr);
}

function inputs(project) {
  const result = execute([compiler, "-p", project, "--listFilesOnly"]);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout.trim().split("\n").filter(Boolean);
}

function hash(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

const subjects = [...new Set([
  ...inputs(here),
  ...inputs(join(repo, "vscode-extension")),
  compiler,
  join(repo, "vscode-extension/node_modules/typescript/lib/_tsc.js"),
  join(repo, "vscode-extension/node_modules/typescript/package.json"),
  join(repo, "vscode-extension/package.json"),
  join(repo, "vscode-extension/package-lock.json"),
  join(repo, "vscode-extension/tsconfig.json"),
  join(here, "tsconfig.json"),
  fileURLToPath(import.meta.url),
  realpathSync(process.execPath),
])].sort();
const inventory = () => Object.fromEntries(subjects.map(path => [relative(repo, path), hash(path)]));
const before = inventory();
const escaped = name => name.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");

function runTests(path, names) {
  const args = ["--test", "--test-reporter=tap", "--test-timeout=2000"];
  if (names) args.push("--test-name-pattern=^(?:" + names.map(escaped).join("|") + ")$");
  const result = execute([...args, path]);
  const cases = [...result.stdout.matchAll(/^(not ok|ok) \d+ - (.+)$/gm)]
    .map(match => ({ name: match[2], passed: match[1] === "ok" }));
  assert.ok(cases.length > 0, "test output must contain actual named cases");
  return { ...result, cases };
}

const mutations = [
  {
    name: "parallel-start",
    from: "if (!running) void drain();",
    to: "void drain();",
    test: "admission precedes connection: only the newest waiting target starts",
    control: "cancellation before dispatch prevents the native call",
  },
  {
    name: "ignore-cancellation",
    from: "!request.closed && !request.cancellation.signal.aborted && !disposed;",
    to: "!request.closed && !disposed;",
    test: "cancellation before dispatch prevents the native call",
    control: "admission retains the originating peer and token value",
  },
  {
    name: "repeat-dispatch",
    from: " || request.dispatched",
    to: "",
    test: "dispatch invokes the effect inline and permits at most one call",
    control: "cancellation before dispatch prevents the native call",
  },
  {
    name: "release-before-native-return",
    from: "await request.nativeReturned;",
    to: "await Promise.resolve();",
    test: "cancellation after dispatch retains a native call even when its runner returns",
    control: "cancellation before dispatch prevents the native call",
  },
  {
    name: "revive-completed-scope",
    from: "active === request &&\n    !request.closed && ",
    to: "",
    test: "completion closes an uncancelled scope before stale callbacks run",
    control: "cancellation before dispatch prevents the native call",
  },
  {
    name: "overwrite-after-callback",
    from: "if (active !== undefined) cancel(active);\n      // Admission",
    to: "if (active !== undefined) cancel(active);\n      waiting = request;\n      // Admission",
    test: "a synchronous cancellation callback cannot let an older admission replace a newer one",
    control: "cancellation before dispatch prevents the native call",
  },
  {
    name: "retain-mutable-target",
    from: "Object.freeze({ peer: target.peer, token: target.token })",
    to: "target",
    test: "admission retains the originating peer and token value",
    control: "cancellation before dispatch prevents the native call",
  },
];

try {
  const compiled = join(scratch, "baseline");
  compile(here, compiled);
  const prototype = runTests(join(compiled, "coordinator.test.js"));
  assert.equal(prototype.status, 0, prototype.stdout + prototype.stderr);
  assert.deepEqual(prototype.cases, literalTests.map(name => ({ name, passed: true })));
  const controls = [];
  for (const mutation of mutations) {
    assert.equal(source.split(mutation.from).length, 2, mutation.name + " must have one patch site");
    const variant = join(scratch, mutation.name);
    mkdirSync(variant);
    writeFileSync(join(variant, "coordinator.ts"), source.replace(mutation.from, mutation.to));
    writeFileSync(join(variant, "coordinator.test.ts"), tests);
    writeFileSync(join(variant, "tsconfig.json"), JSON.stringify({
      ...config,
      compilerOptions: {
        ...config.compilerOptions,
        typeRoots: [join(repo, "vscode-extension/node_modules/@types")],
      },
    }));
    compile(variant, join(variant, "out"));
    const result = runTests(join(variant, "out/coordinator.test.js"), [mutation.test, mutation.control]);
    assert.equal(result.status, 1, mutation.name + " must fail its assertion");
    assert.match(result.stdout, /ERR_ASSERTION/);
    assert.doesNotMatch(result.stdout, /test timed out|cancelledByParent|hookFailed|unhandledRejection/);
    assert.deepEqual(
      [...result.cases].sort((a, b) => a.name.localeCompare(b.name)),
      [{ name: mutation.test, passed: false }, { name: mutation.control, passed: true }]
        .sort((a, b) => a.name.localeCompare(b.name)),
      mutation.name + " must fail only the named behavioral check",
    );
    controls.push({ name: mutation.name, cases: result.cases, assertionFailure: true });
  }
  const companionBuild = join(scratch, "companion");
  compile(join(repo, "vscode-extension"), companionBuild);
  const companion = runTests(join(companionBuild, "test/editorActivation.test.js"));
  assert.equal(companion.status, 0, companion.stdout + companion.stderr);
  assert.ok(companion.cases.every(item => item.passed));
  const after = inventory();
  assert.deepEqual(after, before, "named measurement inputs must remain unchanged");
  const result = {
    runtime: process.version,
    compiler: JSON.parse(readFileSync(join(repo,
      "vscode-extension/node_modules/typescript/package.json"), "utf8")).version,
    prototype: prototype.cases,
    mutationControls: controls,
    existingCompanionAdapter: companion.cases,
    subjects: before,
    subjectsUnchanged: true,
    scope: "Inert host prototype and separate current companion adapter; no real transport, native focus or GUI acceptance.",
  };
  writeFileSync(join(here, "verification.json"), JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify({
    prototype: result.prototype.length,
    mutations: controls.length,
    companion: result.existingCompanionAdapter.length,
    subjects: subjects.length,
    subjectsUnchanged: true,
  }));
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
