// An inert replay of one installed VSCode handler, not an editor/GUI test.
// Source: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorCommands.ts
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const root = "/Applications/Visual Studio Code.app/Contents/Resources/app/";
const paths = [
  fileURLToPath(import.meta.url),
  root + "package.json",
  root + "product.json",
  root + "out/vs/workbench/workbench.desktop.main.js",
];
const bytes = paths.map((path) => readFileSync(path));
const digest = (data) => createHash("sha256").update(data).digest("hex");
const before = bytes.map(digest);
const version = JSON.parse(bytes[1]).version;
const commit = JSON.parse(bytes[2]).commit;
assert.equal(version, "1.137.0");
assert.equal(commit, "645f29cc3176500b4b5762ba887cf2a7f0ffdf2c");
assert.equal(before[3], "e04cb8ec68016ccf4557690a2c8c908c3534614af1abe4c5c557157548169d78",
  "Different bundle: inspect its source before updating this replay");

const source = bytes[3].toString();
const matches = [...source.matchAll(/function A7n\(\)\{let s=(.*?);Ge\.registerCommand\(\{id:A5o,handler:s\}\)/g)];
assert.equal(matches.length, 1, "Expected exactly the inspected handler");
assert.ok(source.includes('A5o="workbench.action.openEditorAtIndex"'));
const serviceKey = Symbol("inert editor service");
// Evaluate only the extracted expression. No VSCode bundle startup, imports,
// network, terminal or real editor service is available to this expression.
const handler = runInNewContext(`(${matches[0][1]})`, { ne: serviceKey }, { timeout: 1000 });
const results = [];

for (const scenario of ["stable", "reorder", "replace", "active-group", "no-pane"]) {
  const target = { label: "target" };
  const other = { label: "other" };
  let tabs = [target, other];
  const selected = [];
  const group = { getEditorByIndex: (index) => tabs[index] };
  const service = {
    activeEditorPane: { group },
    openEditor: (editor) => { selected.push(editor); return Promise.resolve(); },
  };
  // The extension has just checked the exact target and computed its index.
  const index = tabs.indexOf(target);
  assert.equal(tabs[index], target);
  // The workbench changes before the queued RPC handler executes; the
  // extension's tab replica need not have received that change yet.
  if (scenario === "reorder") tabs = [other, target];
  if (scenario === "replace") tabs = [other];
  if (scenario === "active-group") {
    service.activeEditorPane = { group: { getEditorByIndex: () => other } };
  }
  if (scenario === "no-pane") service.activeEditorPane = undefined;
  const returned = handler({ get: (key) => {
    assert.equal(key, serviceKey);
    return service;
  } }, index);
  const expected = scenario === "no-pane" ? [] : [scenario === "stable" ? target : other];
  assert.deepEqual(selected, expected);
  assert.equal(returned, undefined);
  results.push({ scenario, selected: selected.map((editor) => editor.label) });
}

let finish;
let loaded = false;
const pending = new Promise((resolve) => { finish = resolve; });
const service = {
  activeEditorPane: { group: { getEditorByIndex: () => ({ label: "target" }) } },
  openEditor: () => pending.then(() => { loaded = true; }),
};
await handler({ get: () => service }, 0);
assert.equal(loaded, false, "Awaiting the command did not await loading");
results.push({ scenario: "pending-load-after-command-await", loaded });
finish();
await pending;
assert.equal(loaded, true);

const after = paths.map((path) => digest(readFileSync(path)));
assert.deepEqual(after, before, "A measured input changed during the replay");
console.log(JSON.stringify({
  version,
  commit,
  inputs: paths.map((path, index) => ({ path, sha256: before[index] })),
  unchangedAfterRun: true,
  results,
}, null, 2));
