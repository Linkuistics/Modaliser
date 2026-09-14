// Guest-only wiring of the retained exchange to real ordinary editor selection.
import type * as VSCode from "vscode";
import type { Socket } from "node:net";
import { createPeer } from "./carrier";
import { editorActivationAdapter } from "./editorActivation";
import { focusEditor } from "./actions";
import type { PeerEnv } from "./peerEnv";
import type { TokenRegistry } from "./registry";

export function installCarrier(
  vscode: typeof VSCode, context: VSCode.ExtensionContext, env: PeerEnv, registry: TokenRegistry,
): (line: string, socket: Socket) => boolean {
  let hold = false;
  let release: (() => void) | undefined;
  let sequence = 0;
  const events: { sequence: number; name: string; value?: string | number }[] = [];
  const record = (name: string, value?: string | number): void => {
    if (events.length === 256) events.shift();
    events.push({ sequence: ++sequence, name, ...(value === undefined ? {} : { value }) });
  };
  const adapter = editorActivationAdapter({
    window: vscode.window,
    commands: {
      async executeCommand(command) {
        record("command-enter", command);
        const result = await vscode.commands.executeCommand(command);
        record("workbench-return", command);
        // Instrument only the return seam after the actual command resolves.
        // This does not claim that VS Code's own promise remains unresolved.
        if (hold) await new Promise<void>(resolve => { release = resolve; record("held", command); });
        record("adapter-command-return", command);
        return result;
      },
    },
  }, env.log);
  const peer = createPeer(async (token, signal) => {
    record("activation-enter", token);
    // One invocation at a time owns this adapter. No image-ready hook is added.
    const invocation: PeerEnv = {
      ...env,
      activateEditor: selector => adapter.activateEditor(selector, signal),
    };
    try { await focusEditor(invocation, registry, token); }
    finally { record("activation-return", token); }
  });
  void peer.listen(env.peer + ".c").catch(error => env.log(String(error)));
  context.subscriptions.push({ dispose: () => { void peer.close(); } });
  return (line, socket) => {
    let value: { op?: string; action?: string };
    try { value = JSON.parse(line) as typeof value; } catch { return false; }
    if (value.op !== "k135-control") return false;
    if (value.action === "hold") hold = true;
    else if (value.action === "release") {
      hold = false;
      const callback = release;
      release = undefined;
      callback?.();
    }
    socket.end(JSON.stringify({ hold, held: release !== undefined, sequence, events }) + "\n");
    return true;
  };
}
