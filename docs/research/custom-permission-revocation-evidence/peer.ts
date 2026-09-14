// Owned-guest image composition. The production protocol is unchanged.
import type * as VSCode from "vscode";
import type { Socket } from "node:net";
import { createPeer, lifetimeFault, transportEvents } from "./carrier";
import { editorActivationAdapter } from "./editorActivation";
import { focusEditor } from "./actions";
import { sourceDepartureControl } from "./sourceBinding";
import type { EditorSelector, PeerEnv } from "./peerEnv";
import type { TokenRegistry } from "./registry";

export function installCarrier(
  vscode: typeof VSCode, context: VSCode.ExtensionContext, env: PeerEnv, registry: TokenRegistry,
): (line: string, socket: Socket) => boolean {
  let sequence = 0;
  let holdCommand = false;
  let releaseCommand: (() => void) | undefined;
  let holdHook = false;
  let releaseHook: (() => void) | undefined;
  let holdActivation = false;
  let releaseActivation: (() => void) | undefined;
  let holdLayout = false;
  let layoutSkip = 0;
  let releaseLayout: (() => void) | undefined;
  const events: { sequence: number; name: string; value?: string | number }[] = [];
  const record = (name: string, value?: string | number): void => {
    if (events.length === 256) events.shift();
    events.push({ sequence: ++sequence, name, ...(value === undefined ? {} : { value }) });
  };
  interface ImageInvocation {
    readonly key: string;
    readonly token: number;
    readonly selector: EditorSelector;
    readonly signal: AbortSignal;
    readonly marker: string;
    payload?: string;
    reading: boolean;
    pending?: Promise<void>;
    accepting: boolean;
    groups?: ReturnType<PeerEnv["tabGroups"]>;
  }
  let image: ImageInvocation | undefined;
  function current(value: ImageInvocation): boolean {
    const s = value.selector;
    const input = s.group.tabs[s.index]?.input;
    return image === value && value.accepting && !value.signal.aborted && vscode.window.state.focused &&
      env.tabGroups().includes(s.group) && vscode.window.tabGroups.activeTabGroup === s.group &&
      s.group.tabs[s.index]?.label === s.name && s.group.tabs[s.index]?.isActive === true &&
      input instanceof vscode.TabInputCustom && input.viewType === "imagePreview.previewEditor";
  }
  async function payload(value: ImageInvocation): Promise<string> {
    if (!current(value)) throw new Error("image invocation changed");
    const groups = [...env.tabGroups()];
    const describe = (): string => JSON.stringify(groups.map(group => ({
      column: group.viewColumn, active: vscode.window.tabGroups.activeTabGroup === group,
      tabs: group.tabs.map(tab => ({ name: tab.label, active: tab.isActive })),
    })));
    const before = describe();
    if (value.groups && (value.groups.length !== groups.length ||
        value.groups.some((group, index) => group !== groups[index]))) {
      throw new Error("public group references changed");
    }
    const layout: unknown = await vscode.commands.executeCommand("vscode.getEditorLayout");
    record("layout-workbench-return", value.key);
    if (holdLayout && layoutSkip > 0) layoutSkip--;
    else if (holdLayout) {
      holdLayout = false;
      record("layout-held", value.key);
      await new Promise<void>(resolve => { releaseLayout = resolve; });
      releaseLayout = undefined;
    }
    record("layout-return", value.key);
    if (!current(value)) throw new Error("image invocation changed during layout read");
    const after = env.tabGroups();
    if (after.length !== groups.length || groups.some((group, index) => after[index] !== group) ||
        before !== describe()) throw new Error("public groups changed during layout read");
    value.groups = groups;
    const s = value.selector;
    const result = JSON.stringify({ marker: value.marker, layout, column: s.group.viewColumn,
      slot: s.index, name: s.name, tabs: s.group.tabs.map(tab => ({ name: tab.label })),
      groupCount: groups.length, groups: JSON.parse(before) as unknown });
    if (Buffer.byteLength(result) > 3000) throw new Error("image payload bound");
    return result;
  }
  const adapter = editorActivationAdapter({
    window: vscode.window,
    commands: { async executeCommand(command) {
      record("command-enter", command);
      const result = await vscode.commands.executeCommand(command);
      record("workbench-return", command);
      if (holdCommand) {
        holdCommand = false;
        record("command-held", command);
        await new Promise<void>(resolve => { releaseCommand = resolve; });
        releaseCommand = undefined;
      }
      record("command-return", command);
      return result;
    } },
  }, env.log);
  const peer = createPeer(async (token, signal, ready, key) => {
    record("activation-enter", token);
    const invocation: PeerEnv = { ...env,
      activateEditor: selector => adapter.activateEditor(selector, signal, async (selected, selectedSignal) => {
        const input = selected.group.tabs[selected.index]?.input;
        if (!(input instanceof vscode.TabInputCustom) || input.viewType !== "imagePreview.previewEditor") return;
        const id = "image-" + key;
        const item = vscode.window.createStatusBarItem(id, vscode.StatusBarAlignment.Left, 999);
        item.name = "Modaliser image experiment";
        item.text = "$(eye)";
        item.accessibilityInformation = { label: item.name };
        const value: ImageInvocation = { key, token, selector: selected, signal: selectedSignal,
          marker: context.extension.id + "." + id, reading: false, accepting: true };
        if (image) throw new Error("concurrent image hook");
        image = value;
        item.show();
        record("image-hook-enter", key);
        try { await ready(selectedSignal); }
        finally {
          value.accepting = false;
          record("image-ready-return", key);
          // Cancellation stops use; the invocation still owns a pending layout read.
          // The response's current check refuses its result after the call returns.
          await value.pending;
          if (holdHook) {
            holdHook = false;
            record("image-hook-held", key);
            await new Promise<void>(resolve => { releaseHook = resolve; });
            releaseHook = undefined;
          }
          if (image === value) image = undefined;
          item.dispose();
          record("image-hook-return", key);
        }
      }),
    };
    try { await focusEditor(invocation, registry, token); }
    finally {
      record("adapter-return", token);
      if (holdActivation) {
        holdActivation = false;
        record("activation-held", token);
        await new Promise<void>(resolve => { releaseActivation = resolve; });
        releaseActivation = undefined;
      }
      record("activation-return", token);
    }
  });
  void peer.listen(env.peer + ".c").catch(error => env.log(String(error)));
  context.subscriptions.push({ dispose: () => { void peer.close(); } });
  return (line, socket) => {
    let request: unknown;
    try { request = JSON.parse(line); } catch { return false; }
    if (typeof request !== "object" || request === null || !("op" in request)) return false;
    if (request.op === "k141-control") {
      const sourceDeparture = sourceDepartureControl("action" in request && typeof request.action === "string" ? request.action : "snapshot");
      if ("action" in request && typeof request.action === "string") {
        if (request.action === "hold-command") holdCommand = true;
        else if (request.action === "release-command") releaseCommand?.();
        else if (request.action === "hold-hook") holdHook = true;
        else if (request.action === "release-hook") releaseHook?.();
        else if (request.action === "hold-activation") holdActivation = true;
        else if (request.action === "release-activation") releaseActivation?.();
        else if (request.action === "hold-layout") { holdLayout = true; layoutSkip = 0; }
        else if (request.action === "hold-layout-second") { holdLayout = true; layoutSkip = 1; }
        else if (request.action === "release-layout") releaseLayout?.();
        else lifetimeFault(request.action);
      }
      socket.end(JSON.stringify({ sequence, events, image: image?.key ?? null, transportEvents, sourceDeparture,
        commandHeld: releaseCommand !== undefined, hookHeld: releaseHook !== undefined,
        activationHeld: releaseActivation !== undefined, layoutHeld: releaseLayout !== undefined }) + "\n");
      return true;
    }
    if (request.op !== "image-prepare" && request.op !== "image-validate") return false;
    const value = image;
    const op = request.op;
    if (!value || !("key" in request) || request.key !== value.key ||
        !("token" in request) || request.token !== value.token || value.reading || !current(value)) {
      socket.end(JSON.stringify({ op: "refused" }) + "\n");
      return true;
    }
    value.reading = true;
    const respond = async (): Promise<void> => {
      try {
        const data = await payload(value);
        if (socket.destroyed || !current(value)) return;
        if (op === "image-prepare") {
          if (value.payload !== undefined) throw new Error("image already prepared");
          value.payload = data;
          record("image-prepared", value.key);
          socket.end(JSON.stringify({ op: "image-prepared", key: value.key, payload: data }) + "\n");
        } else {
          if (value.payload !== data) throw new Error("image layout or strip changed");
          record("image-validated", value.key);
          socket.end(JSON.stringify({ op: "image-valid", key: value.key }) + "\n");
        }
      } catch (error) {
        record("image-refused", String(error));
        socket.end(JSON.stringify({ op: "refused", key: value.key }) + "\n");
      } finally { value.reading = false; }
    };
    value.pending = respond().catch(error => { record("image-response-error", String(error)); socket.destroy(); });
    return true;
  };
}
