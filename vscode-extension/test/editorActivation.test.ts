import assert from "node:assert/strict";
import { it } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { editorActivationAdapter } from "../src/editorActivation";
import type { EditorSelector } from "../src/peerEnv";
import { FakeEnv, FakeTab, textTab } from "./fakes";
import { FakeNavigation } from "./navigationFake";

function setup(count = 6) {
  const env = new FakeEnv();
  const group = env.group(1);
  for (let i = 0; i < count; i++) group.add(textTab(`tab${i}`, `/p/${i}`));
  if (group.tabs[0]) group.tabs[0].isActive = true;
  const native = new FakeNavigation(env);
  const { activateEditor } = editorActivationAdapter(native, (message) => env.log(message));
  const selector = (index: number): EditorSelector => ({ group, index, name: `tab${index}` });
  return { env, group, native, activateEditor, selector };
}

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

it("uses the shorter sequential tab direction and leaves preview state alone", async () => {
  const { group, native, activateEditor, selector } = setup();
  group.tabs[5]!.isPreview = true;
  await activateEditor(selector(5));
  assert.equal(group.tabs[5]!.isActive, true);
  assert.equal(group.tabs[5]!.isPreview, true);
  assert.deepEqual(native.calls, ["workbench.action.previousEditorInGroup"]);
});

it("explicitly focuses an already-selected editor from the terminal", async () => {
  const { native, activateEditor, selector } = setup();
  await activateEditor(selector(0));
  assert.equal(native.keyboardFocus, "editor");
  assert.deepEqual(native.calls, ["workbench.action.focusActiveEditorGroup"]);
});

it("traverses more than eight groups in grid order, including an empty starting group", async () => {
  const { env, group, native, activateEditor, selector } = setup();
  const other = Array.from({ length: 10 }, (_, i) => env.group(i + 2));
  native.gridOrder = [other[4]!, ...other.filter((g) => g !== other[4]), group];
  native.activeGroup = other[4];
  await activateEditor(selector(2));
  assert.equal(native.activeGroup, group);
  assert.equal(group.tabs[2]!.isActive, true);
  assert.equal(native.calls.filter((c) => c === "workbench.action.focusNextGroup").length, 10);
});

for (const change of ["missing group", "missing slot", "different name", "moved tab", "unfocused"]) {
  it(`refuses ${change} before any native command`, async () => {
    const { env, group, native, activateEditor, selector } = setup();
    const saved = selector(2);
    if (change === "missing group") env.groups = [];
    if (change === "missing slot") group.tabs.splice(2);
    if (change === "different name") group.tabs[2] = new FakeTab("replacement", {});
    if (change === "moved tab") group.tabs.reverse();
    if (change === "unfocused") env.isFocused = false;
    await activateEditor(saved);
    assert.deepEqual(native.calls, []);
    assert.ok(env.logs.length > 0);
  });
}

it("accepts a same-name replacement at the saved slot", async () => {
  const { group, activateEditor, selector } = setup();
  const saved = selector(2);
  const replacement = new FakeTab("tab2", { different: true });
  replacement.group = group;
  group.tabs[2] = replacement;
  await activateEditor(saved);
  assert.equal(replacement.isActive, true);
});

it("accepts native input-wrapper refresh during navigation", async () => {
  const { group, native, activateEditor, selector } = setup();
  native.effect = async (command) => {
    group.tabs.forEach((tab) => { tab.input = { refreshed: true }; });
    native.apply(command);
  };
  await activateEditor(selector(2));
  assert.equal(group.tabs[2]!.isActive, true);
});

for (const mutation of ["name", "slot", "group", "focus", "focus restored", "active group"]) {
  it(`stops further navigation after observed ${mutation} changes while a command is pending`, async () => {
    const { env, group, native, activateEditor, selector } = setup();
    const pending = deferred();
    native.effect = async (command) => { native.apply(command); await pending.promise; };
    const action = activateEditor(selector(3));
    assert.equal(native.calls.length, 1);
    if (mutation === "name") group.tabs[3] = new FakeTab("different", {});
    if (mutation === "slot") group.tabs.splice(3);
    if (mutation === "group") env.groups = [];
    if (mutation === "focus" || mutation === "focus restored") native.focus(false);
    if (mutation === "focus restored") native.focus(true);
    if (mutation === "active group") native.activeGroup = env.group(2);
    pending.resolve();
    await action;
    assert.equal(native.calls.length, 1);
  });
}

it("waits for delayed API state after command completion", async () => {
  const { group, native, activateEditor, selector } = setup();
  native.effect = async (command) => { setTimeout(() => native.apply(command), 5); };
  await activateEditor(selector(2));
  assert.equal(group.tabs[2]!.isActive, true);
  assert.equal(native.calls.length, 2);
  assert.equal(native.tabListeners.size + native.groupListeners.size + native.focusListeners.size, 0);
});

it("stops on no progress and releases event subscriptions", async () => {
  const { native, activateEditor, selector } = setup();
  native.effect = async () => {};
  await activateEditor(selector(2));
  assert.equal(native.calls.length, 1);
  assert.equal(native.tabListeners.size + native.groupListeners.size + native.focusListeners.size, 0);
});

it("stops a cycling group traversal even if grid order changes", async () => {
  const { env, native, activateEditor, selector } = setup();
  const first = env.group(2), second = env.group(3);
  native.activeGroup = first;
  native.gridOrder = [first, second];
  await activateEditor(selector(2));
  assert.equal(native.calls.length, 2);
});

it("does not release a pending command on active-tab events or elapsed observation time; latest request wins", async () => {
  const { group, native, activateEditor, selector } = setup(8);
  const pending = deferred();
  native.effect = async (command) => { native.apply(command); await pending.promise; };
  const first = activateEditor(selector(4));
  let firstSettled = false;
  void first.then(() => { firstSettled = true; });
  const discarded = activateEditor(selector(3));
  const latest = activateEditor(selector(0));
  await discarded;
  await delay(130);
  native.tabsChanged();
  assert.equal(firstSettled, false);
  assert.equal(native.calls.length, 1);
  native.effect = async (command) => { native.apply(command); };
  pending.resolve();
  await Promise.all([first, latest]);
  assert.equal(group.tabs[0]!.isActive, true);
  assert.deepEqual(native.calls, ["workbench.action.nextEditorInGroup", "workbench.action.previousEditorInGroup"]);
});

it("a rejected command releases the worker for the latest request", async () => {
  const { group, native, activateEditor, selector, env } = setup();
  const pending = deferred();
  native.effect = () => pending.promise;
  const first = activateEditor(selector(2));
  const latest = activateEditor(selector(5));
  native.effect = async (command) => { native.apply(command); };
  pending.reject(new Error("provider rejected"));
  await Promise.all([first, latest]);
  assert.equal(group.tabs[5]!.isActive, true);
  assert.match(env.logs.join("\n"), /provider rejected/);
});

it("a latest request can supersede post-command event waiting", async () => {
  const { native, activateEditor, selector } = setup();
  native.effect = async () => {};
  const first = activateEditor(selector(2));
  await delay(0);
  native.effect = async (command) => { native.apply(command); };
  await Promise.all([first, activateEditor(selector(0))]);
  assert.deepEqual(native.calls, ["workbench.action.nextEditorInGroup", "workbench.action.focusActiveEditorGroup"]);
});

it("a waiting request remembers focus loss even if focus returns before the pending command settles", async () => {
  const { group, native, activateEditor, selector } = setup();
  const pending = deferred();
  native.effect = async (command) => { native.apply(command); await pending.promise; };
  const first = activateEditor(selector(3));
  const latest = activateEditor(selector(5));
  native.focus(false);
  native.focus(true);
  pending.resolve();
  await Promise.all([first, latest]);
  assert.equal(native.calls.length, 1);
  assert.equal(group.tabs[1]!.isActive, true);
  assert.equal(native.focusListeners.size, 0);
});

it("observes delayed group updates while group columns and creation order change", async () => {
  const { env, group, native, activateEditor, selector } = setup();
  const start = env.group(2), middle = env.group(3);
  native.activeGroup = start;
  native.gridOrder = [start, middle, group];
  native.effect = async (command) => {
    setTimeout(() => {
      env.groups.reverse();
      group.viewColumn = 9;
      native.apply(command);
    }, 5);
  };
  await activateEditor(selector(2));
  assert.equal(native.activeGroup, group);
  assert.equal(group.tabs[2]!.isActive, true);
  assert.equal(native.calls.length, 4);
});

it("stops when the target group disappears during a pending group command", async () => {
  const { env, group, native, activateEditor, selector } = setup();
  native.activeGroup = env.group(2);
  const pending = deferred();
  native.effect = async (command) => { native.apply(command); await pending.promise; };
  const action = activateEditor(selector(2));
  env.groups = env.groups.filter((entry) => entry !== group);
  pending.resolve();
  await action;
  assert.deepEqual(native.calls, ["workbench.action.focusNextGroup"]);
});

it("bounds tab traversal when state keeps oscillating away from the target", async () => {
  const { group, native, activateEditor, selector, env } = setup();
  native.effect = async () => {
    group.tabs[0]!.isActive = !group.tabs[0]!.isActive;
    group.tabs[1]!.isActive = !group.tabs[0]!.isActive;
    native.tabsChanged();
  };
  await activateEditor(selector(3));
  assert.equal(native.calls.length, 6);
  assert.equal(group.tabs[3]!.isActive, false);
  assert.match(env.logs.join("\n"), /traversal exhausted/);
});
