import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setImmediate as turn } from "node:timers/promises";
import { test, type TestContext } from "node:test";
import { createPeer, createHost, connect, type Wire } from "./carrier";
import { editorActivationAdapter } from "./src/editorActivation";
import { focusEditor } from "./src/actions";
import { TokenRegistry } from "./src/registry";
import type { EditorSelector } from "./src/peerEnv";
import { FakeEnv, textTab } from "./test/fakes";
import { FakeNavigation } from "./test/navigationFake";

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

async function setup(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "mc-"));
  const path = join(dir, "peer.sock");
  let activationSignal: AbortSignal | undefined;
  let activationReady: ((selector: EditorSelector, signal: AbortSignal) => Promise<void>) | undefined;
  const env = new class extends FakeEnv {
    override readonly activateEditor = (selector: EditorSelector) =>
      adapter.activateEditor(selector, activationSignal, activationReady);
  }();
  env.peer = path;
  const group = env.group(1);
  for (let i = 0; i < 4; i++) group.add(textTab("tab" + i, "/p/" + i));
  group.tabs[0]!.isActive = true;
  const navigation = new FakeNavigation(env);
  const adapter = editorActivationAdapter(navigation, message => env.log(message));
  const registry = new TokenRegistry();
  const tokens = group.tabs.map((tab, index) => registry.tokenFor(tab, "editor", {
    group, index, name: tab.label,
  }));
  const entered = deferred();
  const hookEntered = deferred();
  const returned = deferred();
  const peer = createPeer(async (token, signal, ready) => {
    entered.resolve();
    activationSignal = signal;
      // Token 1 is a non-image in this fixture. Native eligibility is an injected
      // seam here, never evidence of a real image provider or native target.
    activationReady = token === tokens[0] ? undefined : async (_selector, cancellation) => {
        hookEntered.resolve();
        await ready(cancellation);
      };
    try { await focusEditor(env, registry, token); }
    finally { returned.resolve(); }
  });
  await peer.listen(path);
  const wires: Wire[] = [];
  const dial = async () => {
    const wire = await connect(path);
    wires.push(wire);
    return wire;
  };
  t.after(async () => {
    wires.forEach(wire => wire.close());
    await peer.close();
    await rm(dir, { recursive: true, force: true });
  });
  const open = async (token = tokens[1]!) => {
    const wire = await dial();
    wire.send({ op: "open", token });
    const opened = await wire.next();
    assert.equal(opened.op, "opened");
    assert.ok(opened.key);
    return { wire, key: opened.key };
  };
  return { path, peer, dial, open, env, group, navigation, tokens, entered, hookEntered, returned };
}

test("drain waits for actual navigation return after disconnect", async t => {
  const f = await setup(t);
  const pending = deferred();
  t.after(pending.resolve);
  f.navigation.effect = async command => { f.navigation.apply(command); await pending.promise; };
  const { wire, key } = await f.open(f.tokens[2]);
  wire.send({ op: "start", key });
  await f.entered.promise;
  assert.equal(f.navigation.calls.length, 1);
  wire.close();
  const drain = await f.dial();
  drain.send({ op: "drain", key });
  // A ping uses the same socket and proves the drain was processed; an arbitrary
  // sleep or two microtasks does not establish that observation point.
  drain.send({ op: "ping" });
  assert.equal((await drain.next()).op, "pong", "no returned frame while navigation is pending");
  pending.resolve();
  assert.equal((await drain.next()).op, "returned");
  assert.equal(f.navigation.calls.length, 1);
  await f.returned.promise;
});

test("opening and releasing without start issues no command", async t => {
  const f = await setup(t);
  const { key } = await f.open();
  const drain = await f.dial();
  drain.send({ op: "drain", key });
  assert.equal((await drain.next()).op, "returned");
  drain.send({ op: "release", key });
  assert.equal((await drain.next()).op, "released");
  assert.equal(f.navigation.calls.length, 0);
});

test("a returned result lost on the socket remains available to a replacement reader", async t => {
  const f = await setup(t);
  const { wire, key } = await f.open(f.tokens[0]);
  wire.send({ op: "start", key });
  await f.returned.promise;
  wire.close(); // Never read the returned frame.
  const first = await f.dial();
  first.send({ op: "drain", key });
  first.send({ op: "ping" });
  assert.equal((await first.next()).op, "returned");
  assert.equal((await first.next()).op, "pong");
  first.close(); // Lose this reader too, without releasing the current record.
  await first.closed;
  await turn();
  const second = await f.dial();
  second.send({ op: "drain", key });
  assert.equal((await second.next()).op, "returned");
  assert.equal(f.navigation.calls.length, 1);
});

test("drain revokes a delayed start on the old connection", async t => {
  const f = await setup(t);
  const { wire, key } = await f.open();
  const drain = await f.dial();
  drain.send({ op: "drain", key });
  assert.equal((await drain.next()).op, "returned");
  wire.send({ op: "start", key });
  drain.send({ op: "start", key });
  assert.equal((await drain.next()).op, "refused");
  assert.equal(f.navigation.calls.length, 0);
});

test("disconnect releases only the peer hook while host native return remains pending", async t => {
  const f = await setup(t);
  const native = deferred();
  const called = deferred();
  t.after(native.resolve);
  const wires: Wire[] = [];
  const host = createHost(async () => { called.resolve(); await native.promise; }, async path => {
    const wire = await connect(path); wires.push(wire); return wire;
  });
  t.after(() => { host.dispose(); wires.forEach(wire => wire.close()); });
  const action = host.submit({ peer: f.path, token: f.tokens[1]! });
  await called.promise;
  wires[0]!.close();
  await f.returned.promise; // This is the actual activation adapter's return.
  let hostReturned = false;
  void action.returned.then(() => { hostReturned = true; });
  await turn();
  assert.equal(hostReturned, false, "peer hook return is not native return");
  native.resolve();
  assert.equal(await action.returned, "cancelled");
});

test("latest non-image selection waits for the earlier native call and peer retirement", async t => {
  const f = await setup(t);
  const native = deferred();
  const called = deferred();
  t.after(native.resolve);
  let calls = 0;
  let initial: Wire | undefined;
  const host = createHost(async () => { calls++; called.resolve(); await native.promise; }, async path => {
    const wire = await connect(path);
    initial ??= wire;
    return wire;
  });
  t.after(() => host.dispose());
  const first = host.submit({ peer: f.path, token: f.tokens[1]! });
  await called.promise;
  const discarded = host.submit({ peer: f.path, token: f.tokens[2]! });
  const last = host.submit({ peer: f.path, token: f.tokens[0]! });
  assert.equal(await discarded.returned, "cancelled");
  assert.equal(initial?.dead, true, "supersession closes the original invocation connection");
  await f.returned.promise;
  assert.equal(f.navigation.calls.length, 1);
  native.resolve();
  assert.equal(await first.returned, "cancelled");
  assert.equal(await last.returned, "returned");
  assert.equal(calls, 1);
  assert.equal(f.group.tabs[0]!.isActive, true);
});

test("observed peer focus loss cancels the hook and never retries native focus", async t => {
  const f = await setup(t);
  const native = deferred();
  const called = deferred();
  t.after(native.resolve);
  let calls = 0;
  const host = createHost(async () => { calls++; called.resolve(); await native.promise; });
  t.after(() => host.dispose());
  const action = host.submit({ peer: f.path, token: f.tokens[1]! });
  await called.promise;
  f.navigation.focus(false);
  f.navigation.focus(true);
  await f.returned.promise;
  await turn();
  native.resolve();
  assert.equal(await action.returned, "cancelled");
  assert.equal(calls, 1);
  assert.equal(f.navigation.focusListeners.size, 0);
});

test("native failure returns without a retry and permits the next ordinary editor", async t => {
  const f = await setup(t);
  let calls = 0;
  const host = createHost(async () => { calls++; throw new Error("native failed"); });
  t.after(() => host.dispose());
  const first = host.submit({ peer: f.path, token: f.tokens[1]! });
  assert.equal(await first.returned, "error");
  const last = host.submit({ peer: f.path, token: f.tokens[0]! });
  assert.equal(await last.returned, "returned");
  assert.equal(calls, 1);
});

test("disposal retains the pending navigation and refuses later openings", async t => {
  const f = await setup(t);
  const pending = deferred();
  t.after(pending.resolve);
  f.navigation.effect = async () => { await pending.promise; };
  const { wire, key } = await f.open();
  wire.send({ op: "start", key });
  await f.entered.promise;
  let disposed = false;
  const disposal = f.peer.dispose().then(() => { disposed = true; });
  wire.send({ op: "ping" });
  assert.equal((await wire.next()).op, "pong");
  assert.equal(disposed, false);
  pending.resolve();
  await disposal;
  assert.equal((await wire.next()).op, "returned");
  wire.send({ op: "release", key });
  assert.equal((await wire.next()).op, "released");
  wire.send({ op: "open", token: f.tokens[0]! });
  assert.equal((await wire.next()).op, "refused");
});

test("saved selector changes while navigation is pending prevent the native hook", async t => {
  const f = await setup(t);
  const pending = deferred();
  t.after(pending.resolve);
  f.navigation.effect = async command => { f.navigation.apply(command); await pending.promise; };
  const { wire, key } = await f.open();
  wire.send({ op: "start", key });
  await f.entered.promise;
  f.group.tabs[1]!.label = "changed";
  pending.resolve();
  assert.equal((await wire.next()).op, "returned");
  assert.equal(f.navigation.calls.length, 1);
});

test("stale invocation frames cannot start or release its successor", async t => {
  const f = await setup(t);
  const first = await f.open(f.tokens[0]);
  first.wire.send({ op: "start", key: first.key });
  assert.equal((await first.wire.next()).op, "returned");
  first.wire.send({ op: "release", key: first.key });
  assert.equal((await first.wire.next()).op, "released");
  first.wire.send({ op: "open", token: f.tokens[1]! });
  const second = await first.wire.next();
  assert.equal(second.op, "opened");
  assert.notEqual(second.key, first.key);
  for (const op of ["start", "native-return", "release", "drain"] as const) {
    first.wire.send({ op, key: first.key });
    assert.equal((await first.wire.next()).op, "absent");
  }
  first.wire.send({ op: "start", key: second.key! });
  assert.equal((await first.wire.next()).op, "ready");
  assert.equal(f.navigation.calls.length, 2);
});

test("lost opening reply cannot start navigation", async t => {
  const f = await setup(t);
  const lost = deferred();
  let first = true;
  const host = createHost(async () => { assert.fail("no native call"); }, async path => {
    const wire = await connect(path);
    if (first) {
      first = false;
      const next = wire.next.bind(wire);
      wire.next = async () => {
        assert.equal((await next()).op, "opened");
        wire.close();
        await wire.closed;
        lost.resolve();
        throw new Error("opening reply lost before the runner consumed it");
      };
    }
    return wire;
  });
  t.after(() => host.dispose());
  const action = host.submit({ peer: f.path, token: f.tokens[1]! });
  await lost.promise;
  assert.equal(await action.returned, "cancelled");
  assert.equal(f.navigation.calls.length, 0);
});

test("failed repair stays parked until an explicit selection retries the same retirement", async t => {
  const f = await setup(t);
  const native = deferred();
  const called = deferred();
  const lost = deferred();
  t.after(native.resolve);
  let connections = 0;
  const host = createHost(async () => { called.resolve(); await native.promise; }, async path => {
    connections++;
    const wire = await connect(path);
    if (connections === 2) {
      const next = wire.next.bind(wire);
      wire.next = async () => {
        const response = await next();
        assert.equal(response.op, "returned");
        wire.close();
        await wire.closed;
        lost.resolve();
        throw new Error("drain reply lost before the runner consumed it");
      };
    }
    return wire;
  });
  t.after(() => host.dispose());
  const first = host.submit({ peer: f.path, token: f.tokens[1]! });
  await called.promise;
  first.cancel();
  native.resolve();
  await lost.promise;
  await turn();
  let returned = false;
  void first.returned.then(() => { returned = true; });
  await turn();
  assert.equal(returned, false);
  assert.equal(connections, 2, "no background retry");
  const last = host.submit({ peer: f.path, token: f.tokens[0]! });
  assert.equal(await first.returned, "cancelled");
  assert.equal(await last.returned, "returned");
  assert.equal(connections, 4, "one resumed drain, then one waiting selection");
});

test("lost release acknowledgement cannot replay completed work", async t => {
  const f = await setup(t);
  let first = true;
  const host = createHost(async () => { assert.fail("ordinary editor needs no native call"); }, async path => {
    const wire = await connect(path);
    if (first) {
      first = false;
      const next = wire.next.bind(wire);
      wire.next = async () => {
        const frame = await next();
        if (frame.op === "released") {
          wire.close();
          throw new Error("release acknowledgement lost");
        }
        return frame;
      };
    }
    return wire;
  });
  t.after(() => host.dispose());
  assert.equal(await host.submit({ peer: f.path, token: f.tokens[0]! }).returned, "cancelled");
  assert.equal(await host.submit({ peer: f.path, token: f.tokens[0]! }).returned, "returned");
  assert.equal(f.navigation.calls.length, 2);
});

test("cancellation while connection is delayed starts only the latest waiting editor", async t => {
  const f = await setup(t);
  const connection = deferred();
  t.after(connection.resolve);
  let connections = 0;
  const host = createHost(async () => { assert.fail("cancelled connection cannot focus"); }, async path => {
    connections++;
    if (connections === 1) await connection.promise;
    return connect(path);
  });
  t.after(() => host.dispose());
  const first = host.submit({ peer: f.path, token: f.tokens[1]! });
  const displaced = host.submit({ peer: f.path, token: f.tokens[2]! });
  const last = host.submit({ peer: f.path, token: f.tokens[0]! });
  assert.equal(await displaced.returned, "cancelled");
  assert.equal(connections, 1);
  assert.equal(f.navigation.calls.length, 0);
  connection.resolve();
  assert.equal(await first.returned, "cancelled");
  assert.equal(await last.returned, "returned");
  assert.equal(connections, 2);
  assert.equal(f.navigation.calls.length, 1);
});

test("focus loss during a pending command prevents the native hook after focus returns", async t => {
  const f = await setup(t);
  const pending = deferred();
  t.after(pending.resolve);
  f.navigation.effect = async command => { f.navigation.apply(command); await pending.promise; };
  let calls = 0;
  const host = createHost(async () => { calls++; });
  t.after(() => host.dispose());
  const action = host.submit({ peer: f.path, token: f.tokens[1]! });
  await f.entered.promise;
  f.navigation.focus(false);
  f.navigation.focus(true);
  pending.resolve();
  await action.returned;
  assert.equal(calls, 0);
  assert.equal(f.navigation.focusListeners.size, 0);
});

test("a rejected navigation command returns without entering the native hook", async t => {
  const f = await setup(t);
  f.navigation.effect = async () => { throw new Error("navigation failed"); };
  let calls = 0;
  const host = createHost(async () => { calls++; });
  t.after(() => host.dispose());
  await host.submit({ peer: f.path, token: f.tokens[1]! }).returned;
  assert.equal(calls, 0);
  assert.match(f.env.logs.join("\n"), /native command rejected/);
});

test("invalid and oversized frames close the channel without retiring pending navigation", async t => {
  const f = await setup(t);
  const pending = deferred();
  t.after(pending.resolve);
  f.navigation.effect = async () => { await pending.promise; };
  const { wire, key } = await f.open();
  wire.send({ op: "start", key });
  await f.entered.promise;
  wire.socket.write("x".repeat(4097));
  await wire.closed;
  const drain = await f.dial();
  drain.send({ op: "drain", key });
  drain.send({ op: "ping" });
  assert.equal((await drain.next()).op, "pong");
  pending.resolve();
  assert.equal((await drain.next()).op, "returned");
  drain.socket.write('{"op":"made-up"}\n');
  await drain.closed;
});

test("host disposal drops waiting work and retains a dispatched native call", async t => {
  const f = await setup(t);
  const pending = deferred();
  const called = deferred();
  t.after(pending.resolve);
  let calls = 0;
  const host = createHost(async () => { calls++; called.resolve(); await pending.promise; });
  t.after(() => host.dispose());
  const first = host.submit({ peer: f.path, token: f.tokens[1]! });
  await called.promise;
  const waiting = host.submit({ peer: f.path, token: f.tokens[0]! });
  host.dispose();
  assert.equal(await waiting.returned, "disposed");
  assert.equal(await host.submit({ peer: f.path, token: f.tokens[0]! }).returned, "disposed");
  let returned = false;
  void first.returned.then(() => { returned = true; });
  await f.returned.promise;
  await turn();
  assert.equal(returned, false);
  pending.resolve();
  assert.equal(await first.returned, "disposed");
  assert.equal(calls, 1);
});
