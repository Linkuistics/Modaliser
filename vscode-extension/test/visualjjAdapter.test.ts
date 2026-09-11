import assert from "node:assert/strict";
import { it } from "node:test";
import { visualjjAdapter } from "../src/visualjjAdapter";

it("binds only the exact view command, focus options and unscoped preference", async () => {
  const calls: unknown[] = [];
  const adapter = visualjjAdapter({
    commands: {
      getCommands: async (filter: boolean) => { calls.push(["getCommands", filter]); return ["other", "visualjj.isl.focus"]; },
      executeCommand: async (...args: unknown[]) => { calls.push(args); },
    },
    workspace: {
      getConfiguration: (...args: unknown[]) => {
        calls.push(["getConfiguration", ...args]);
        return { get: (key: string, fallback: unknown) => { calls.push(["get", key, fallback]); return false; } };
      },
    },
    window: { showInformationMessage: (...args: unknown[]) => { calls.push(["message", ...args]); return Promise.resolve(undefined); } },
  }, () => {});
  assert.equal(await adapter.visualjjAvailable(), true);
  assert.equal(adapter.visualjjPanelPreference(), false);
  await adapter.focusVisualjj();
  adapter.inform("unavailable");
  assert.deepEqual(calls, [
    ["getCommands", true], ["getConfiguration", "visualjj"],
    ["get", "showMainViewInPanel", false], ["visualjj.isl.focus", { preserveFocus: false }],
    ["message", "unavailable"],
  ]);
});
