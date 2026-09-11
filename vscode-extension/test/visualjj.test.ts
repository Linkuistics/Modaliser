import assert from "node:assert/strict";
import { it } from "node:test";
import { dispatch } from "../src/dispatch";
import { buildParts } from "../src/parts";
import { TokenRegistry } from "../src/registry";
import { FakeEnv } from "./fakes";

class VisualEnv extends FakeEnv {
  available = true;
  panel: unknown = false;
  checks = 0;
  focuses = 0;
  messages: string[] = [];
  override async visualjjAvailable(): Promise<boolean> { this.checks++; return this.available; }
  override visualjjPanelPreference(): unknown { return this.panel; }
  override async focusVisualjj(): Promise<unknown> { this.focuses++; return undefined; }
  override inform(message: string): void { this.messages.push(message); }
}
const press = (env: VisualEnv) => dispatch(env, new TokenRegistry(), JSON.stringify({
  id: 1, method: "focus-visualjj", params: { command: "evil", view: "other", setting: true },
}));

it("advertises fixed focus support without changing row identities", () => {
  const env = new VisualEnv();
  env.terminal("zsh");
  const registry = new TokenRegistry();
  const first = buildParts(env, registry);
  assert.deepEqual((first as unknown as { capabilities: string[] }).capabilities, ["focus-visualjj"]);
  assert.deepEqual(buildParts(env, registry).terminals, first.terminals);
});
it("focuses on every press and ignores caller-selected targets", async () => {
  const env = new VisualEnv();
  assert.equal(await press(env), null);
  assert.equal(await press(env), null);
  assert.equal(env.focuses, 2);
  assert.equal(env.checks, 2);
  assert.deepEqual(env.messages, []);
});
for (const [available, panel, message] of [
  [false, false, /installed and enabled/],
  [true, true, /editor panel/],
  [true, "false", /preference/],
] as const) {
  it(`explains unavailable state ${available}/${panel} without dispatch`, async () => {
    const env = new VisualEnv();
    env.available = available; env.panel = panel;
    assert.equal(await press(env), null);
    assert.equal(env.focuses, 0);
    assert.equal(env.messages.length, 1);
    assert.match(env.messages[0]!, message);
    assert.equal(env.panel, panel);
  });
}
it("refuses before querying when its window is not focused", async () => {
  const env = new VisualEnv(); env.isFocused = false;
  assert.equal(await press(env), null);
  assert.equal(env.checks, 0);
  assert.equal(env.focuses, 0);
  assert.deepEqual(env.messages, []);
  assert.ok(env.logs.length > 0);
});
it("rechecks focus after availability resolves", async () => {
  const env = new VisualEnv();
  env.visualjjAvailable = async () => { env.isFocused = false; return true; };
  assert.equal(await press(env), null);
  assert.equal(env.focuses, 0);
  assert.deepEqual(env.messages, []);
});
it("reads effective preference after availability resolves", async () => {
  const env = new VisualEnv();
  env.visualjjAvailable = async () => { env.panel = true; return true; };
  assert.equal(await press(env), null);
  assert.equal(env.focuses, 0);
  assert.match(env.messages[0]!, /editor panel/);
});
for (const operation of ["availability", "preference", "dispatch"] as const) {
  for (const loseFocus of [false, true]) {
    it(`contains ${operation} failure, focus lost=${loseFocus}`, async () => {
      const env = new VisualEnv();
      const fail = () => { if (loseFocus) env.isFocused = false; throw new Error("broken"); };
      if (operation === "availability") env.visualjjAvailable = async () => fail();
      if (operation === "preference") env.visualjjPanelPreference = fail;
      if (operation === "dispatch") env.focusVisualjj = async () => fail();
      assert.equal(await press(env), null);
      assert.equal(env.messages.length, loseFocus ? 0 : 1);
      assert.ok(env.logs.length > 0);
    });
  }
}
