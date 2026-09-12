// Verify retained observations, not an emulation of editor focus behavior.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const root = new URL("./", import.meta.url);
const json = name => JSON.parse(readFileSync(new URL(name, root), "utf8"));
const lines = name => readFileSync(new URL(name, root), "utf8").trim().split("\n").map(JSON.parse);
const results = [];
for (const [name, baseline] of [
  ["selected", "SELECTED"], ["hidden", "HIDDEN"], ["recreated", "RECREATED"],
  ["native-group", "NATIVEGROUP"], ["native-next", "NATIVENEXT"]
]) {
  const terminalBefore = lines(`${name}-before-terminal.jsonl`);
  const terminalAfter = lines(`${name}-after-terminal.jsonl`);
  assert(terminalBefore.map(row => row.text).join("").endsWith(`${baseline}\u001b[B`));
  assert.deepEqual(terminalAfter, terminalBefore, `${name}: input reached the terminal after selection`);
  const before = lines(`${name}-before-events.jsonl`);
  const after = lines(`${name}-after-events.jsonl`);
  assert.deepEqual(after.slice(0, before.length), before, `${name}: observation history changed`);
  assert(before.at(-1).time < terminalBefore.at(-1).time, `${name}: page reacted during terminal control`);
  const added = after.slice(before.length);
  const keys = added.filter(row => row.event === "keydown");
  assert.equal(keys.length, 5);
  for (const key of keys) {
    assert(key.time > terminalBefore.at(-1).time, `${name}: stale page key observation`);
    assert.equal(key.key, "ArrowDown");
    assert.equal(key.focused, true);
    assert.equal(key.element, "BODY");
    assert.equal(key.selection, "");
  }
  const startY = before.at(-1).y;
  const endY = after.at(-1).y;
  assert.equal(endY - startY, 200);
  const partsBefore = json(`${name}-before-parts.json`).result;
  const partsAfter = json(`${name}-after-parts.json`).result;
  assert.equal(partsAfter.peer, partsBefore.peer);
  assert.deepEqual(partsAfter.editors.map(({ token, label, group }) => ({ token, label, group })),
    partsBefore.editors.map(({ token, label, group }) => ({ token, label, group })));
  const tabs = json(`${name}-after-tabs.json`).groups;
  const target = tabs[0].tabs[1];
  assert.equal(tabs.length, 1);
  assert.equal(tabs[0].column, 1);
  assert.equal(tabs[0].active, true);
  assert.equal(target.index, 1);
  assert.equal(target.label, "K38 Reading");
  assert.equal(target.active, true);
  assert.equal(target.inputIsUndefined, true);
  assert.deepEqual(target.kinds, []);
  const initial = json(`${name}-before-tabs.json`).groups[0].tabs.filter(tab => tab.active);
  assert.deepEqual(initial.map(tab => tab.label),
    [name === "selected" || name === "native-group" ? "K38 Reading" : "alpha.txt"]);
  results.push({ name, terminalControl: true, terminalReceivedAfterSelection: false,
    pageArrowKeys: keys.length, startY, endY, selection: "", group: 1, index: 1 });
}
assert.deepEqual(json("subjects-after.json"), json("subjects-before.json"));
const source = json("source-before.json");
assert.deepEqual(json("source-after.json"), source);
for (const item of source) {
  const bytes = readFileSync(new URL(`../../../${item.path}`, root));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), item.sha256, item.path);
}
const matched = json("companion-match.json");
assert.equal(matched.matchedFiles, 33);
assert.equal(matched.files.length, 33);
for (const item of matched.files) {
  assert.equal(source.find(row => row.path === item.source)?.sha256, item.sha256);
  assert.equal(json("subjects-before.json").find(row => row.path === item.guest)?.sha256, item.sha256);
}
console.log(JSON.stringify({ results, unchangedGuestFiles: json("subjects-before.json").length,
  unchangedLocalInputs: source.length, matchedCompanionFiles: matched.files.length }, null, 2));
