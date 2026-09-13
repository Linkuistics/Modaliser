// Headless Node harness around the retained carrier and actual activation adapter.
// Only Code's native services and image eligibility are supplied by fixtures.
import { createServer } from "node:net";
import { createInterface } from "node:readline";
import { createPeer, Wire, trace, type Frame } from "./carrier";
import { editorActivationAdapter } from "./src/editorActivation";
import { focusEditor } from "./src/actions";
import { TokenRegistry } from "./src/registry";
import type { EditorSelector } from "./src/peerEnv";
import { FakeEnv, textTab } from "./test/fakes";
import { FakeNavigation } from "./test/navigationFake";

async function main(): Promise<void> {
  const path = process.argv[2];
  if (!path) throw new Error("missing owned socket path");
  let signal: AbortSignal | undefined;
  let handoff: ((selector: EditorSelector, signal: AbortSignal) => Promise<void>) | undefined;
  const env = new class extends FakeEnv {
    override readonly activateEditor = (selector: EditorSelector) => adapter.activateEditor(selector, signal, handoff);
  }();
  env.peer = path;
  const group = env.group(1);
  for (let i = 0; i < 3; i++) group.add(textTab("tab" + i, "/p/" + i));
  group.tabs[0]!.isActive = true;
  const navigation = new FakeNavigation(env);
  const adapter = editorActivationAdapter(navigation, message => env.log(message));
  const registry = new TokenRegistry();
  const tokens = group.tabs.map((tab, index) => registry.tokenFor(tab, "editor", { group, index, name: tab.label }));
  const activations: number[] = [];
  const hooks: string[] = [];
  let commandReturns = 0;
  let held: (() => void) | undefined;
  let hold = false;
  let drops = 0;
  let dropOp = "";
  let fault = "";
  let opening: Wire | undefined;
  const send = Wire.prototype.send;
  Wire.prototype.send = function (frame: Frame): void {
    if (frame.op === "opened") opening = this;
    if (frame.op === dropOp && drops > 0) { drops--; this.close(); return; }
    if (frame.op === "returned" && fault) {
      const kind = fault; fault = "";
      if (kind === "partial") { this.socket.write('{"op":'); return; }
      if (kind === "oversized") { this.socket.write("x".repeat(4097) + "\n"); return; }
      if (kind === "wrong-key") { send.call(this, { ...frame, key: "different-key" }); return; }
    }
    send.call(this, frame);
  };
  navigation.effect = async command => {
    navigation.apply(command);
    if (hold) await new Promise<void>(resolve => { held = resolve; });
    commandReturns++;
  };
  const peer = createPeer(async (token, cancellation, ready) => {
    activations.push(token);
    signal = cancellation;
    handoff = token === tokens[0] ? undefined : async (_selector, cancellation) => {
      hooks.push("enter");
      await ready(cancellation);
      hooks.push("return");
    };
    await focusEditor(env, registry, token);
  });
  await peer.listen(path);
  const admin = createServer(socket => {
    const lines = createInterface({ input: socket });
    lines.on("line", line => {
      const [command, argument, count] = line.split(" ");
      switch (command) {
        case "hold": hold = true; break;
        case "release": hold = false; held?.(); held = undefined; break;
        case "disconnect": opening?.close(); break;
        case "focus-loss": navigation.focus(false); navigation.focus(true); break;
        case "drop": dropOp = argument ?? ""; drops = Number(count ?? "1"); break;
        case "fault": fault = argument ?? ""; break;
        case "rename": group.tabs[1]!.label = "changed"; break;
        case "state": break;
        default: socket.destroy(); return;
      }
      socket.end(JSON.stringify({ tokens, activations, hooks, commandReturns, commands: navigation.calls,
        selected: group.tabs.findIndex(tab => tab.isActive), trace, listeners: navigation.focusListeners.size }) + "\n");
    });
  });
  await new Promise<void>((resolve, reject) => { admin.once("error", reject); admin.listen(path + ".admin", resolve); });
  process.stdout.write("ready\n");
}
void main().catch(error => { process.stderr.write(String(error)); process.exitCode = 1; });
