// The four checks a notification makes before it acts.
//
// Three of these pin properties no Swift test can see, because they are
// refusals and a refusal is silent on the wire: from Modaliser's side a
// refused press and a delivered one are the same nothing.

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { focusEditor, focusTerminal } from "../src/actions";
import { dispatch } from "../src/dispatch";
import { buildParts } from "../src/parts";
import { TokenRegistry } from "../src/registry";
import {
  FakeEnv,
  FakeTab,
  TabInputCustom,
  TabInputNotebook,
  TabInputWebview,
  TabInputTextDiff,
  TabInputNotebookDiff,
  TabInputTerminal,
  textTab,
} from "./fakes";

describe("focus-terminal", () => {
  it("shows the terminal its token names, without stealing focus twice", () => {
    const env = new FakeEnv();
    const zsh = env.terminal("zsh");
    const build = env.terminal("build");
    const registry = new TokenRegistry();
    const reply = buildParts(env, registry);

    focusTerminal(env, registry, reply.terminals[1]!.token);
    assert.equal(build.shown, 1);
    assert.equal(build.lastPreserveFocus, false);
    assert.equal(zsh.shown, 0);
  });

  it("refuses while the window is not focused", () => {
    const env = new FakeEnv();
    const zsh = env.terminal("zsh");
    const registry = new TokenRegistry();
    const token = buildParts(env, registry).terminals[0]!.token;

    // The human moved to another window between the read and the press.
    env.isFocused = false;
    focusTerminal(env, registry, token);

    assert.equal(zsh.shown, 0);
    assert.match(env.logs.join("\n"), /not focused/);
  });

  it("refuses an editor's token", () => {
    const env = new FakeEnv();
    env.terminal("zsh");
    env.group(1).add(textTab("fsm.sld", "/p/fsm.sld"));
    const registry = new TokenRegistry();
    const reply = buildParts(env, registry);

    focusTerminal(env, registry, reply.editors[0]!.token);
    assert.equal(env.terminalList[0]!.shown, 0);
  });

  it("refuses a terminal that has been closed since the read", () => {
    const env = new FakeEnv();
    const zsh = env.terminal("zsh");
    const registry = new TokenRegistry();
    const token = buildParts(env, registry).terminals[0]!.token;

    // Closed with no `parts` in between, so the token is STILL MAPPED — this
    // is the membership check, not the lookup, and `show()` on a disposed
    // terminal is unspecified behaviour rather than a contract to rest on.
    env.closeTerminal(zsh);
    focusTerminal(env, registry, token);

    assert.equal(zsh.shown, 0);
    assert.match(env.logs.join("\n"), /no longer open/);
  });

  it("refuses a token nothing ever minted", () => {
    const env = new FakeEnv();
    env.terminal("zsh");
    const registry = new TokenRegistry();
    buildParts(env, registry);
    focusTerminal(env, registry, 9999);
    assert.equal(env.terminalList[0]!.shown, 0);
  });
});

describe("focus-editor position/name dispatch", () => {
  const inputs = [
    new TabInputCustom({ fsPath: "/p/file" }, "custom"),
    new TabInputNotebook({ fsPath: "/p/file" }, "notebook"),
    new TabInputWebview("webview"),
    new TabInputTextDiff({ fsPath: "/p/a" }, { fsPath: "/p/b" }),
    new TabInputNotebookDiff({ fsPath: "/p/a" }, { fsPath: "/p/b" }, "notebook"),
    new TabInputTerminal(),
    { unknownInput: true },
    textTab("text", "/p/file").input,
  ];
  for (const input of inputs) {
    it(`selects input kind ${inputs.indexOf(input)} through native navigation`, async () => {
      const env = new FakeEnv();
      const group = env.group(1);
      group.add(textTab("start", "/p/start")).isActive = true;
      const target = group.add(new FakeTab("target", input));
      const registry = new TokenRegistry();
      const token = buildParts(env, registry).editors[1]!.token;
      assert.notEqual(token, null);
      assert.equal(await dispatch(env, registry, JSON.stringify({
        method: "focus-editor", params: { token },
      })), null);
      assert.equal(target.isActive, true);
      assert.equal(env.navigation.keyboardFocus, "editor");
    });
  }

  it("keeps duplicate resources in their originating groups after group reorder", async () => {
    const env = new FakeEnv();
    const left = env.group(1), right = env.group(2);
    const a = left.add(textTab("same", "/p/file"));
    right.add(textTab("same", "/p/file")).isActive = true;
    const registry = new TokenRegistry();
    const token = buildParts(env, registry).editors[0]!.token;
    env.navigation.activeGroup = right;
    left.viewColumn = 2; right.viewColumn = 1;
    env.navigation.gridOrder = [right, left];
    await focusEditor(env, registry, token);
    assert.equal(env.navigation.activeGroup, left);
    assert.equal(a.isActive, true);
  });

  it("accepts a replacement with the same name at the saved slot without a new parts read", async () => {
    const env = new FakeEnv();
    const group = env.group(1);
    const original = group.add(textTab("same", "/p/old"));
    const registry = new TokenRegistry();
    const token = buildParts(env, registry).editors[0]!.token;
    group.remove(original);
    const replacement = group.add(textTab("same", "/p/new"));
    await focusEditor(env, registry, token);
    assert.equal(replacement.isActive, true);
    assert.equal(original.isActive, false);
  });

  for (const mutation of ["rename", "move", "close", "wrong kind", "focus"]) {
    it(`refuses ${mutation} between listing and activation`, async () => {
      const env = new FakeEnv();
      const group = env.group(1);
      const tab = group.add(textTab("same", "/p/file"));
      const registry = new TokenRegistry();
      env.terminal("same");
      const rows = buildParts(env, registry);
      if (mutation === "rename") tab.label = "renamed";
      if (mutation === "move") { group.remove(tab); env.group(2).add(tab); }
      if (mutation === "close") group.remove(tab);
      if (mutation === "focus") env.isFocused = false;
      await focusEditor(env, registry, mutation === "wrong kind" ? rows.terminals[0]!.token : rows.editors[0]!.token);
      assert.deepEqual(env.navigation.calls, []);
      assert.ok(env.logs.length > 0);
    });
  }
});
