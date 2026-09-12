// Checks recorded metadata and immutable inputs, not native keyboard focus.
// Inspect the adjacent screenshots for the Space-key scroll effect.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = name => readFileSync(new URL(name, import.meta.url), "utf8");
const json = name => JSON.parse(read(name));
const rows = text => text.trim().split("\n").filter(Boolean).map(JSON.parse);
const trials = [
  ["selected", "SELECTED", true],
  ["hidden", "HIDDEN", false],
  ["native-group", "NATIVEGROUP", true],
  ["native-next", "NATIVENEXT", false],
  ["hidden-repeat", "HIDDENREPEAT", false],
  ["recreated", "RECREATED", false],
  ["hidden-center", "HIDDENCENTER", false],
  ["reselected", "RESELECTED", true],
];
let previousTerminal = "";
const result = [];
for (const [name, label, initiallySelected] of trials) {
  const beforeTerminal = read(`${name}-before-terminal.jsonl`);
  assert.equal(read(`${name}-after-terminal.jsonl`), beforeTerminal, `${name}: terminal received post-action bytes`);
  assert.ok(beforeTerminal.startsWith(previousTerminal), `${name}: terminal history changed`);
  const fresh = rows(beforeTerminal.slice(previousTerminal.length));
  assert.equal(fresh.map(row => row.text).join(""), `${label}\x1b[B`, `${name}: fresh stdin control`);
  assert.equal(fresh.map(row => row.hex).join(""), Buffer.from(`${label}\x1b[B`).toString("hex"));
  previousTerminal = beforeTerminal;
  const before = json(`${name}-before-parts.json`).result;
  const after = json(`${name}-after-parts.json`).result;
  assert.equal(after.peer, before.peer);
  assert.equal(before.editors.length, 2);
  assert.deepEqual(after.editors.map(({ active, ...row }) => row), before.editors.map(({ active, ...row }) => row));
  assert.equal(before.editors[1].label, "focus.svg");
  assert.equal(before.editors[1].group, 1);
  assert.equal(before.editors[1].active, initiallySelected);
  assert.equal(after.editors[1].active, true);
  for (const phase of ["before", "after"]) {
    const api = json(`${name}-${phase}-tabs.json`);
    assert.equal(api.version, "1.137.0");
    assert.equal(api.groups.length, 1);
    assert.equal(api.groups[0].column, 1);
    assert.equal(api.groups[0].tabs[1].index, 1);
    assert.equal(api.groups[0].tabs[1].label, "focus.svg");
    assert.deepEqual(api.groups[0].tabs[1].kinds, ["TabInputCustom"]);
    assert.deepEqual(api.groups[0].tabs[0].kinds, ["TabInputText"]);
  }
  result.push({ trial: name, freshTerminalControl: true, noPostActionTerminalBytes: true, savedSelector: true, token: before.editors[1].token });
}
assert.equal(json("recreated-closed-parts.json").result.editors.length, 0);
assert.notEqual(result[0].token, result[5].token);
const inventories = {};
for (const scope of ["subjects", "source"]) {
  const before = json(`${scope}-before.json`);
  assert.ok(before.length > 0);
  assert.equal(new Set(before.map(row => row.path)).size, before.length);
  assert.deepEqual(json(`${scope}-after.json`), before, `${scope}: input changed`);
  inventories[scope] = before.length;
}
const local = json("source-before.json");
const guest = json("subjects-before.json");
const companion = local.filter(row => row.path === "vscode-extension/package.json" || row.path.startsWith("vscode-extension/out/src/"));
for (const row of companion) {
  const path = row.path.replace("vscode-extension", "/tmp/k36-extensions/antony.modaliser-companion-dev");
  assert.equal(guest.find(item => item.path === path)?.sha256, row.sha256, path);
}
assert.equal(json("clone-stop.json").stopped, true);
console.log(JSON.stringify({ metadataChecksPass: true, trials: result, inventories, matchingCompanionFiles: companion.length, scope: "Keyboard scroll outcomes require the screenshots; unchanged terminal bytes alone do not prove destination focus." }, null, 2));
