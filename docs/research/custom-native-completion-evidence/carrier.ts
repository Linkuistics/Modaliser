// Node-only live transport experiment. Native commands and AX remain injected.
import { randomUUID } from "node:crypto";
import { createConnection, createServer, type Socket } from "node:net";
import { createCoordinator, type Target } from "./coordinator";

const operations = ["open", "opened", "start", "ready", "native-return", "cancelled",
  "drain", "returned", "absent", "release", "released", "refused", "ping", "pong"] as const;
export interface Frame { readonly op: typeof operations[number]; readonly key?: string; readonly token?: number; }

function decode(line: string): Frame {
  const value: unknown = JSON.parse(line);
  if (typeof value !== "object" || value === null || !("op" in value) ||
      !operations.some(op => op === value.op) ||
      Object.keys(value).some(key => !["op", "key", "token"].includes(key)) ||
      ("key" in value && (typeof value.key !== "string" || value.key.length > 64)) ||
      ("token" in value && (typeof value.token !== "number" || !Number.isSafeInteger(value.token) || value.token < 1))) {
    throw new Error("invalid frame");
  }
  return value as Frame;
}

export class Wire {
  private buffer = "";
  private frames: Frame[] = [];
  private waiter: { resolve: (frame: Frame) => void; reject: (error: Error) => void } | undefined;
  dead = false;
  onFrame: ((frame: Frame) => void) | undefined;
  onClose: (() => void) | undefined;
  onCancel: (() => void) | undefined;
  readonly closed: Promise<void>;
  constructor(readonly socket: Socket) {
    this.closed = new Promise(resolve => socket.once("close", resolve));
    socket.setEncoding("utf8");
    socket.on("data", (data: string) => {
      if (this.dead) return;
      this.buffer += data;
      if (Buffer.byteLength(this.buffer) > 4096) { this.close(); return; }
      let newline: number;
      try {
        while (!this.dead && (newline = this.buffer.indexOf("\n")) >= 0) {
          const frame = decode(this.buffer.slice(0, newline));
          this.buffer = this.buffer.slice(newline + 1);
          if (frame.op === "cancelled" && this.onCancel) this.onCancel();
          else if (this.onFrame) this.onFrame(frame);
          else if (this.waiter) {
            const waiter = this.waiter;
            this.waiter = undefined;
            waiter.resolve(frame);
          } else {
            this.frames.push(frame);
            if (this.frames.length > 8) this.close();
          }
        }
      } catch { this.close(); }
    });
    socket.on("error", () => this.close());
    socket.on("end", () => this.close());
    socket.on("close", () => this.close());
  }
  send(frame: Frame): void {
    if (this.dead) return;
    // Small fixed messages; refuse a stalled writer instead of growing a queue.
    if (this.socket.writableLength > 4096) { this.close(); return; }
    this.socket.write(JSON.stringify(frame) + "\n");
  }
  next(): Promise<Frame> {
    if (this.dead) return Promise.reject(new Error("connection closed"));
    const frame = this.frames.shift();
    if (frame) return Promise.resolve(frame);
    if (this.waiter) return Promise.reject(new Error("only one reader"));
    return new Promise((resolve, reject) => { this.waiter = { resolve, reject }; });
  }
  close(): void {
    if (this.dead) return;
    this.dead = true;
    this.socket.destroy();
    this.frames = [];
    this.buffer = "";
    this.waiter?.reject(new Error("connection closed"));
    this.waiter = undefined;
    this.onClose?.();
  }
}

export function connect(path: string): Promise<Wire> {
  return new Promise((resolve, reject) => {
    const socket = createConnection(path);
    socket.once("error", reject);
    socket.once("connect", () => {
      socket.removeListener("error", reject);
      resolve(new Wire(socket));
    });
  });
}

type Activate = (token: number, signal: AbortSignal,
  ready: (signal: AbortSignal) => Promise<void>) => Promise<void>;
interface Invocation {
  readonly key: string;
  readonly token: number;
  readonly owner: Wire;
  readonly cancellation: AbortController;
  observer: Wire | undefined;
  task: Promise<void> | undefined;
  resume: (() => void) | undefined;
  sealed: boolean;
  returned: boolean;
}

export function createPeer(activate: Activate) {
  let current: Invocation | undefined;
  let disposed = false;
  const wires = new Set<Wire>();
  function publish(invocation: Invocation): void {
    if (invocation.returned) (invocation.observer ?? invocation.owner)
      .send({ op: "returned", key: invocation.key });
  }
  function seal(invocation: Invocation): void {
    invocation.sealed = true;
    invocation.cancellation.abort();
    invocation.resume?.();
  }
  function ready(invocation: Invocation, signal: AbortSignal): Promise<void> {
    if (invocation.sealed || signal.aborted) return Promise.resolve();
    return new Promise(resolve => {
      const done = () => {
        signal.removeEventListener("abort", cancelled);
        invocation.resume = undefined;
        resolve();
      };
      const cancelled = () => {
        invocation.owner.send({ op: "cancelled", key: invocation.key });
        seal(invocation);
      };
      invocation.resume = done;
      signal.addEventListener("abort", cancelled, { once: true });
      invocation.owner.send({ op: "ready", key: invocation.key });
      if (signal.aborted) cancelled();
    });
  }
  const server = createServer(socket => {
    if (wires.size >= 2) { socket.destroy(); return; }
    const wire = new Wire(socket);
    wires.add(wire);
    wire.onClose = () => {
      wires.delete(wire);
      const invocation = current;
      if (invocation?.owner === wire) {
        const unopened = !invocation.task && !invocation.sealed;
        seal(invocation);
        if (unopened) current = undefined;
      }
      if (invocation?.observer === wire) invocation.observer = undefined;
    };
    wire.onFrame = frame => {
      if (frame.op === "ping") { wire.send({ op: "pong" }); return; }
      if (frame.op === "open") {
        if (disposed || current || frame.token === undefined) {
          wire.send({ op: "refused" }); return;
        }
        current = { key: randomUUID(), token: frame.token, owner: wire,
          cancellation: new AbortController(), observer: undefined, task: undefined,
          resume: undefined, sealed: false, returned: false };
        wire.send({ op: "opened", key: current.key });
        return;
      }
      const invocation = current;
      if (!invocation || frame.key !== invocation.key) {
        wire.send({ op: "absent", key: frame.key }); return;
      }
      if (frame.op === "start" && wire === invocation.owner &&
          !invocation.task && !invocation.sealed && !disposed) {
        invocation.task = Promise.resolve().then(() => activate(invocation.token,
          invocation.cancellation.signal, signal => ready(invocation, signal))).catch(() => {}).then(() => {
          invocation.returned = true;
          publish(invocation);
        });
      } else if (frame.op === "native-return" && wire === invocation.owner && !invocation.sealed) {
        invocation.resume?.();
      } else if (frame.op === "drain") {
        // Revocation is synchronous and precedes any observation of completion.
        seal(invocation);
        if (invocation.owner !== wire) invocation.owner.close();
        if (invocation.observer !== wire) invocation.observer?.close();
        invocation.observer = wire;
        if (!invocation.task) invocation.returned = true;
        publish(invocation);
      } else if (frame.op === "release" && invocation.returned) {
        current = undefined;
        if (invocation.owner !== wire) invocation.owner.close();
        if (invocation.observer !== wire) invocation.observer?.close();
        wire.send({ op: "released", key: invocation.key });
      } else wire.send({ op: "refused", key: invocation.key });
    };
  });
  return {
    listen: (path: string) => new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(path, resolve);
    }),
    dispose(): Promise<void> {
      disposed = true;
      if (!current) return Promise.resolve();
      seal(current);
      return current.task ?? Promise.resolve();
    },
    // Harness teardown closes sockets but does not call a pending task returned.
    close: () => new Promise<void>(resolve => {
      disposed = true;
      if (current) seal(current);
      for (const wire of wires) wire.close();
      server.close(() => resolve());
    }),
  };
}

// One automatic drain attempt; a failed attempt parks the existing active
// invocation. A later explicit selection may retry that drain, without starting
// its waiting selection or allocating resources for it. No background retry loop.
export function createHost(effect: (target: Target) => Promise<void>, dial = connect) {
  let retry: (() => void) | undefined;
  let disposed = false;
  async function retire(peer: string, key: string): Promise<void> {
    const wire = await dial(peer);
    try {
      wire.send({ op: "drain", key });
      const returned = await wire.next();
      if (returned.key !== key) throw new Error("wrong invocation");
      if (returned.op === "absent") return;
      if (returned.op !== "returned") throw new Error("missing actual return");
      wire.send({ op: "release", key });
      const released = await wire.next();
      if (released.key !== key || !["released", "absent"].includes(released.op)) {
        throw new Error("release not acknowledged");
      }
    } finally { wire.close(); }
  }
  function drain(peer: string, key: string): Promise<void> {
    return new Promise(resolve => {
      let running = false;
      retry = () => {
        if (running) return;
        running = true;
        void retire(peer, key).then(() => {
          retry = undefined;
          resolve();
        }, () => { running = false; });
      };
      retry();
    });
  }
  const coordinator = createCoordinator(async (target, scope) => {
    let wire: Wire | undefined;
    let key: string | undefined;
    const abort = () => wire?.close();
    scope.signal.addEventListener("abort", abort, { once: true });
    try {
      wire = await dial(target.peer);
      wire.onClose = () => scope.cancel();
      wire.onCancel = () => scope.cancel();
      if (!scope.current()) throw new Error("cancelled before connection");
      wire.send({ op: "open", token: target.token });
      const opened = await wire.next();
      if (opened.op !== "opened" || !opened.key) throw new Error("open refused");
      key = opened.key;
      if (!scope.current()) throw new Error("cancelled before start");
      wire.send({ op: "start", key });
      let response = await wire.next();
      if (response.key !== key) throw new Error("wrong invocation");
      if (response.op === "ready") {
        // The real native adapter must revalidate its native target before this
        // call. This prototype provides no target resolver or focus evidence.
        await scope.focus(() => effect(target));
        if (!scope.current() || wire.dead) throw new Error("cancelled after native entry");
        wire.send({ op: "native-return", key });
        response = await wire.next();
      }
      if (response.op !== "returned" || response.key !== key) throw new Error("missing peer return");
      wire.send({ op: "release", key });
      const released = await wire.next();
      if (released.op !== "released" || released.key !== key) throw new Error("missing release");
    } catch {
      scope.cancel();
      // With no opening reply, this runner has never sent start. The abandoned
      // unstarted opening cannot navigate, even if the open frame arrives late.
      if (key !== undefined) await drain(target.peer, key);
    } finally {
      scope.signal.removeEventListener("abort", abort);
      if (wire) { wire.onClose = undefined; wire.close(); }
    }
  });
  return {
    submit(target: Target) {
      const ticket = coordinator.submit(target);
      if (!disposed) retry?.();
      return ticket;
    },
    dispose() { disposed = true; coordinator.dispose(); },
  };
}
