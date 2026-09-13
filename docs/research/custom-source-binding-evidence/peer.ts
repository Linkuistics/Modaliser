// Owned-guest source-acquisition experiment; no editor action is dispatched.
import { randomUUID } from "node:crypto";
import type { Socket } from "node:net";
import type * as VSCode from "vscode";

export function sourceBinding(vscode: typeof VSCode, context: VSCode.ExtensionContext) {
  let current: Socket | undefined;
  context.subscriptions.push({ dispose: () => current?.destroy() });
  return (line: string, socket: Socket): boolean => {
    let request: unknown;
    try { request = JSON.parse(line); } catch { return false; }
    if (typeof request !== "object" || request === null || !("op" in request) ||
        request.op !== "source-bind") return false;
    if (current || !vscode.window.state.focused) {
      socket.end(JSON.stringify({ op: "refused" }) + "\n");
      return true;
    }
    current = socket;
    socket.setTimeout(0);
    const id = "source-" + randomUUID();
    const item = vscode.window.createStatusBarItem(id, vscode.StatusBarAlignment.Left, 1000);
    item.name = "Modaliser source experiment";
    item.text = "$(eye)";
    item.accessibilityInformation = { label: "Modaliser source experiment" };
    // Only the owned test protocol accepts these negative controls.
    const mode = "token" in request ? request.token : undefined;
    if (mode !== 1) item.show();
    const key = context.extension.id + "." + (mode === 2 ? "missing-" + randomUUID() : id);
    const change = vscode.window.onDidChangeWindowState(state => {
      if (!state.focused) socket.destroy();
    });
    let buffer = "";
    let validated = false;
    const cleanup = () => {
      if (current === socket) current = undefined;
      item.dispose();
      change.dispose();
    };
    socket.once("close", cleanup);
    socket.on("data", (chunk: string) => {
      buffer += chunk;
      if (Buffer.byteLength(buffer) > 512) { socket.destroy(); return; }
      const newline = buffer.indexOf("\n");
      if (newline < 0) return;
      const frame: unknown = (() => { try { return JSON.parse(buffer.slice(0, newline)); } catch { return null; } })();
      buffer = buffer.slice(newline + 1);
      if (validated || typeof frame !== "object" || frame === null ||
          !("op" in frame) || frame.op !== "validate" || !("key" in frame) ||
          frame.key !== key || !vscode.window.state.focused || buffer.length !== 0) {
        socket.destroy(); return;
      }
      validated = true;
      socket.write(JSON.stringify({ op: "live", key }) + "\n" + (mode === 3 ? "{" : ""));
    });
    socket.write(JSON.stringify({ op: "bound", key }) + "\n");
    return true;
  };
}
