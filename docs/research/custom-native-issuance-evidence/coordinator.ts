// Inert design prototype. A production native worker must implement the Runner
// contract; in particular, socket loss is NOT evidence that its work returned.
export interface Target { readonly peer: string; readonly token: number; }
export type Outcome = "returned" | "cancelled" | "error" | "disposed";
export type FocusOutcome = "returned" | "refused" | "error";
export interface Scope {
  readonly signal: AbortSignal;
  current(): boolean;
  focus(effect: () => Promise<void>): Promise<FocusOutcome>;
}
export interface Ticket { readonly returned: Promise<Outcome>; cancel(): void; }
export interface Coordinator { submit(target: Target): Ticket; dispose(): void; }
export type Runner = (target: Target, scope: Scope) => Promise<void>;

interface Request {
  readonly target: Target;
  readonly cancellation: AbortController;
  readonly resolve: (outcome: Outcome) => void;
  closed: boolean;
  dispatched: boolean;
  failed: boolean;
  nativeReturned: Promise<void> | undefined;
}

export function createCoordinator(run: Runner): Coordinator {
  let active: Request | undefined;
  let waiting: Request | undefined;
  let disposed = false;
  let running = false;

  const current = (request: Request) => active === request &&
    !request.closed && !request.cancellation.signal.aborted && !disposed;

  function cancel(request: Request): void {
    if (request.closed && active !== request) return;
    if (active !== request) {
      if (waiting === request) waiting = undefined;
      request.closed = true;
      request.resolve(disposed ? "disposed" : "cancelled");
    }
    request.cancellation.abort();
  }

  function scope(request: Request): Scope {
    return {
      signal: request.cancellation.signal,
      current: () => current(request),
      async focus(effect) {
        if (!current(request) || request.dispatched) return "refused";
        request.dispatched = true;
        // This claim and call entry are one synchronous extent. The adapter
        // must not queue the real setter behind another asynchronous hop.
        let result: Promise<void>;
        try { result = effect(); }
        catch (error) { result = Promise.reject(error); }
        // Retain our own observation even if the runner forgets to await focus
        // or fails before it can do so. This promise only follows actual return.
        const returned = result.then(
          (): FocusOutcome => "returned",
          (): FocusOutcome => { request.failed = true; return "error"; },
        );
        request.nativeReturned = returned.then(() => {});
        // Domain failure is a value so an abandoned public await cannot create
        // a second, unhandled rejection beside our private return observation.
        return await returned;
      },
    };
  }

  async function drain(): Promise<void> {
    running = true;
    while (waiting !== undefined) {
      const request = waiting;
      waiting = undefined;
      active = request;
      try { await run(request.target, scope(request)); }
      catch { request.failed = true; }
      finally {
        request.closed = true;
        // Neither cancellation nor runner failure may release a native call.
        await request.nativeReturned;
        active = undefined;
        request.resolve(disposed ? "disposed" : request.cancellation.signal.aborted
          ? "cancelled" : request.failed ? "error" : "returned");
      }
    }
    running = false;
  }

  return {
    submit(target) {
      if (disposed) return { returned: Promise.resolve("disposed"), cancel() {} };
      let resolve!: (outcome: Outcome) => void;
      const returned = new Promise<Outcome>(done => { resolve = done; });
      const cancellation = new AbortController();
      const request: Request = {
        target: Object.freeze({ peer: target.peer, token: target.token }),
        cancellation, resolve, closed: false, dispatched: false, failed: false,
        nativeReturned: undefined,
      };
      const previous = waiting;
      waiting = request;
      // Publish before notifying: an abort listener may synchronously submit a
      // newer request, and the older admission must never overwrite that one.
      if (previous !== undefined) cancel(previous);
      if (active !== undefined) cancel(active);
      // Admission happens before invoking the runner, even for its first await.
      if (!running) void drain();
      return { returned, cancel: () => cancel(request) };
    },
    dispose() {
      disposed = true;
      if (active !== undefined) cancel(active);
      if (waiting !== undefined) cancel(waiting);
    },
  };
}
