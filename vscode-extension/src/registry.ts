// One never-recycled token space. Editor entries keep both the original
// cleanup object and an immutable activation selector (spec decision 4).
import type { EditorSelector, TabLike } from "./peerEnv";

export type PartKind = "terminal" | "editor";

interface Entry {
  readonly token: number;
  readonly kind: PartKind;
  readonly object: object;
  readonly selector?: EditorSelector;
}

export class TokenRegistry {
  /** Never reset, for the life of this extension instance. A socket name is
   *  never reused either (ADR-0027), so a token from a previous instance
   *  cannot arrive here at all — which is why this counter needs no global
   *  uniqueness. */
  private nextToken = 1;
  private readonly byToken = new Map<number, Entry>();
  private readonly byObject = new Map<object, Entry>();

  /** The token for OBJECT, minting one if it has not been seen. Stable across
   *  unchanged `parts` calls; changed editor selectors mint a new token. */
  tokenFor(object: object, kind: "terminal"): number;
  tokenFor(object: TabLike, kind: "editor", selector: EditorSelector): number;
  tokenFor(object: object, kind: PartKind, selector?: EditorSelector): number {
    const existing = this.byObject.get(object);
    if (existing !== undefined && existing.kind === kind &&
        existing.selector?.group === selector?.group &&
        existing.selector?.index === selector?.index &&
        existing.selector?.name === selector?.name) {
      return existing.token;
    }
    if (existing !== undefined) this.byToken.delete(existing.token);
    const entry: Entry = { token: this.nextToken++, kind, object,
      selector: selector === undefined ? undefined : Object.freeze({ ...selector }) };
    this.byToken.set(entry.token, entry);
    this.byObject.set(object, entry);
    return entry.token;
  }

  /** Drop the entries whose object is no longer among LIVE. Called from
   *  `parts` and nowhere else, which is exactly why the focus methods still
   *  have to check membership: between a read and a press a closed part is
   *  still mapped. */
  prune(live: Iterable<object>): void {
    const alive = new Set<object>(live);
    for (const [object, entry] of this.byObject) {
      if (!alive.has(object)) {
        this.byObject.delete(object);
        this.byToken.delete(entry.token);
      }
    }
  }

  /** The object TOKEN names, if it names one *of that kind*. Undefined for a
   *  token that was never minted, for one whose object has been pruned, and
   *  for one that names the other kind — one refusal path for all three. */
  lookup(token: unknown, kind: PartKind): object | undefined {
    if (typeof token !== "number" || !Number.isInteger(token)) {
      return undefined;
    }
    const entry = this.byToken.get(token);
    if (entry === undefined || entry.kind !== kind) {
      return undefined;
    }
    return entry.object;
  }

  editorSelector(token: unknown): EditorSelector | undefined {
    if (this.lookup(token, "editor") === undefined) return undefined;
    return this.byToken.get(token as number)?.selector;
  }

  /** Test-visible size, so a pruning test asserts the map rather than its
   *  effects. */
  get size(): number {
    return this.byToken.size;
  }
}
