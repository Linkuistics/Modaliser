import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as turn } from "node:timers/promises";
import { createCoordinator } from "./coordinator";
import type { Scope, Target } from "./coordinator";

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

const target = (token: number, peer = "origin"): Target => ({ peer, token });

function fixture() {
  const runs: { target: Target; scope: Scope; gate: ReturnType<typeof deferred> }[] = [];
  const coordinator = createCoordinator(async (selection, scope) => {
    const gate = deferred();
    runs.push({ target: selection, scope, gate });
    await gate.promise;
  });
  return { coordinator, runs };
}

test("admission precedes connection: only the newest waiting target starts", async () => {
  const { coordinator, runs } = fixture();
  const a = coordinator.submit(target(1));
  const b = coordinator.submit(target(2, "second-peer"));
  const c = coordinator.submit(target(3, "third-peer"));
  assert.deepEqual(runs.map(run => run.target), [target(1)]);
  assert.equal(await b.returned, "cancelled");
  assert.equal(runs[0]!.scope.signal.aborted, true);
  runs[0]!.gate.resolve();
  assert.equal(await a.returned, "cancelled");
  assert.deepEqual(runs.map(run => run.target), [target(1), target(3, "third-peer")]);
  runs[1]!.gate.resolve();
  assert.equal(await c.returned, "returned");
});

test("cancellation before dispatch prevents the native call", async () => {
  const { coordinator, runs } = fixture();
  const ticket = coordinator.submit(target(1));
  ticket.cancel();
  let calls = 0;
  assert.equal(await runs[0]!.scope.focus(async () => { calls++; }), "refused");
  assert.equal(calls, 0);
  runs[0]!.gate.resolve();
  assert.equal(await ticket.returned, "cancelled");
});

test("a synchronous cancellation callback cannot let an older admission replace a newer one", async () => {
  const { coordinator, runs } = fixture();
  const first = coordinator.submit(target(1));
  let newest: ReturnType<typeof coordinator.submit> | undefined;
  runs[0]!.scope.signal.addEventListener("abort", () => {
    newest = coordinator.submit(target(3));
  }, { once: true });
  const second = coordinator.submit(target(2));
  runs[0]!.gate.resolve();
  await first.returned;
  assert.deepEqual(runs.map(run => run.target.token), [1, 3]);
  assert.equal(await second.returned, "cancelled");
  runs[1]!.gate.resolve();
  assert.ok(newest);
  await newest.returned;
});

test("dispatch invokes the effect inline and permits at most one call", async () => {
  const { coordinator, runs } = fixture();
  const ticket = coordinator.submit(target(1));
  const events = ["before"];
  const native = deferred();
  const call = runs[0]!.scope.focus(() => { events.push("native"); return native.promise; });
  events.push("after");
  assert.deepEqual(events, ["before", "native", "after"]);
  assert.equal(await runs[0]!.scope.focus(async () => { events.push("duplicate"); }), "refused");
  native.resolve();
  assert.equal(await call, "returned");
  assert.equal(await runs[0]!.scope.focus(async () => { events.push("retry"); }), "refused");
  assert.deepEqual(events, ["before", "native", "after"]);
  runs[0]!.gate.resolve();
  await ticket.returned;
});

test("cancellation after dispatch retains a native call even when its runner returns", async () => {
  const { coordinator, runs } = fixture();
  const first = coordinator.submit(target(1));
  const native = deferred();
  const call = runs[0]!.scope.focus(() => native.promise);
  const latest = coordinator.submit(target(2));
  runs[0]!.gate.resolve();
  let returned = false;
  const observer = first.returned.then(() => { returned = true; });
  await turn();
  assert.equal(returned, false);
  assert.equal(runs.length, 1);
  native.resolve();
  await call;
  assert.equal(await first.returned, "cancelled");
  await observer;
  assert.equal(runs.length, 2);
  runs[1]!.gate.resolve();
  await latest.returned;
});

test("lost transport observation cancels but cannot settle the lifecycle promise", async () => {
  const { coordinator, runs } = fixture();
  const first = coordinator.submit(target(1));
  first.cancel(); // The carrier observed EOF; the live peer call has not returned.
  const latest = coordinator.submit(target(2));
  let returned = false;
  const observer = first.returned.then(() => { returned = true; });
  await turn();
  assert.equal(returned, false);
  assert.equal(runs.length, 1);
  runs[0]!.gate.resolve(); // Separate, authoritative worker-return evidence.
  await first.returned;
  await observer;
  runs[1]!.gate.resolve();
  await latest.returned;
});

test("a waiting request remembers focus loss even after availability returns", async () => {
  const { coordinator, runs } = fixture();
  const first = coordinator.submit(target(1));
  const waiting = coordinator.submit(target(2));
  waiting.cancel(); // A focus subscription attached at admission reports loss.
  assert.equal(await waiting.returned, "cancelled");
  runs[0]!.gate.resolve();
  await first.returned;
  assert.equal(runs.length, 1); // Regaining focus did not revive waiting work.
  const fresh = coordinator.submit(target(2));
  assert.equal(runs.length, 2);
  runs[1]!.gate.resolve();
  await fresh.returned;
});

test("same peer and token still have different invocation lifetimes", async () => {
  const { coordinator, runs } = fixture();
  const first = coordinator.submit(target(1));
  const stale = runs[0]!.scope;
  const latest = coordinator.submit(target(1));
  runs[0]!.gate.resolve();
  await first.returned;
  let wrongCalls = 0;
  assert.equal(await stale.focus(async () => { wrongCalls++; }), "refused");
  assert.equal(stale.current(), false);
  assert.equal(runs[1]!.scope.current(), true);
  assert.equal(wrongCalls, 0);
  runs[1]!.gate.resolve();
  await latest.returned;
});

test("completion closes an uncancelled scope before stale callbacks run", async () => {
  const { coordinator, runs } = fixture();
  const first = coordinator.submit(target(1));
  const stale = runs[0]!.scope;
  runs[0]!.gate.resolve();
  assert.equal(await first.returned, "returned");
  const latest = coordinator.submit(target(2));
  let wrongCalls = 0;
  assert.equal(await stale.focus(async () => { wrongCalls++; }), "refused");
  assert.equal(stale.current(), false);
  assert.equal(wrongCalls, 0);
  runs[1]!.gate.resolve();
  await latest.returned;
});

test("runner failure releases ownership only after its started native call returns", async () => {
  const native = deferred();
  let nativeCall: Promise<unknown> | undefined;
  let runs = 0;
  const coordinator = createCoordinator(async (_selection, scope) => {
    runs++;
    if (runs === 1) {
      nativeCall = scope.focus(() => native.promise);
      throw new Error("carrier failed after dispatch");
    }
  });
  const first = coordinator.submit(target(1));
  const latest = coordinator.submit(target(2));
  await turn();
  assert.equal(runs, 1);
  native.resolve();
  await nativeCall;
  await Promise.all([first.returned, latest.returned]);
  assert.equal(runs, 2);
});

test("native rejection and synchronous throw are actual returns, never retry grants", async () => {
  for (const synchronous of [false, true]) {
    let calls = 0;
    const coordinator = createCoordinator(async (_selection, scope) => {
      assert.equal(await scope.focus(() => {
        calls++;
        if (synchronous) throw new Error("native failed");
        return Promise.reject(new Error("native failed"));
      }), "error");
      assert.equal(await scope.focus(async () => { calls++; }), "refused");
    });
    assert.equal(await coordinator.submit(target(1)).returned, "error");
    assert.equal(calls, 1);
  }
});

test("abandoned focus rejection is reported without an unhandled promise", async () => {
  const native = deferred();
  const coordinator = createCoordinator(async (_selection, scope) => {
    // Deliberately exercise a runner that fails before attaching an await.
    void scope.focus(() => native.promise);
    throw new Error("runner stopped");
  });
  const first = coordinator.submit(target(1));
  await turn();
  native.reject(new Error("native rejected after runner failure"));
  assert.equal(await first.returned, "error");
  await turn(); // An unhandled rejection must be observed inside this test.
});

test("cancellation still reaches an active invocation after its dispatch scope closes", async () => {
  for (const newerSelection of [false, true]) {
    const native = deferred();
    let activeScope: Scope | undefined;
    let runs = 0;
    const coordinator = createCoordinator(async (_selection, scope) => {
      runs++;
      if (runs === 1) {
        activeScope = scope;
        void scope.focus(() => native.promise);
      }
    });
    const first = coordinator.submit(target(1));
    await turn(); // Runner returned; native call is still pending.
    assert.ok(activeScope);
    assert.equal(activeScope.current(), false);
    let latest: ReturnType<typeof coordinator.submit> | undefined;
    if (newerSelection) latest = coordinator.submit(target(2));
    else first.cancel();
    assert.equal(activeScope.signal.aborted, true);
    assert.equal(runs, 1);
    native.resolve();
    assert.equal(await first.returned, "cancelled");
    if (latest) await latest.returned;
  }
});

test("disposal drops waiting work and retains dispatched work until actual return", async () => {
  const { coordinator, runs } = fixture();
  const first = coordinator.submit(target(1));
  const native = deferred();
  const call = runs[0]!.scope.focus(() => native.promise);
  const waiting = coordinator.submit(target(2));
  coordinator.dispose();
  assert.equal(await waiting.returned, "disposed");
  assert.equal(await coordinator.submit(target(3)).returned, "disposed");
  assert.equal(runs[0]!.scope.current(), false);
  runs[0]!.gate.resolve();
  let returned = false;
  const observer = first.returned.then(() => { returned = true; });
  await turn();
  assert.equal(returned, false);
  assert.equal(runs.length, 1);
  native.resolve();
  await call;
  assert.equal(await first.returned, "disposed");
  await observer;
  assert.equal(runs.length, 1);
});

test("a burst creates no waiting workers and all displaced tickets complete", async () => {
  const { coordinator, runs } = fixture();
  const first = coordinator.submit(target(0));
  const tickets = Array.from({ length: 2000 }, (_, i) => coordinator.submit(target(i + 1)));
  assert.equal(runs.length, 1);
  const discarded = await Promise.all(tickets.slice(0, -1).map(ticket => ticket.returned));
  assert.ok(discarded.every(outcome => outcome === "cancelled"));
  runs[0]!.gate.resolve();
  await first.returned;
  assert.deepEqual(runs.map(run => run.target.token), [0, 2000]);
  runs[1]!.gate.resolve();
  await tickets.at(-1)!.returned;
});

test("admission retains the originating peer and token value", async () => {
  const { coordinator, runs } = fixture();
  const first = coordinator.submit(target(0));
  const mutable = { peer: "saved-peer", token: 12 };
  const waiting = coordinator.submit(mutable);
  mutable.peer = "different-peer";
  mutable.token = 99;
  runs[0]!.gate.resolve();
  await first.returned;
  assert.deepEqual(runs[1]!.target, { peer: "saved-peer", token: 12 });
  runs[1]!.gate.resolve();
  await waiting.returned;
});
