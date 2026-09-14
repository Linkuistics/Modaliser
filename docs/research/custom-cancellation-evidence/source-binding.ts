// Owned-guest source-acquisition experiment; no editor action is dispatched.
import { randomUUID } from "node:crypto";
import type { Socket } from "node:net";
import type * as VSCode from "vscode";

// Causal control: delay only the companion's focus-loss close, so a real native
// notification can be measured independently of the competing socket EOF.
let holdDeparture = false;
let pendingDeparture: Socket | undefined;
const departureEvents: { name: string; time: number }[] = [];
export function sourceDepartureControl(action: string) {
  if (action === "hold-source-departure") holdDeparture = true;
  if (action === "release-source-departure") {
    holdDeparture = false;
    pendingDeparture?.destroy();
    pendingDeparture = undefined;
  }
  return { armed: holdDeparture, held: pendingDeparture !== undefined, events: departureEvents };
}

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
      if (!state.focused) {
        if (departureEvents.length === 32) departureEvents.shift();
        departureEvents.push({ name: holdDeparture ? "source-departure-held" : "source-departure-close", time: Date.now() });
        if (holdDeparture) pendingDeparture = socket;
        else socket.destroy();
      }
    });
    let buffer = "";
    let validated = false;
    const cleanup = () => {
      if (current === socket) current = undefined;
      if (pendingDeparture === socket) pendingDeparture = undefined;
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
